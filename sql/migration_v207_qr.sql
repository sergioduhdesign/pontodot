-- v207 — QR dinâmico (qrcode4.fun), núcleo dentro da PD.
-- O QR impresso guarda https://qrcode4.fun/c/<slug>. O destino muda aqui sem reimprimir.
-- Rode INTEIRO no Supabase → SQL Editor → Run (ou pelo fluxo "Supabase — rodar SQL"). Não apaga nada existente.

-- 1) código curto: 6 caracteres sem os ambíguos (0 O 1 l I)
create or replace function public.qr_novo_slug() returns text
language plpgsql volatile as $$
declare
  alfa constant text := 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  s text; i int;
begin
  loop
    s := '';
    for i in 1..6 loop s := s || substr(alfa, 1 + floor(random() * length(alfa))::int, 1); end loop;
    exit when not exists (select 1 from public.qr_codigos where slug = s);
  end loop;
  return s;
end $$;

-- 2) os códigos (nunca se apaga: arquiva; um endereço impresso nunca volta a ser usado por outra campanha)
create table if not exists public.qr_codigos (
  id            uuid primary key default gen_random_uuid(),
  slug          text not null unique,
  dono          uuid not null default auth.uid() references auth.users(id),
  client_id     uuid references public.clients(id) on delete set null,
  pasta         text,
  nome          text not null default 'QR sem nome',
  destino       text not null check (destino ~* '^https?://[^\s]+$' and length(destino) <= 2000),
  status        text not null default 'ativo' check (status in ('ativo','pausado','bloqueado','arquivado')),
  estilo        jsonb not null default '{}'::jsonb,   -- cores, formato dos pontos, cantos, logo (data URL pequena)
  leituras      bigint not null default 0,
  ultima_leitura timestamptz,
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
alter table public.qr_codigos alter column slug set default public.qr_novo_slug();
create index if not exists qr_codigos_dono on public.qr_codigos(dono);
create index if not exists qr_codigos_cliente on public.qr_codigos(client_id);

-- 3) histórico de destinos (para desfazer)
create table if not exists public.qr_destinos (
  id      bigserial primary key,
  qr_id   uuid not null references public.qr_codigos(id) on delete cascade,
  destino text not null,
  quem    uuid,
  em      timestamptz not null default now()
);
create index if not exists qr_destinos_qr on public.qr_destinos(qr_id, em desc);

-- 4) leituras (sem cookie; "visitante" é um resumo do dia que não identifica a pessoa)
create table if not exists public.qr_leituras (
  id        bigserial primary key,
  qr_id     uuid not null references public.qr_codigos(id) on delete cascade,
  em        timestamptz not null default now(),
  aparelho  text,      -- celular | tablet | computador
  so        text,      -- ios | android | windows | mac | linux | outro
  visitante text       -- hash curto (endereço + navegador + dia), muda todo dia
);
create index if not exists qr_leituras_qr on public.qr_leituras(qr_id, em desc);

-- 5) troca de destino grava o histórico; slug e contagem ficam protegidos (só a função de leitura mexe na contagem)
create or replace function public.qr_tg_destino() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    insert into public.qr_destinos(qr_id, destino, quem) values (new.id, new.destino, auth.uid());
    return new;
  end if;
  if new.destino is distinct from old.destino then
    insert into public.qr_destinos(qr_id, destino, quem) values (new.id, new.destino, auth.uid());
  end if;
  new.slug := old.slug;
  if current_setting('qr.leitura', true) is distinct from '1' then
    new.leituras := old.leituras; new.ultima_leitura := old.ultima_leitura;
    new.atualizado_em := now();
  end if;
  return new;
end $$;
create or replace function public.qr_registrar_leitura(p_id uuid, p_aparelho text, p_so text, p_visitante text) returns void
language plpgsql security definer set search_path = public as $$
begin
  insert into public.qr_leituras(qr_id, aparelho, so, visitante) values (p_id, left(p_aparelho, 20), left(p_so, 20), left(p_visitante, 24));
  perform set_config('qr.leitura', '1', true);
  update public.qr_codigos set leituras = leituras + 1, ultima_leitura = now() where id = p_id;
  perform set_config('qr.leitura', '0', true);
