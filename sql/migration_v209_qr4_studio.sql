-- v209 — qrcode4.fun Pro AI / Studio AI: cliente por QR (Studio), leituras por hora e sistema, painel da conta.
alter table public.qr_codigos add column if not exists cliente text;
create index if not exists qr_codigos_conta_cliente on public.qr_codigos(conta_id, cliente);

create or replace function public.qr4_resumo(p_qr uuid, p_dias int default 30) returns jsonb
language sql stable security definer set search_path = public as $$
  with l as (select * from public.qr_leituras where qr_id = p_qr and em > now() - make_interval(days => greatest(p_dias, 1)))
  select jsonb_build_object(
    'dias', coalesce((select jsonb_agg(jsonb_build_object('dia', d::date, 'n', coalesce(c.n, 0)) order by d)
              from generate_series((now() at time zone 'America/Sao_Paulo')::date - (greatest(p_dias, 1) - 1), (now() at time zone 'America/Sao_Paulo')::date, interval '1 day') d
              left join (select (em at time zone 'America/Sao_Paulo')::date dia, count(*) n from l group by 1) c on c.dia = d::date), '[]'::jsonb),
    'horas', coalesce((select jsonb_agg(coalesce(c.n, 0) order by h) from generate_series(0, 23) h
              left join (select extract(hour from em at time zone 'America/Sao_Paulo')::int hr, count(*) n from l group by 1) c on c.hr = h), '[]'::jsonb),
    'aparelhos', coalesce((select jsonb_object_agg(coalesce(aparelho, 'outro'), n) from (select aparelho, count(*) n from l group by 1) a), '{}'::jsonb),
    'so', coalesce((select jsonb_object_agg(coalesce(so, 'outro'), n) from (select so, count(*) n from l group by 1) a), '{}'::jsonb),
    'unicos', (select count(distinct visitante) from l),
    'total', (select count(*) from l),
    'mes', (select count(*) from public.qr_leituras where qr_id = p_qr and em > date_trunc('month', now()))
  );
$$;
revoke all on function public.qr4_resumo(uuid, int) from public, anon, authenticated;
grant execute on function public.qr4_resumo(uuid, int) to service_role;

-- painel da conta: leituras dos últimos 30 dias por dia, somando todos os QR da conta
create or replace function public.qr4_painel(p_conta uuid, p_dias int default 30) returns jsonb
language sql stable security definer set search_path = public as $$
  with l as (select l.* from public.qr_leituras l join public.qr_codigos q on q.id = l.qr_id
             where q.conta_id = p_conta and l.em > now() - make_interval(days => greatest(p_dias, 1)))
  select jsonb_build_object(
    'dias', coalesce((select jsonb_agg(jsonb_build_object('dia', d::date, 'n', coalesce(c.n, 0)) order by d)
              from generate_series((now() at time zone 'America/Sao_Paulo')::date - (greatest(p_dias, 1) - 1), (now() at time zone 'America/Sao_Paulo')::date, interval '1 day') d
              left join (select (em at time zone 'America/Sao_Paulo')::date dia, count(*) n from l group by 1) c on c.dia = d::date), '[]'::jsonb),
    'total', (select count(*) from l),
    'unicos', (select count(distinct visitante) from l),
    'celular', (select count(*) from l where aparelho = 'celular')
  );
$$;
revoke all on function public.qr4_painel(uuid, int) from public, anon, authenticated;
grant execute on function public.qr4_painel(uuid, int) to service_role;
