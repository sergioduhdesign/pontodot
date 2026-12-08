-- v197: registro das chamadas de cada chave de IA (quem chamou o quê, quando).
create table if not exists public.pd_chaves_ia_log (
  id         bigserial primary key,
  chave_id   uuid not null,
  ferramenta text not null,
  resumo     text,
  criada_em  timestamptz not null default now()
);
create index if not exists pd_chaves_ia_log_chave on public.pd_chaves_ia_log (chave_id, criada_em desc);
alter table public.pd_chaves_ia_log enable row level security;
-- sem policy: só o servidor lê e escreve
