-- radioOn — Remover destaque (Sprint 2026-51, item 5; #271) — aditiva, sem DELETE.
-- O dono tira um destaque do perfil: o servidor (service_role) marca `hidden_at`; a linha fica (append-only na prática).
-- Destaque removido some para todos e deixa de liberar ao público os stories vencidos que só estavam nele.

alter table public.story_highlights add column hidden_at timestamptz;

create policy "story_highlights: removidos não aparecem"
  on public.story_highlights as restrictive for select
  to anon, authenticated
  using (hidden_at is null);

-- Soma-se (AND) à policy restritiva de 20261211000000: o story vencido só fica público por um destaque não removido.
create policy "stories: vencidos só em destaque não removido"
  on public.stories as restrictive for select
  to anon, authenticated
  using (
    created_at > now() - interval '24 hours'
    or bio
    or is_platform
    or author_id = (select auth.uid())
    or exists (
      select 1
      from public.story_highlight_items i
      join public.story_highlights h on h.id = i.highlight_id
      where i.story_id = stories.id and h.hidden_at is null
    )
  );
