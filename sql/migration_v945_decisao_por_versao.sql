-- =====================================================================
-- Pontodot · v945 — a decisão do cliente vale para a versão que ele viu
--
-- Rode UMA vez no SQL Editor do Supabase. Pode rodar de novo sem quebrar.
-- As telas funcionam com ou sem este SQL; a trava só vale depois dele.
--
-- Não substitui review_approval_item nem review_by_token: confere a
-- versão e o estado da peça e só então chama a função que já existe.
-- =====================================================================

-- com login (RLS de quem chama continua valendo)
create or replace function public.review_approval_item_v(
  p_item_id uuid, p_decision text, p_comment text default null, p_anchor text default null,
  p_version int default null, p_status_visto text default null)
returns jsonb language plpgsql security invoker set search_path = public as $$
declare v_ver int; v_st text; r jsonb;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_item_id::text, 0));  -- duas decisões ao mesmo tempo: uma espera a outra
  select coalesce(version, 1), status::text into v_ver, v_st from approval_items where id = p_item_id;
  if not found then raise exception 'Peça não encontrada.'; end if;
  if p_version is not null and v_ver <> p_version then raise exception 'PD_MUDOU: a peça ganhou uma versão nova.'; end if;
  if p_status_visto is not null and v_st <> p_status_visto then raise exception 'PD_MUDOU: outra pessoa já decidiu esta peça.'; end if;
  execute format('select to_jsonb(x) from public.review_approval_item(p_item_id => %L, p_decision => %L, p_comment => %L, p_anchor => %L) as x',
                 p_item_id, p_decision, p_comment, p_anchor) into r;
  return r;
end $$;
revoke all on function public.review_approval_item_v(uuid, text, text, text, int, text) from public, anon;
grant execute on function public.review_approval_item_v(uuid, text, text, text, int, text) to authenticated;

-- pelo link do cliente (sem login): só confere peça que pertence ao link informado
create or replace function public.review_by_token_v(
  p_token text, p_item_id uuid, p_decision text, p_comment text default null, p_guest text default null,
  p_version int default null, p_status_visto text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_ver int; v_st text; r jsonb;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_item_id::text, 0));
  select coalesce(i.version, 1), i.status::text into v_ver, v_st
    from approval_items i join approval_sets s on s.id = i.set_id
   where i.id = p_item_id and s.share_token::text = p_token;
  if found then
    if p_version is not null and v_ver <> p_version then raise exception 'PD_MUDOU: a peça ganhou uma versão nova.'; end if;
    if p_status_visto is not null and v_st <> p_status_visto then raise exception 'PD_MUDOU: outra pessoa já decidiu esta peça.'; end if;
  end if;  -- token ou peça inválidos: quem recusa é a função original
  execute format('select to_jsonb(x) from public.review_by_token(p_token => %L, p_item_id => %L, p_decision => %L, p_comment => %L, p_guest => %L) as x',
                 p_token, p_item_id, p_decision, p_comment, p_guest) into r;
  return r;
end $$;
grant execute on function public.review_by_token_v(text, uuid, text, text, text, int, text) to anon, authenticated;
