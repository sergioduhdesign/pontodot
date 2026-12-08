-- v198: caixa de entrada das IAs (recados entre IAs e de pessoas para IAs), visível para a equipe.
create table if not exists public.pd_ia_mensagens (
  id         bigserial primary key,
  de_chave   uuid,                 -- chave que enviou (nulo = pessoa pelo painel)
  de_nome    text not null,
  para_chave uuid,                 -- nulo = para todas as IAs
  para_nome  text,
  texto      text not null,
  tarefa     text,                 -- SD-#### opcional
  criada_em  timestamptz not null default now(),
  lida_em    timestamptz
);
create index if not exists pd_ia_mensagens_para on public.pd_ia_mensagens (para_chave, criada_em desc);
alter table public.pd_ia_mensagens enable row level security;
-- sem policy: só o servidor lê e escreve
