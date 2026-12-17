-- radioOn — Links inteligentes do perfil (issue #405, fatia 3) — aditiva.
-- Uma lista ordenada de até 6 URLs https (Instagram, YouTube, Spotify, TikTok, SoundCloud, Bandcamp ou site); a rede é
-- reconhecida pela URL no servidor. Leitura pública como o resto do perfil (grant de select já existe); escrita só
-- pelo servidor (service_role), que valida cada URL. Nula = o dono ainda não editou: o app lê as colunas link_* antigas
-- (sem apagar dados) e grava aqui na primeira edição.

alter table public.profiles add column links jsonb check (links is null or (jsonb_typeof(links) = 'array' and jsonb_array_length(links) <= 6 and pg_column_size(links) <= 2000));
