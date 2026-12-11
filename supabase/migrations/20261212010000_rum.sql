-- radioOn — Medição real de desempenho (RUM próprio, issue #354, fatia 5) — aditiva.
-- Uma linha por visita amostrada: rota normalizada, país (2 letras) e borda (colo) da Cloudflare e as métricas em ms.
-- Sem dado pessoal: nenhum id de usuário, IP, user agent ou URL completa. Escrita e leitura só pelo servidor
-- (app/api/rum e o painel de /diagnostico, com service_role). Janela de 30 dias aplicada na leitura (sem DELETE).

create table public.rum_amostras (
  id           bigint generated always as identity primary key,
  created_at   timestamptz not null default now(),
  rota         text not null check (rota ~ '^/[a-z/\[\]]{0,40}$'),
  pais         text check (pais is null or pais ~ '^[A-Z]{2}$'),
  colo         text check (colo is null or colo ~ '^[A-Z]{3,4}$'),
  ttfb_ms      integer check (ttfb_ms is null or ttfb_ms between 0 and 60000),
  fcp_ms       integer check (fcp_ms is null or fcp_ms between 0 and 60000),
  lcp_ms       integer check (lcp_ms is null or lcp_ms between 0 and 60000),
  som_ms       integer check (som_ms is null or som_ms between 0 and 60000)
);
create index rum_amostras_criado_idx on public.rum_amostras (created_at desc);
alter table public.rum_amostras enable row level security;

-- Nenhum acesso direto pelo app público (anon/authenticated); o servidor usa service_role.
create policy "rum_amostras: sem acesso direto"
  on public.rum_amostras for select
  to anon, authenticated
  using (false);
