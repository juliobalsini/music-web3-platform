-- radioOn — Story de bio com interações (issue #248) — aditiva.
-- O story de bio passa a ter uma linha em public.stories (bio = true), criada pelo servidor (service_role),
-- para reaproveitar curtidas, comentários, visualizações e denúncias (FKs e RLS existentes, sem policy nova).
-- Uma linha de bio por artista. Linhas comuns ficam com bio nulo (o app filtra os posts por "bio is null").

alter table public.stories add column bio boolean check (bio is null or bio);
create unique index stories_bio_por_artista on public.stories (author_id) where bio;
