import { cookies } from "next/headers";

import { perfisPublicos } from "@/lib/preferencias/conta";
import { conexoesDemo, demoAtivo } from "@/lib/radio/demo";
import { carregarRadio, type Radio } from "@/lib/radio/queries";
import { completarComSugestoes, LINHA_CONEXOES, MINIMO_CONEXOES, misturarSugestoes, montarConexoes, type Conexao } from "@/lib/seguir/rules";
import { getSessaoAny } from "@/lib/session";
import { perfisResumidos } from "@/lib/stories/bio-queries";

const noStore = { "Cache-Control": "private, no-store" };
type Linha = { itens: Conexao[]; total: number };

/** Fontes de "Para conhecer" (#433) a partir do catálogo: artistas em alta e playlisters das playlists mais ouvidas. */
function fontesDoCatalogo(radio: Radio): string[][] {
  const unicos = (l: string[]) => [...new Set(l)];
  return [unicos(radio.emAlta.map((r) => r.faixa.artistId)), unicos(radio.playlists.map((p) => p.curatorId))];
}

/** Candidatos com folga: parte cai no filtro de perfil real/excluído/privado. */
const folga = (linha: Linha) => 3 * (LINHA_CONEXOES - linha.itens.length);

// Carrossel do menu lateral (#404): quem você segue e quem te segue (RLS de follows: só os vínculos da própria conta).
// Com menos de 6 conexões, completa com sugestões reais "Para conhecer" (#433). Sem conta de verdade → 401.
export async function GET() {
  // E2E: a prévia não tem conta; fora de produção o cookie da gaveta logada (`radioon_demo_menu`) usa a demonstração:
  // `1` = Lia Norte (com conexões); `ouvinte`/`playlister` = conta nova, sem conexões. `radioon_demo_sem_perfis`
  // simula um banco sem outros perfis (linha ausente).
  const jar = demoAtivo() ? await cookies() : null;
  const demo = jar?.get("radioon_demo_menu")?.value;
  if (jar && demo) {
    const d = conexoesDemo();
    const comConexoes = demo === "1";
    const eu = comConexoes ? "demo-lia" : "demo-teo";
    const seguindo = comConexoes ? d.seguindo : [];
    const seguidores = comConexoes ? d.seguidores : [];
    const base = montarConexoes(eu, seguindo, seguidores, await perfisResumidos([...seguindo, ...seguidores].map((v) => v.id), d.nomes));
    if (base.itens.length >= MINIMO_CONEXOES) return Response.json(base, { headers: noStore });
    const fontes = jar.get("radioon_demo_sem_perfis") ? [] : fontesDoCatalogo(await carregarRadio());
    // A Lia da demonstração é a própria conta "1": não sugere a si mesma.
    const propria = comConexoes ? Object.keys(d.nomes).filter((k) => d.nomes[k] === "Lia Norte") : [];
    const excluir = new Set([eu, ...propria, ...base.itens.map((c) => c.id)]);
    const candidatos = misturarSugestoes(fontes, excluir, folga(base)).filter((id) => id in d.nomes);
    const perfis = await perfisResumidos(candidatos, d.nomes);
    return Response.json(completarComSugestoes(base, candidatos, perfis, new Set(candidatos)), { headers: noStore });
  }

  let sessao;
  try {
    sessao = await getSessaoAny();
  } catch {
    sessao = null;
  }
  if (!sessao || sessao.anonimo) return Response.json({ error: "login necessário" }, { status: 401, headers: noStore });
  const eu = sessao.userId;
  const [seguindo, seguidores, escutas, radio] = await Promise.all([
    sessao.supabase.from("follows").select("followed_id, created_at").eq("follower_id", eu).order("created_at", { ascending: false }).limit(200),
    sessao.supabase.from("follows").select("follower_id, created_at").eq("followed_id", eu).order("created_at", { ascending: false }).limit(200),
    // RLS: a pessoa só lê as próprias escutas.
    sessao.supabase.from("listen_events").select("track_id").eq("user_id", eu).order("started_at", { ascending: false }).limit(300),
    carregarRadio().catch((e: unknown) => {
      console.error("[conexoes] catálogo para sugestões:", e instanceof Error ? e.message : e);
      return null;
    }),
  ]);
  // Erro não some em silêncio: vai ao log do Worker e a linha cai para as sugestões.
  for (const [nome, r] of [["seguindo", seguindo], ["seguidores", seguidores], ["escutas", escutas]] as const) {
    if (r.error) console.error(`[conexoes] ${nome}:`, r.error.message);
  }
  const a = ((seguindo.data ?? []) as { followed_id: string; created_at: string }[]).map((l) => ({ id: l.followed_id, desde: l.created_at }));
  const b = ((seguidores.data ?? []) as { follower_id: string; created_at: string }[]).map((l) => ({ id: l.follower_id, desde: l.created_at }));
  const base = montarConexoes(eu, a, b, await perfisResumidos([...new Set([...a, ...b].map((v) => v.id))]));
  if (base.itens.length >= MINIMO_CONEXOES || !radio) return Response.json(base, { headers: noStore });

  // "Para conhecer": artistas que a pessoa ouviu (mais recentes primeiro) e não segue, em alta e playlisters.
  const artistaDe = new Map(radio.faixas.map((f) => [f.id, f.artistId]));
  const ouvidos = [...new Set(((escutas.data ?? []) as { track_id: string }[]).flatMap((e) => artistaDe.get(e.track_id) ?? []))];
  const seguidos = new Set(a.map((v) => v.id));
  const excluir = new Set([eu, ...seguidos, ...base.itens.map((c) => c.id)]);
  const candidatos = misturarSugestoes([ouvidos, ...fontesDoCatalogo(radio)], excluir, folga(base));
  // Só perfis reais do banco (sem nomes de demonstração) e públicos.
  const [perfis, publicos] = await Promise.all([perfisResumidos(candidatos), perfisPublicos(candidatos)]);
  return Response.json(completarComSugestoes(base, candidatos, perfis, publicos), { headers: noStore });
}
