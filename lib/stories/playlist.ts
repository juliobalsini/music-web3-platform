// Story automático "Nova playlist" (#338, item 3). Derivado a cada leitura das playlists públicas (nada é gravado):
// vale por 24 h após a criação, só com o mínimo de faixas e uma capa (própria ou da primeira faixa com capa).

import { DIA_MS, type Story } from "./rules.ts";

export const PREFIXO_PLAYLIST = "pl-";

export type PlaylistParaStory = {
  id: string;
  title: string;
  curator: string | null;
  curatorId: string;
  trackCount: number;
  mosaico?: { id: string; hasCover: boolean }[];
  capaPropria?: string | null;
  createdAt?: string;
};

export const ehStoryDePlaylist = (s: Pick<Story, "id">) => s.id.startsWith(PREFIXO_PLAYLIST);

export function storiesDePlaylist(lista: PlaylistParaStory[], agora: number, minimo: number): Story[] {
  const r: Story[] = [];
  for (const p of lista) {
    if (!p.createdAt || p.trackCount < minimo || agora - Date.parse(p.createdAt) >= DIA_MS) continue;
    const comCapa = p.mosaico?.find((f) => f.hasCover);
    const foto = p.capaPropria || (comCapa ? `/api/tracks/${comCapa.id}/capa` : null);
    if (!foto) continue;
    r.push({
      id: `${PREFIXO_PLAYLIST}${p.id}`,
      authorId: p.curatorId,
      authorName: p.curator?.trim() || "Playlister",
      isPlatform: false,
      body: null,
      hasImage: false,
      trackId: null,
      clipStart: null,
      createdAt: p.createdAt,
      bio: { foto, genero: `Nova playlist: ${p.title}` },
      playlist: { id: p.id, titulo: p.title, faixas: p.trackCount },
    });
  }
  return r.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
