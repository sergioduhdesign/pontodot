-- v211 — tabela de configuração do qrcode4.fun (também incluída no fim da v210)
create table if not exists public.qr4_config (
  chave      text primary key,
  valor      jsonb not null,
  atualizado_em timestamptz not null default now()
);
alter table public.qr4_config enable row level security;
