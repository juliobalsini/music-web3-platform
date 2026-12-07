-- radioOn — Identidade do artista (issue #323) — aditiva.
-- Moods (até 5), "Soa como" (até 5 referências) e a faixa de "Ouça primeiro". Leitura pública como o resto do
-- perfil (grant de select já existe); escrita só pelo servidor (service_role), que valida textos e a faixa.

alter table public.profiles add column moods text[] check (moods is null or cardinality(moods) <= 5);
alter table public.profiles add column soa_como text[] check (soa_como is null or cardinality(soa_como) <= 5);
alter table public.profiles add column ouca_primeiro uuid references public.tracks(id) on delete set null;
