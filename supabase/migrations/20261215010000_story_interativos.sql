-- radioOn — Figurinhas interativas do story (#387, fatia 3) — aditiva, sem DELETE.
-- `stories.interativo`: enquete (pergunta + 2 opções) ou contagem regressiva (nome + data), com a posição no palco.
-- Validada no servidor ao publicar; desenhada por cima da imagem no visualizador (não vira pixels).
-- Votos: 1 por pessoa (conta ou sessão anônima) por story, gravados só pelo servidor (service_role), que confere o story.

alter table public.stories add column interativo jsonb check (interativo is null or jsonb_typeof(interativo) = 'object');

create table public.story_enquete_votos (
  story_id   uuid not null references public.stories (id) on delete cascade,
  user_id    uuid not null references public.profiles (id) on delete cascade,
  opcao      smallint not null check (opcao in (0, 1)),
  created_at timestamptz not null default now(),
  primary key (story_id, user_id)
);
alter table public.story_enquete_votos enable row level security;

-- Cada pessoa lê só o próprio voto; contagens e gravação passam pelo servidor (sem policy de insert/update/delete).
create policy "story_enquete_votos: vê o próprio voto"
  on public.story_enquete_votos for select
  to authenticated
  using (user_id = (select auth.uid()));
