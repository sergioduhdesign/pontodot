-- v201 — CAIXA DE EVENTOS DAS IAs EXTERNAS (durável, com confirmação e sem trabalho em dobro)
-- Todo aviso que a pessoa recebe no sino (tabela notifications: tarefa atribuída, pedido de correção,
-- aprovação, comentário, falha de publicação...) vira também um EVENTO para cada IA ligada a essa pessoa.
-- A IA lê com eventos_ler e confirma com evento_confirmar (MCP). O que não foi confirmado continua pendente
-- e volta na próxima leitura com o MESMO id: é esse id que impede produzir duas vezes.
-- cobertura da chave: 'pessoa' (só o que é dela, padrão) | 'casa' (o dono autoriza receber os avisos de todos).
alter table public.pd_chaves_ia add column if not exists cobertura text not null default 'pessoa';

create table if not exists public.pd_ia_eventos (
  id            uuid primary key default gen_random_uuid(),
  chave_id      uuid not null,               -- IA que deve receber
  user_id       uuid not null,               -- pessoa a quem o aviso se refere
  tipo          text not null,               -- task_new | task_status | task_change_request | task_approved | comment | ...
  tarefa        text,                        -- SD-#### quando houver
  titulo        text,
  resumo        text,                        -- curto, sem arquivo: o detalhe a IA lê autenticada (tarefa_chamado / ver_tarefa)
  origem_id     text not null,               -- id do aviso de origem: garante um evento por aviso
  criado_em     timestamptz not null default now(),
  entregue_em   timestamptz,                 -- última vez que a IA leu
  entregas      integer not null default 0,  -- quantas vezes foi entregue (reenvio)
  confirmado_em timestamptz,                 -- a IA confirmou o recebimento
  nota          text,
  alertado_em   timestamptz,                 -- o relógio já avisou a pessoa e os admins de que ficou parado
  unique (chave_id, origem_id)
);
alter table public.pd_ia_eventos add column if not exists alertado_em timestamptz;   -- para quem rodou a primeira versão deste arquivo
create index if not exists pd_ia_eventos_pend on public.pd_ia_eventos (chave_id, criado_em) where confirmado_em is null;
alter table public.pd_ia_eventos enable row level security;
-- sem policy: só o servidor lê e escreve

create or replace function public.pd_ia_evento_do_aviso() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.pd_ia_eventos (chave_id, user_id, tipo, tarefa, titulo, resumo, origem_id)
  select c.id, new.user_id, new.type,
         upper(substring(coalesce(new.link, '') || ' ' || coalesce(new.title, '') || ' ' || coalesce(new.body, '') from '(?i)SD-[0-9]+')),
         left(new.title, 140), left(coalesce(new.body, ''), 300), new.id::text
    from public.pd_chaves_ia c
    join public.profiles pf on pf.id = c.user_id and pf.role in ('admin', 'team')   -- IA de cliente não tem caixa de eventos
   where c.ativo and (c.expira_em is null or c.expira_em > now())
     and new.type <> 'ia_parada'                                                  -- o alerta de "IA parada" é para gente, não volta para a IA
     and (c.user_id = new.user_id or c.cobertura = 'casa')
  on conflict (chave_id, origem_id) do nothing;
  return new;
exception when others then
  return new;   -- a caixa das IAs nunca pode impedir o aviso da pessoa
end $$;

drop trigger if exists pd_ia_evento_do_aviso on public.notifications;
create trigger pd_ia_evento_do_aviso after insert on public.notifications
  for each row execute function public.pd_ia_evento_do_aviso();

-- marca a entrega (e conta o reenvio) de vários eventos de uma vez
create or replace function public.pd_ia_eventos_entregar(p_ids uuid[]) returns void
language sql security definer set search_path = public as $$
  update public.pd_ia_eventos set entregue_em = now(), entregas = entregas + 1 where id = any(p_ids);
$$;
revoke all on function public.pd_ia_eventos_entregar(uuid[]) from public, anon, authenticated;
