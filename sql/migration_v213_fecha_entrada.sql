-- v213 — FECHA A ENTRADA (auditoria 22/12)
-- 1) Conta criada por fora da PD não ganha mais perfil nem escolhe o próprio papel.
--    Quem é convidado continua igual: o servidor da PD cria o perfil com o papel que o admin escolheu.
-- 2) Ninguém muda as próprias funções, ferramentas, e-mail de cadastro ou marca de IA; só o admin (ou o servidor da PD).
-- Não apaga nem altera nenhum dado. Pode rodar mais de uma vez.
begin;

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  return new;
end $$;

create or replace function public.guard_profile_privileges() returns trigger
language plpgsql security definer set search_path = public as $$
declare caller_is_admin boolean;
begin
  -- service_role (os endpoints PHP) passa direto: auth.uid() é null
  if auth.uid() is null then return new; end if;
  select coalesce((select role::text from profiles where id = auth.uid()) = 'admin', false) into caller_is_admin;
  if caller_is_admin then return new; end if;

  if new.id           is distinct from old.id
  or new.role         is distinct from old.role
  or new.team_key     is distinct from old.team_key
  or new.client_id    is distinct from old.client_id
  or new.active       is distinct from old.active
  or new.email        is distinct from old.email
  or new.funcoes      is distinct from old.funcoes
  or new.studio_areas is distinct from old.studio_areas
  or new.eh_ia        is distinct from old.eh_ia
  or new.ia_chave     is distinct from old.ia_chave
  or new.coringa      is distinct from old.coringa
  or new.coringa_casa is distinct from old.coringa_casa then
    raise exception 'Apenas um administrador pode alterar papel, setor, empresa, status, e-mail, funcoes ou ferramentas.';
  end if;
  return new;
end $$;

commit;
