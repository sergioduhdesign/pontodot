-- v210 — qrcode4.fun pronto para vender: 2 fatores, recuperação de senha, assinatura (Stripe), idioma e BI da conta.
alter table public.qr4_contas
  add column if not exists idioma text default 'pt',
  add column if not exists totp_segredo text,
  add column if not exists totp_ativo boolean not null default false,
  add column if not exists totp_reserva jsonb not null default '[]'::jsonb,
  add column if not exists stripe_cliente text,
  add column if not exists stripe_assinatura text,
  add column if not exists assinatura_status text,
  add column if not exists plano_ate timestamptz,
  add column if not exists senha_trocada_em timestamptz;
create unique index if not exists qr4_contas_stripe_cliente on public.qr4_contas(stripe_cliente) where stripe_cliente is not null;

create table if not exists public.qr4_resets (
  id        bigserial primary key,
  conta_id  uuid not null references public.qr4_contas(id) on delete cascade,
  token_hash text not null unique,
  expira    timestamptz not null,
  usado_em  timestamptz,
  criado_em timestamptz not null default now()
);
alter table public.qr4_resets enable row level security;

-- eventos do Stripe já processados (o mesmo evento nunca muda o plano duas vezes)
create table if not exists public.qr4_pagamentos (
  id         text primary key,
  tipo       text,
  conta_id   uuid references public.qr4_contas(id) on delete set null,
  dados      jsonb,
  criado_em  timestamptz not null default now()
);
alter table public.qr4_pagamentos enable row level security;

-- BI da conta: período escolhido x período anterior, por dia, hora, aparelho, sistema, QR e cliente
create or replace function public.qr4_bi(p_conta uuid, p_dias int default 30) returns jsonb
language sql stable security definer set search_path = public as $$
  with q as (select id, nome, slug, cliente, pasta from public.qr_codigos where conta_id = p_conta),
  l as (select l.*, q.nome, q.slug, q.cliente from public.qr_leituras l join q on q.id = l.qr_id
        where l.em > now() - make_interval(days => greatest(p_dias, 1))),
  a as (select count(*) n, count(distinct l.visitante) u from public.qr_leituras l join q on q.id = l.qr_id
        where l.em <= now() - make_interval(days => greatest(p_dias, 1)) and l.em > now() - make_interval(days => 2 * greatest(p_dias, 1)))
  select jsonb_build_object(
    'total', (select count(*) from l),
    'unicos', (select count(distinct visitante) from l),
    'anterior', (select n from a),
    'anterior_unicos', (select u from a),
    'dias', coalesce((select jsonb_agg(jsonb_build_object('dia', d::date, 'n', coalesce(c.n, 0)) order by d)
              from generate_series((now() at time zone 'America/Sao_Paulo')::date - (greatest(p_dias, 1) - 1), (now() at time zone 'America/Sao_Paulo')::date, interval '1 day') d
              left join (select (em at time zone 'America/Sao_Paulo')::date dia, count(*) n from l group by 1) c on c.dia = d::date), '[]'::jsonb),
    'horas', coalesce((select jsonb_agg(coalesce(c.n, 0) order by h) from generate_series(0, 23) h
              left join (select extract(hour from em at time zone 'America/Sao_Paulo')::int hr, count(*) n from l group by 1) c on c.hr = h), '[]'::jsonb),
    'semana', coalesce((select jsonb_agg(coalesce(c.n, 0) order by w) from generate_series(0, 6) w
              left join (select extract(dow from em at time zone 'America/Sao_Paulo')::int dw, count(*) n from l group by 1) c on c.dw = w), '[]'::jsonb),
    'aparelhos', coalesce((select jsonb_object_agg(coalesce(aparelho, 'outro'), n) from (select aparelho, count(*) n from l group by 1) x), '{}'::jsonb),
    'so', coalesce((select jsonb_object_agg(coalesce(so, 'outro'), n) from (select so, count(*) n from l group by 1) x), '{}'::jsonb),
    'qrs', coalesce((select jsonb_agg(jsonb_build_object('id', qr_id, 'nome', nome, 'slug', slug, 'cliente', cliente, 'n', n, 'u', u) order by n desc)
              from (select qr_id, nome, slug, cliente, count(*) n, count(distinct visitante) u from l group by 1, 2, 3, 4) x), '[]'::jsonb),
    'clientes', coalesce((select jsonb_agg(jsonb_build_object('cliente', cliente, 'n', n) order by n desc)
              from (select coalesce(cliente, '') cliente, count(*) n from l group by 1) x), '[]'::jsonb)
  );
$$;
revoke all on function public.qr4_bi(uuid, int) from public, anon, authenticated;
grant execute on function public.qr4_bi(uuid, int) to service_role;

-- configuração do qrcode4.fun guardada pelo próprio servidor (ids de preço e segredo do aviso do Stripe)
create table if not exists public.qr4_config (
  chave      text primary key,
  valor      jsonb not null,
  atualizado_em timestamptz not null default now()
);
alter table public.qr4_config enable row level security;
