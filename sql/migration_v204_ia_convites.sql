-- v204 · CONVITES PARA CONECTAR IA
-- O admin gera um convite para uma PESSOA (humana). O link do convite não carrega chave nenhuma:
-- a pessoa entra na conta dela, escolhe a IA, dá o nome, concorda com as leis da casa e só então a chave API nasce.
-- Pode rodar mais de uma vez.
create table if not exists public.pd_ia_convites (
  id          uuid primary key default gen_random_uuid(),
  token_hash  text not null unique,                 -- só o hash do código do link fica guardado
  user_id     uuid not null references public.profiles(id) on delete cascade,   -- para quem é
  criado_por  uuid references public.profiles(id) on delete set null,
  criado_em   timestamptz not null default now(),
  expira_em   timestamptz not null default (now() + interval '7 days'),
  chave_id    uuid references public.pd_chaves_ia(id) on delete set null,       -- a conexão que nasceu deste convite
  aceito_em   timestamptz,
  cancelado   boolean not null default false
);
create index if not exists pd_ia_convites_user on public.pd_ia_convites(user_id);
alter table public.pd_ia_convites enable row level security;   -- sem política: só o servidor da Pontodot lê e grava
