-- v944: contador de visitas dos sites próprios (só o servidor lê e grava)
create table if not exists public.pd_visitas (
  id uuid primary key,
  criado_em timestamptz not null default now(),
  dia date not null default (now() at time zone 'America/Sao_Paulo')::date,
  site text not null,
  pagina text not null default '/',
  origem text,
  campanha text,
  aparelho text,
  visitante text not null,
  segundos int not null default 0,
  interagiu boolean not null default false,
  acao text
);
create index if not exists pd_visitas_dia on public.pd_visitas (dia, site);
create index if not exists pd_visitas_quem on public.pd_visitas (visitante, dia);
alter table public.pd_visitas enable row level security;
revoke all on public.pd_visitas from anon, authenticated;

-- "gente" = ficou 5 s ou mais, mexeu na página ou chamou contato. Uma visita = uma pessoa por dia em cada site.
create or replace function public.pd_visitas_resumo(de date, ate date)
returns json language sql stable set search_path = public as $$
  with v as (
    select site, dia, visitante, to_char(dia, 'YYYY-MM') as mes,
           count(*) as paginas, sum(segundos) as seg,
           (sum(segundos) >= 5 or bool_or(interagiu) or count(acao) > 0) as gente,
           count(acao) as contatos,
           coalesce(min(origem), 'direto') as origem
    from pd_visitas where dia between de and ate
    group by site, dia, visitante
  )
  select json_build_object(
    'meses', coalesce((select json_agg(m) from (
        select site, mes,
               count(*) filter (where gente) as pessoas,
               coalesce(sum(paginas) filter (where gente), 0) as paginas,
               count(*) filter (where not gente) as curtas,
               coalesce(round(avg(seg) filter (where gente)), 0) as tempo,
               coalesce(sum(contatos), 0) as contatos
        from v group by site, mes order by site, mes) m), '[]'::json),
    'origens', coalesce((select json_agg(o) from (
        select site, origem, count(*) as pessoas from v where gente
        group by site, origem order by site, count(*) desc) o), '[]'::json)
  );
$$;
revoke all on function public.pd_visitas_resumo(date, date) from public, anon, authenticated;
grant execute on function public.pd_visitas_resumo(date, date) to service_role;
