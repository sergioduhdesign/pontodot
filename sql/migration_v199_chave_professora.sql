-- v199: a IA de uma chave pode ser PROFESSORA da Escola Agêntica (corrige aulas, propõe cursos, recomenda formação).
alter table public.pd_chaves_ia add column if not exists professora boolean not null default false;
