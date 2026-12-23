-- v214: o dia em que a tarefa foi entregue (para o Termômetro medir prazo de verdade). Opcional; vale daqui para a frente.
alter table public.tasks add column if not exists entregue_em timestamptz;

create or replace function public.pd_marca_entrega() returns trigger language plpgsql as $$
begin
  if new.status = 'ENTREGUE' then
    if old.status is distinct from 'ENTREGUE' then new.entregue_em = now(); end if;
  else
    new.entregue_em = null;
  end if;
  return new;
end $$;

drop trigger if exists tasks_entrega on public.tasks;
create trigger tasks_entrega before update of status on public.tasks
  for each row execute function public.pd_marca_entrega();
