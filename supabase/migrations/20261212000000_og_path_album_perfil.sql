-- radioOn — Cartão player por conteúdo para álbum e perfil (issue #341, fatia 3) — aditiva.
-- Mesmo modelo de 20261209000000_og_path: chave no bucket (covers/<dono>/og-<alvo>-<id>-<impressão>.jpg) da imagem
-- 1200x630 usada como og:image. Gravada só pelo servidor (app/api/og, service_role): não há grant de update
-- para authenticated nessas colunas. Nula = a prévia usa /og.jpg.

alter table public.albums add column og_path text check (og_path is null or og_path ~ '^covers/[0-9a-f-]{36}/og-album-[0-9a-f-]{36}-[0-9a-f]{16}\.jpg$');
alter table public.profiles add column og_path text check (og_path is null or og_path ~ '^covers/[0-9a-f-]{36}/og-perfil-[0-9a-f-]{36}-[0-9a-f]{16}\.jpg$');
