-- radioOn — Editar perfil por toques (#459) — aditiva.
-- A frase do perfil vira a bio única, agora com até 150 caracteres (antes 140). Os textos existentes continuam válidos.
alter table public.profiles drop constraint if exists profiles_bio_check;
alter table public.profiles add constraint profiles_bio_check check (bio is null or char_length(bio) <= 150);
