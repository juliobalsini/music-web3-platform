-- radioOn — Sobre do artista (issue #274) — aditiva.
-- Bio completa, cidade/país e links das redes. Leitura pública como o resto do perfil (grant de select já existe);
-- escrita só pelo servidor (service_role), que valida o texto e as URLs.

alter table public.profiles add column sobre text check (sobre is null or char_length(sobre) <= 1000);
alter table public.profiles add column cidade text check (cidade is null or char_length(cidade) <= 60);
alter table public.profiles add column pais text check (pais is null or char_length(pais) <= 60);
alter table public.profiles add column link_instagram text check (link_instagram is null or (link_instagram like 'https://%' and char_length(link_instagram) <= 200));
alter table public.profiles add column link_youtube text check (link_youtube is null or (link_youtube like 'https://%' and char_length(link_youtube) <= 200));
alter table public.profiles add column link_spotify text check (link_spotify is null or (link_spotify like 'https://%' and char_length(link_spotify) <= 200));
alter table public.profiles add column link_site text check (link_site is null or (link_site like 'https://%' and char_length(link_site) <= 200));
