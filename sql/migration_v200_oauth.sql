-- v200: login OAuth para IAs (ChatGPT, Claude e outros conectores): a pessoa instala o plugin e entra com a conta da PD.
create table if not exists public.pd_oauth_clientes (
  client_id     text primary key,
  nome          text,
  redirect_uris jsonb not null default '[]'::jsonb,
  criado_em     timestamptz not null default now()
);
create table if not exists public.pd_oauth_codigos (
  hash         text primary key,
  client_id    text not null,
  chave_id     uuid not null,
  redirect_uri text not null,
  challenge    text not null,
  expira_em    timestamptz not null,
  usado        boolean not null default false
);
create table if not exists public.pd_oauth_tokens (
  hash      text primary key,
  tipo      text not null check (tipo in ('acesso','renovacao')),
  chave_id  uuid not null,
  client_id text not null,
  expira_em timestamptz not null,
  criado_em timestamptz not null default now()
);
create index if not exists pd_oauth_tokens_chave on public.pd_oauth_tokens (chave_id);
alter table public.pd_oauth_clientes enable row level security;
alter table public.pd_oauth_codigos  enable row level security;
alter table public.pd_oauth_tokens   enable row level security;
-- sem policy: só o servidor lê e escreve

alter table public.pd_chaves_ia add column if not exists oauth_cliente text;       -- acesso criado por login OAuth (qual app)
alter table public.app_settings add column if not exists openai_desafio text;      -- código de verificação de domínio da OpenAI
