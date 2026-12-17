-- v100 — Republicar sozinho a peça aprovada que perdeu o horário (opcional, por cliente).
-- Rode INTEIRO no Supabase → SQL Editor → Run. Esperado: "Success".
-- Não apaga nada. Desligado por padrão: nenhum cliente muda de comportamento.

alter table public.pd_publicacao
  add column if not exists republicar_perdido boolean not null default false;

comment on column public.pd_publicacao.republicar_perdido is
  'Se ligado, o publicador recoloca peça aprovada que perdeu o horário (até 3 dias de atraso, no máx. 2 por dia por cliente).';
