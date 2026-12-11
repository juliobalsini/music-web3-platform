-- radioOn — Ciclo de vida (issue #271, itens 1–3) — aditiva.
-- 1. Story postado fica 24 h no ar; depois vai para o Arquivo do dono (ninguém mais vê), salvo se estiver num Destaque.
--    Stories de bio (bio = true) e da plataforma não vencem. Sem DELETE: só a leitura muda (policy restritiva).
-- 2. Playlist arquivada (`archived_at`) some do público; o dono continua vendo e pode republicar.
-- 3. Destaques: grupos nomeados de stories do Arquivo no perfil do autor. Leitura pública; escrita só pelo servidor
--    (service_role), que confere a autoria dos stories.

create table public.story_highlights (
  id         uuid primary key default gen_random_uuid(),
  author_id  uuid not null references public.profiles (id) on delete cascade,
  title      text not null check (char_length(title) between 1 and 30),
  position   smallint not null default 0,
  created_at timestamptz not null default now()
);
create index story_highlights_author_idx on public.story_highlights (author_id, position);
alter table public.story_highlights enable row level security;

create policy "story_highlights: leitura pública"
  on public.story_highlights for select
  to anon, authenticated
  using (true);

create table public.story_highlight_items (
  highlight_id uuid not null references public.story_highlights (id) on delete cascade,
  story_id     uuid not null references public.stories (id) on delete cascade,
  position     smallint not null default 0,
  primary key (highlight_id, story_id)
);
create index story_highlight_items_story_idx on public.story_highlight_items (story_id);
alter table public.story_highlight_items enable row level security;

create policy "story_highlight_items: leitura pública"
  on public.story_highlight_items for select
  to anon, authenticated
  using (true);

-- Vencido (> 24 h) só aparece ao autor, salvo bio, plataforma ou destaque.
create policy "stories: vencidos só para o autor ou em destaque"
  on public.stories as restrictive for select
  to anon, authenticated
  using (
    created_at > now() - interval '24 hours'
    or bio
    or is_platform
    or author_id = (select auth.uid())
    or exists (select 1 from public.story_highlight_items i where i.story_id = stories.id)
  );

alter table public.playlists add column archived_at timestamptz;

create policy "playlists: arquivadas só para o dono"
  on public.playlists as restrictive for select
  to anon, authenticated
  using (archived_at is null or curator_id = (select auth.uid()));
