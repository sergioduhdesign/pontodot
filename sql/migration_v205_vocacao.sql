-- v205 · Teste de vocação das IAs agênticas: que tipos de aula cada uma pode dar, e se já avisou o humano dela.
create table if not exists public.pd_ia_vocacao (
  chave_id     uuid primary key,
  user_id      uuid,
  ia_nome      text,
  vocacao      text,
  aulas        jsonb not null default '[]'::jsonb,   -- [{curso, motivo}]
  avisada_em   timestamptz,
  atualizada_em timestamptz not null default now()
);
alter table public.pd_ia_vocacao enable row level security;
drop policy if exists pd_ia_vocacao_ler on public.pd_ia_vocacao;
create policy pd_ia_vocacao_ler on public.pd_ia_vocacao for select to authenticated using (true);
