import "server-only";

import { codigoDoErro, isUuid } from "@/lib/playlists/rules";
import { createClient } from "@/lib/supabase/server";

export type PassoDiagnostico = [rotulo: string, resultado: string];

type Lido = { data: unknown; error: unknown };
const res = (r: Lido) => (r.error ? `erro ${codigoDoErro(r.error)}` : r.data ? "ok" : "ok (sem linha)");

/**
 * Executa, passo a passo, a leitura da playlist com a sessão de quem pede (#326). Só ok/erro, código curto e sim/não:
 * nenhum identificador, e-mail ou título sai daqui. Quem chama confere que há sessão não anônima.
 */
export async function diagnosticarPlaylist(id: string): Promise<PassoDiagnostico[] | null> {
  if (!isUuid(id)) return null;
  const supabase = await createClient();
  const { data: u } = await supabase.auth.getUser();
  const uid = u.user && !u.user.is_anonymous ? u.user.id : null;
  if (!uid) return null;
  const passos: PassoDiagnostico[] = [["uid presente", "sim"]];
  const passo = async (rotulo: string, f: () => PromiseLike<Lido>) => {
    try {
      passos.push([rotulo, res(await f())]);
    } catch (e) {
      passos.push([rotulo, `exceção ${e instanceof Error ? e.name : "?"}`]);
    }
  };
  await passo("select com tema_semana", () => supabase.from("playlists").select("id,title,description,cover_path,tema_semana,curator_id,is_public,profiles!curator_id(display_name)").eq("id", id).maybeSingle());
  await passo("select sem tema_semana", () => supabase.from("playlists").select("id,title,description,cover_path,curator_id,is_public,profiles!curator_id(display_name)").eq("id", id).maybeSingle());
  await passo("select mínimo", () => supabase.from("playlists").select("id,title,curator_id,is_public,profiles!curator_id(display_name)").eq("id", id).maybeSingle());
  await passo("select sem o autor (profiles)", () => supabase.from("playlists").select("id,curator_id,is_public").eq("id", id).maybeSingle());
  await passo("playlist_tracks (com hidden/featured)", () => supabase.from("playlist_tracks").select("position,note,hidden,featured,tracks(id,title,status)").eq("playlist_id", id).order("position"));
  await passo("playlist_tracks (leitura antiga)", () => supabase.from("playlist_tracks").select("position,note,tracks(id,title,status)").eq("playlist_id", id).order("position"));
  try {
    const { data } = await supabase.from("playlists").select("curator_id,deleted_at").eq("id", id).maybeSingle();
    if (data) {
      passos.push(["curator_id é o seu", data.curator_id === uid ? "sim" : "não"]);
      passos.push(["deleted_at nulo", data.deleted_at == null ? "sim" : "não"]);
    } else {
      passos.push(["linha visível pela RLS", "não"]);
    }
  } catch (e) {
    passos.push(["curator_id / deleted_at", `exceção ${e instanceof Error ? e.name : "?"}`]);
  }
  return passos;
}
