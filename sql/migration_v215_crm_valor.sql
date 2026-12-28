-- CRM: valor e data prevista da oportunidade (opcional; o CRM mostra os campos só depois disto)
alter table public.pd_prospects add column if not exists valor numeric(12,2), add column if not exists fecha_prevista date;
