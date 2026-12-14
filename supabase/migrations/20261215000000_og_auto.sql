-- radioOn — Cartão player gerado no GitHub Actions (issue #385, item 2b) — aditiva.
-- O cartão desenhado no navegador do dono (og_path, #341) não chegou a ser gravado em produção. O transcodificador
-- (scripts/cartoes-og.mjs, a cada 30 min) passa a gerar o JPEG 1200x630 de TODA faixa, playlist, álbum e perfil público
-- com sharp e grava em audio/stream/og/ (único prefixo que a chave de escrita do Actions alcança; o proxy já serve).
-- Gravada só pela conexão do Actions (SUPABASE_DB_URL): sem grant de update para authenticated/anon. Nula = sem cartão.
-- A meta usa og_path quando existe e, senão, og_auto; sem nenhum dos dois, /og.jpg.

alter table public.tracks add column og_auto text check (og_auto is null or og_auto ~ '^audio/stream/og/faixa-[0-9a-f-]{36}-[0-9a-f]{16}\.jpg$');
alter table public.playlists add column og_auto text check (og_auto is null or og_auto ~ '^audio/stream/og/playlist-[0-9a-f-]{36}-[0-9a-f]{16}\.jpg$');
alter table public.albums add column og_auto text check (og_auto is null or og_auto ~ '^audio/stream/og/album-[0-9a-f-]{36}-[0-9a-f]{16}\.jpg$');
alter table public.profiles add column og_auto text check (og_auto is null or og_auto ~ '^audio/stream/og/perfil-[0-9a-f-]{36}-[0-9a-f]{16}\.jpg$');
