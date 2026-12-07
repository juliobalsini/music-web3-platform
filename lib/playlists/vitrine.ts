// Playlists em vitrine (#338): regras puras do Explorar ("Quem faz a radioOn") e da Rádio ("Playlists em destaque").

type PlaylistV = { id: string; curatorId: string; curator: string | null; trackCount: number; createdAt?: string };
type FaixaV = { artistId: string; artistName: string; createdAt: string };

export type Pessoa = { id: string; nome: string; papel: "artista" | "playlister"; atividade: string };

/**
 * Artistas e playlisters lado a lado, do mais ativo (atividade mais recente: faixa publicada ou playlist criada) ao
 * menos. Quem é os dois aparece uma vez, como Artista. Playlist sem faixa não conta.
 */
export function quemFaz(faixas: FaixaV[], playlists: PlaylistV[], limite = 16): Pessoa[] {
  const porId = new Map<string, Pessoa>();
  for (const f of faixas) {
    const a = porId.get(f.artistId);
    if (!a) porId.set(f.artistId, { id: f.artistId, nome: f.artistName, papel: "artista", atividade: f.createdAt });
    else if (f.createdAt > a.atividade) a.atividade = f.createdAt;
  }
  for (const p of playlists) {
    if (p.trackCount === 0) continue;
    const quando = p.createdAt ?? "";
    const a = porId.get(p.curatorId);
    if (!a) porId.set(p.curatorId, { id: p.curatorId, nome: p.curator ?? "Playlister", papel: "playlister", atividade: quando });
    else if (quando > a.atividade) a.atividade = quando;
  }
  return [...porId.values()].sort((a, b) => b.atividade.localeCompare(a.atividade) || a.nome.localeCompare(b.nome)).slice(0, limite);
}

/**
 * "Playlists em destaque" da Rádio: as do tema da semana primeiro, depois as recém-publicadas e as mais salvas,
 * sem repetir e só com o mínimo de faixas.
 */
export function playlistsEmDestaque<T extends PlaylistV>(tema: T[], todas: T[], maisSalvas: T[], minimo: number, limite = 12): T[] {
  const recentes = [...todas].sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""));
  const vistas = new Set<string>();
  const r: T[] = [];
  for (const p of [...tema, ...recentes.slice(0, 6), ...maisSalvas, ...recentes.slice(6)]) {
    if (r.length >= limite) break;
    if (vistas.has(p.id) || p.trackCount < minimo) continue;
    vistas.add(p.id);
    r.push(p);
  }
  return r;
}
