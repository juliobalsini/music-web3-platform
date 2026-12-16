-- radioOn — Interesse em Recompensas (#404, fatia 2) — aditiva, sem DELETE.
-- Pontos saíram da interface; o menu ganha "Recompensas" (em breve: apoiar artistas descobertos) com "Quero participar".
-- Uma linha por conta (não anônima). Cada pessoa grava e lê só a própria; o total só o servidor conta (/diagnostico).

create table public.recompensas_interesse (
  user_id    uuid primary key references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.recompensas_interesse enable row level security;

create policy "recompensas_interesse: vê o próprio"
  on public.recompensas_interesse for select
  to authenticated
  using (user_id = (select auth.uid()));

create policy "recompensas_interesse: registra o próprio (conta, não anônima)"
  on public.recompensas_interesse for insert
  to authenticated
  with check (
    user_id = (select auth.uid())
    and coalesce((select auth.jwt()) ->> 'is_anonymous', 'false') <> 'true'
  );
