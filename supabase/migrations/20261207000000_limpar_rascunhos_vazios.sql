-- radioOn — #320 (aditiva): exclusão lógica de rascunhos vazios (bug do 404 #306/#317 deixou vários "Minha playlist N").
-- Sem DELETE: só marca deleted_at. Rascunho vazio = privado, 0 faixas, título padrão, sem descrição nem capa, criado há > 24 h.
-- A função pode ser chamada por rotina futura (somente service_role); roda uma vez agora.

create or replace function public.limpar_rascunhos_vazios()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare n integer;
begin
  update public.playlists p
     set deleted_at = now()
   where p.deleted_at is null
     and p.is_public = false
     and p.title ~ '^Minha playlist [0-9]+$'
     and coalesce(btrim(p.description), '') = ''
     and p.cover_path is null
     and p.created_at < now() - interval '24 hours'
     and not exists (select 1 from public.playlist_tracks t where t.playlist_id = p.id);
  get diagnostics n = row_count;
  return n;
end;
$$;

revoke all on function public.limpar_rascunhos_vazios() from public, anon, authenticated;
grant execute on function public.limpar_rascunhos_vazios() to service_role;

select public.limpar_rascunhos_vazios();
