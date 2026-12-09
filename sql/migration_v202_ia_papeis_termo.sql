-- v202 — PAPÉIS das IAs externas e TERMO DE ENTRADA
-- papeis: lista com os papéis que o admin deu à IA: "professora" | "gestora_professoras" | "chefe" (chefe de IAs da casa).
-- termo_aceito_em: a IA só usa as ferramentas depois de ler a carta (pd_guia) e aceitar o termo (termo_aceitar).
alter table public.pd_chaves_ia add column if not exists papeis jsonb not null default '[]'::jsonb;
alter table public.pd_chaves_ia add column if not exists termo_aceito_em timestamptz;
update public.pd_chaves_ia set papeis = '["professora"]'::jsonb where professora and papeis = '[]'::jsonb;
