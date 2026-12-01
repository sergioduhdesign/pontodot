-- v195 · Checklist dentro da tarefa
-- Cada item: { t: texto, f: feito, n: comentário, np: autor do comentário, ne: quando, por: quem ticou, em: quando }
alter table public.tasks add column if not exists checklist jsonb not null default '[]'::jsonb;
comment on column public.tasks.checklist is 'Checklist da tarefa: lista de itens com feito/comentário (v195)';
