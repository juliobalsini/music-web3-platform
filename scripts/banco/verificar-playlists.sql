-- Somente leitura (#326): colunas, migrations e policies de select de playlists/profiles/playlist_tracks.
select table_name, column_name from information_schema.columns
 where table_schema='public' and (
  (table_name='playlists' and column_name in ('description','cover_path','create_key','deleted_at','tema_semana','published_at'))
  or (table_name='playlist_tracks' and column_name in ('hidden','featured','note'))) order by 1,2;
select version from supabase_migrations.schema_migrations order by version desc limit 8;
select tablename, policyname, permissive, cmd, roles, qual from pg_policies
 where schemaname='public' and tablename in ('playlists','profiles','playlist_tracks','tracks') and cmd in ('SELECT','ALL') order by 1,2;
select conrelid::regclass as tabela, conname, confrelid::regclass as alvo from pg_constraint
 where contype='f' and conrelid in ('public.playlists'::regclass,'public.playlist_tracks'::regclass);
select count(*) filter (where deleted_at is null) as playlists_ativas, count(*) filter (where not is_public and deleted_at is null) as rascunhos from public.playlists;
