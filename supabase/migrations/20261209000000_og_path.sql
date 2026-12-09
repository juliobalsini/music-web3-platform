-- radioOn — Cartão player por conteúdo (issue #341, fatia 2) — aditiva.
-- Chave no bucket (prefixo covers/, servido pelo proxy de áudio) da imagem 1200x630 usada como og:image.
-- Gerada no navegador do dono e confirmada pelo servidor (app/api/og); nula = prévia usa /og.jpg.
-- A chave leva a impressão do conteúdo (título, capa, faixas): conteúdo novo = chave nova.

alter table public.tracks add column og_path text check (og_path is null or og_path ~ '^covers/[0-9a-f-]{36}/og-(faixa|playlist)-[0-9a-f-]{36}-[0-9a-f]{16}\.jpg$');
alter table public.playlists add column og_path text check (og_path is null or og_path ~ '^covers/[0-9a-f-]{36}/og-(faixa|playlist)-[0-9a-f-]{36}-[0-9a-f]{16}\.jpg$');