end $$;
drop trigger if exists qr_tg_destino_upd on public.qr_codigos;
create trigger qr_tg_destino_upd before update on public.qr_codigos for each row execute function public.qr_tg_destino();
drop trigger if exists qr_tg_destino_ins on public.qr_codigos;
create trigger qr_tg_destino_ins after insert on public.qr_codigos for each row execute function public.qr_tg_destino();
-- 6) registro da leitura: só o servidor do qrcode4.fun chama (chave de serviço)
revoke all on function public.qr_registrar_leitura(uuid, text, text, text) from public, anon, authenticated;
grant execute on function public.qr_registrar_leitura(uuid, text, text, text) to service_role;

-- 7) quem vê o quê: equipe (admin/team) vê e edita tudo da casa; cliente só lê os QR do cliente dele; dono sempre vê os seus
alter table public.qr_codigos enable row level security;
alter table public.qr_destinos enable row level security;
alter table public.qr_leituras enable row level security;

create or replace function public.qr_pode_ver(p_qr uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.qr_codigos q
    left join public.profiles p on p.id = auth.uid()
    where q.id = p_qr and (q.dono = auth.uid() or p.role in ('admin','team') or (p.role = 'client' and p.client_id is not null and p.client_id = q.client_id))
  );
$$;

drop policy if exists qr_codigos_ler on public.qr_codigos;
create policy qr_codigos_ler on public.qr_codigos for select to authenticated using (public.qr_pode_ver(id));
drop policy if exists qr_codigos_criar on public.qr_codigos;
create policy qr_codigos_criar on public.qr_codigos for insert to authenticated
  with check (dono = auth.uid() and exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('admin','team')));
drop policy if exists qr_codigos_editar on public.qr_codigos;
create policy qr_codigos_editar on public.qr_codigos for update to authenticated
  using (dono = auth.uid() or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('admin','team')))
  with check (status <> 'bloqueado' or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));
-- sem política de delete: ninguém apaga, só arquiva

drop policy if exists qr_destinos_ler on public.qr_destinos;
create policy qr_destinos_ler on public.qr_destinos for select to authenticated using (public.qr_pode_ver(qr_id));
drop policy if exists qr_leituras_ler on public.qr_leituras;
create policy qr_leituras_ler on public.qr_leituras for select to authenticated using (public.qr_pode_ver(qr_id));

-- 8) resumo para o painel (dia a dia dos últimos N dias, aparelhos e visitantes únicos)
create or replace function public.qr_resumo(p_qr uuid, p_dias int default 30) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare r jsonb;
begin
  if not public.qr_pode_ver(p_qr) then return null; end if;
  select jsonb_build_object(
    'dias', coalesce((select jsonb_agg(jsonb_build_object('dia', d::date, 'n', coalesce(c.n, 0)) order by d)
              from generate_series((now() at time zone 'America/Sao_Paulo')::date - (greatest(p_dias, 1) - 1), (now() at time zone 'America/Sao_Paulo')::date, interval '1 day') d
              left join (select (em at time zone 'America/Sao_Paulo')::date dia, count(*) n from public.qr_leituras where qr_id = p_qr group by 1) c on c.dia = d::date), '[]'::jsonb),
    'aparelhos', coalesce((select jsonb_object_agg(coalesce(aparelho, 'outro'), n) from (select aparelho, count(*) n from public.qr_leituras where qr_id = p_qr group by 1) a), '{}'::jsonb),
    'so', coalesce((select jsonb_object_agg(coalesce(so, 'outro'), n) from (select so, count(*) n from public.qr_leituras where qr_id = p_qr group by 1) a), '{}'::jsonb),
    'unicos', (select count(distinct visitante) from public.qr_leituras where qr_id = p_qr and em > now() - make_interval(days => greatest(p_dias, 1)))
  ) into r;
  return r;
end $$;
grant execute on function public.qr_resumo(uuid, int) to authenticated;
