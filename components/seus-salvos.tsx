import Link from "next/link";

import { CarrosselFaixas } from "@/components/carrossel-faixas";
import { ContinueOuvindo } from "@/components/continue-ouvindo";
import { CarrosselPlaylists } from "@/components/vitrine-playlists";
import { dadosDemo, perfilDemoAtivo } from "@/lib/perfil/dados";
import { urlCapaPlaylist } from "@/lib/playlists/capa";
import { continuarOuvindo, type PlaylistSemana, type Radio } from "@/lib/radio/queries";
import { getSessaoAny } from "@/lib/session";

type Crua = { id: string; title: string; is_public: boolean; cover_path: string | null; faixas: string[] };

/**
 * Seus salvos (#475, Navegação v3): o que era pessoal na Biblioteca, na 1ª linha do Explorar. Continue ouvindo, curtidas,
 * suas playlists (inclusive privadas) e as playlists salvas. Visitante: só o histórico do aparelho e um link para entrar.
 * `/biblioteca` redireciona para cá (`#seus-salvos`). Tela de consumo: nada de criar (#404).
 */
export async function SeusSalvos({ radio, curtidas }: { radio: Radio; curtidas: Set<string> }) {
  const agora = new Date().getTime();
  const [demo, sessaoBruta] = await Promise.all([perfilDemoAtivo(), getSessaoAny().catch(() => null)]);
  const sessao = demo ? null : sessaoBruta;
  const conta = sessao && !sessao.anonimo ? sessao : null;
  const dDemo = demo ? dadosDemo(radio, agora) : null;

  const [continuar, minhas, salvasIds] = await Promise.all([
    sessao ? continuarOuvindo(sessao.userId, radio.faixas).catch(() => []) : Promise.resolve([]),
    dDemo
      ? Promise.resolve<Crua[]>(dDemo.playlists.filter((p) => !p.arquivada).map((p) => ({ ...p, cover_path: null })))
      : conta
        ? conta.supabase
            .from("playlists")
            .select("id,title,is_public,cover_path,playlist_tracks(track_id,position)")
            .eq("curator_id", conta.userId)
            .is("archived_at", null)
            .order("created_at", { ascending: false })
            .limit(30)
            .then(
              ({ data }) =>
                (data ?? []).map((p) => ({
                  id: p.id, title: p.title, is_public: p.is_public, cover_path: p.cover_path,
                  faixas: [...p.playlist_tracks].sort((x, y) => x.position - y.position).map((i) => i.track_id),
                })) as Crua[],
              () => [] as Crua[],
            )
        : Promise.resolve<Crua[]>([]),
    conta
      ? conta.supabase
          .from("playlist_saves")
          .select("playlist_id")
          .eq("user_id", conta.userId)
          .order("created_at", { ascending: false })
          .limit(50)
          .then(({ data }) => (data ?? []).map((s) => s.playlist_id as string), () => [] as string[])
      : Promise.resolve<string[]>([]),
  ]);

  const logado = !!conta || !!dDemo;
  const porId = new Map(radio.faixas.map((f) => [f.id, f]));
  const curtidasFaixas = radio.faixas.filter((f) => curtidas.has(f.id));
  const suas: PlaylistSemana[] = minhas.map((p) => {
    const mosaico = p.faixas.flatMap((id) => porId.get(id) ?? []).slice(0, 4).map((f) => ({ id: f.id, title: f.title, hasCover: f.hasCover }));
    return { id: p.id, title: p.title, curator: null, curatorId: "", trackCount: p.faixas.length, capa: mosaico[0] ?? null, mosaico, capaPropria: urlCapaPlaylist(p.id, p.cover_path) };
  });
  const publicas = new Map(radio.todasPlaylists.map((p) => [p.id, p]));
  const salvas = salvasIds.flatMap((id) => publicas.get(id) ?? []);
  const validos = [...radio.todasPlaylists.map((p) => p.id), ...radio.albuns.map((a) => a.id), ...radio.faixas.map((f) => f.artistId)];

  return (
    <section id="seus-salvos" aria-labelledby="seus-salvos-titulo" data-testid="seus-salvos" className="flex scroll-mt-16 flex-col gap-4">
      <h2 id="seus-salvos-titulo" className="text-lg font-bold text-balance">Seus salvos</h2>
      <ContinueOuvindo nivel={3} faixas={radio.faixas} servidor={continuar} validos={validos} />
      {curtidasFaixas.length > 0 && <CarrosselFaixas nivel={3} titulo="Curtidas" faixas={curtidasFaixas} />}
      <CarrosselPlaylists nivel={3} titulo="Suas playlists" lista={suas} testId="salvos-suas-playlists" />
      <CarrosselPlaylists nivel={3} titulo="Playlists salvas" lista={salvas} testId="salvos-playlists-salvas" />
      {!logado ? (
        <Link href="/login?next=/explorar" className="foco-claro flex min-h-11 w-fit items-center rounded-full bg-[var(--ds-surface)] px-4 font-semibold hover:bg-[var(--ds-surface-2)]">
          Entre para salvar o que curtir
        </Link>
      ) : (
        curtidasFaixas.length + suas.length + salvas.length === 0 && (
          <p className="text-sm text-[var(--ds-texto-2)]">Curta faixas e salve playlists: elas aparecem aqui.</p>
        )
      )}
    </section>
  );
}
