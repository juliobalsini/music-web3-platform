-- radioOn — origem de cada escuta (#427), aditiva e anulável (escutas antigas ficam sem origem).
-- Gravada só pelo servidor (/api/listen/start, service_role) logo após listen_start; é rótulo de estatística e
-- não entra na validação da escuta nem nos pontos. A fração ouvida sai de seconds_listened (relógio do servidor)
-- ÷ tracks.duration_sec, sem coluna nova. RLS de listen_events não muda (o dono lê as próprias linhas).

alter table public.listen_events add column origem text check (origem in ('radio', 'playlist', 'link_compartilhado', 'story', 'busca', 'perfil', 'outro'));

-- Playlist, perfil ou story de onde veio o play (só nessas origens).
alter table public.listen_events add column origem_ref uuid;

create index listen_events_origem_ref_idx on public.listen_events (origem_ref, started_at desc) where origem_ref is not null;
