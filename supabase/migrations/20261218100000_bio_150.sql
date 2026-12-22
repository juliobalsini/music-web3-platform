-- #459: a bio única passa de 140 para 150 caracteres (a frase atual já é a bio; nenhum dado é alterado).
alter table public.profiles drop constraint if exists profiles_bio_check;
alter table public.profiles add constraint profiles_bio_check check (bio is null or char_length(bio) <= 150);
