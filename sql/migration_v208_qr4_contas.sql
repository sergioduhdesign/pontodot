-- v208 — contas de cliente do qrcode4.fun (separadas do login da PD).
-- Quem se cadastra no qrcode4.fun NÃO vira usuário da PD: a conta mora aqui, a senha é hash (password_hash do PHP)
-- e tudo passa pelo api.php do qrcode4.fun com a chave de serviço. Visitante não lê nem grava direto.
create table if not exists public.qr4_contas (
  id            uuid primary key default gen_random_uuid(),
  email         text not null unique check (email = lower(email) and position('@' in email) > 1),
  nome          text,
  senha_hash    text not null,
  plano         text not null default 'gratis' check (plano in ('gratis','pro','agencia')),
  aceite_em     timestamptz not null default now(),
  criado_em     timestamptz not null default now(),
  ultimo_login  timestamptz
);
alter table public.qr4_contas enable row level security;   -- sem política: só a chave de serviço (api.php) mexe

-- o QR pode ser de um usuário da PD (dono) ou de uma conta do qrcode4.fun (conta_id)
alter table public.qr_codigos add column if not exists conta_id uuid references public.qr4_contas(id) on delete set null;
alter table public.qr_codigos alter column dono drop not null;
alter table public.qr_codigos drop constraint if exists qr_codigos_dono_ou_conta;
alter table public.qr_codigos add constraint qr_codigos_dono_ou_conta check (dono is not null or conta_id is not null);
create index if not exists qr_codigos_conta on public.qr_codigos(conta_id);

-- resumo de leituras para a conta do qrcode4.fun (chamado pelo api.php, que já conferiu o dono)
create or replace function public.qr4_resumo(p_qr uuid, p_dias int default 30) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'dias', coalesce((select jsonb_agg(jsonb_build_object('dia', d::date, 'n', coalesce(c.n, 0)) order by d)
              from generate_series((now() at time zone 'America/Sao_Paulo')::date - (greatest(p_dias, 1) - 1), (now() at time zone 'America/Sao_Paulo')::date, interval '1 day') d
              left join (select (em at time zone 'America/Sao_Paulo')::date dia, count(*) n from public.qr_leituras where qr_id = p_qr group by 1) c on c.dia = d::date), '[]'::jsonb),
    'aparelhos', coalesce((select jsonb_object_agg(coalesce(aparelho, 'outro'), n) from (select aparelho, count(*) n from public.qr_leituras where qr_id = p_qr and em > now() - make_interval(days => greatest(p_dias, 1)) group by 1) a), '{}'::jsonb),
    'unicos', (select count(distinct visitante) from public.qr_leituras where qr_id = p_qr and em > now() - make_interval(days => greatest(p_dias, 1))),
    'mes', (select count(*) from public.qr_leituras where qr_id = p_qr and em > date_trunc('month', now()))
  );
$$;
revoke all on function public.qr4_resumo(uuid, int) from public, anon, authenticated;
grant execute on function public.qr4_resumo(uuid, int) to service_role;
