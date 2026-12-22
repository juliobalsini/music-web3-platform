-- #460: capa opcional do perfil (foto horizontal, separada do avatar). Guarda só a chave do objeto em covers/<conta>/<uuid>
-- (mesmo prefixo das capas e da foto própria); a URL é a rota do app, que assina o bucket. Aditiva: nada é alterado.
alter table public.profiles add column if not exists capa_key text;
alter table public.profiles drop constraint if exists profiles_capa_key_check;
alter table public.profiles add constraint profiles_capa_key_check check (capa_key is null or char_length(capa_key) <= 120);
