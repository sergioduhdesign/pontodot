-- v196 — Chaves de IA: o "caminho só delas" para qualquer IA agêntica operar a PD (MCP).
-- A chave aparece UMA vez ao ser criada; aqui fica só o hash (sha256). Revogar = ativo=false.
-- nivel: consulta (só lê) | trabalho (tarefas, clientes, CRM, copy, comits) | total (tudo, inclusive pessoas e permissões)
create table if not exists public.pd_chaves_ia (
  id          uuid primary key default gen_random_uuid(),
  nome        text not null,                 -- "Dot", "Muse", "IA do João"
  user_id     uuid not null,                 -- quem a IA "é" dentro da PD (permissões e assinatura)
  nivel       text not null default 'trabalho' check (nivel in ('consulta','trabalho','total')),
  hash        text not null unique,
  prefixo     text not null,                 -- primeiros caracteres, só para reconhecer na lista
  criada_por  uuid,
  criada_em   timestamptz not null default now(),
  ultimo_uso  timestamptz,
  usos        integer not null default 0,
  ativo       boolean not null default true,
  expira_em   timestamptz
);
create index if not exists pd_chaves_ia_hash on public.pd_chaves_ia (hash) where ativo;
alter table public.pd_chaves_ia enable row level security;
-- sem policy: só o servidor (chave secreta) lê e escreve
