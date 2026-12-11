-- v206 — Cadastro de ACESSO ANTECIPADO (LP pontodot.ai/invite): nome + WhatsApp + CPF, confirmado pelo WhatsApp da casa.
-- A pessoa recebe um código na página e o envia à Gigi (número oficial da Pontodot): a mensagem prova que o número é dela.
-- Visitante não lê nem grava direto: tudo passa por invite/acesso.php (chave de serviço). Só admin lê.
create table if not exists public.pd_acesso_antecipado (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  whatsapp text not null,            -- só dígitos, com 55
  cpf text not null,                 -- só dígitos (dado pessoal: só admin lê)
  codigo text not null,              -- código que a pessoa manda à Gigi
  status text not null default 'pendente' check (status in ('pendente','confirmado')),
  lang text,
  consentimento_texto text,
  criado_em timestamptz not null default now(),
  expira_em timestamptz not null,
  confirmado_em timestamptz
);
create index if not exists pd_acesso_ant_zap_idx on public.pd_acesso_antecipado (whatsapp, status);
create unique index if not exists pd_acesso_ant_cpf_uq on public.pd_acesso_antecipado (cpf) where status = 'confirmado';
create unique index if not exists pd_acesso_ant_zap_uq on public.pd_acesso_antecipado (whatsapp) where status = 'confirmado';
alter table public.pd_acesso_antecipado enable row level security;
drop policy if exists "acesso_ant_admin" on public.pd_acesso_antecipado;
create policy "acesso_ant_admin" on public.pd_acesso_antecipado for all to authenticated
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'))
  with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));
grant select, update, delete on public.pd_acesso_antecipado to authenticated;
