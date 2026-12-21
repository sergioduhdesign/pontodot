-- v212: marca que a IA já herdou o universo da dona (permite à dona reduzir depois sem a herança voltar)
alter table public.profiles add column if not exists ia_herdou_em timestamptz;
