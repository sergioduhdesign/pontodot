-- v203 — A IA EXTERNA COMO PESSOA DA EQUIPE
-- Cada IA conectada pode ganhar um perfil próprio (profiles, role team, com chave de responsável): aparece em toda lista
-- de pessoas, recebe tarefa como qualquer um e o que for avisado a esse perfil cai na caixa de eventos dela.
alter table public.profiles add column if not exists eh_ia boolean not null default false;      -- perfil de IA externa (não é humano)
alter table public.profiles add column if not exists ia_chave uuid;                             -- a conexão (pd_chaves_ia) dona deste perfil
alter table public.pd_chaves_ia add column if not exists perfil_id uuid;                        -- o perfil-pessoa desta IA

-- o aviso destinado ao perfil da IA também vira evento para ela (além dos avisos da pessoa dona e da cobertura "casa")
create or replace function public.pd_ia_evento_do_aviso() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.pd_ia_eventos (chave_id, user_id, tipo, tarefa, titulo, resumo, origem_id)
  select c.id, new.user_id, new.type,
         upper(substring(coalesce(new.link, '') || ' ' || coalesce(new.title, '') || ' ' || coalesce(new.body, '') from '(?i)SD-[0-9]+')),
         left(new.title, 140), left(coalesce(new.body, ''), 300), new.id::text
    from public.pd_chaves_ia c
    join public.profiles pf on pf.id = c.user_id and pf.role in ('admin', 'team')
   where c.ativo and (c.expira_em is null or c.expira_em > now())
     and new.type <> 'ia_parada'
     and (c.user_id = new.user_id or c.perfil_id = new.user_id or c.cobertura = 'casa')
  on conflict (chave_id, origem_id) do nothing;
  return new;
exception when others then
  return new;
end $$;
