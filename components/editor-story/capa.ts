import { capaGerada } from "@/lib/radio/rules";
import { corMedia, escurecer, type FaixaDoEditor } from "@/lib/stories/editor";

/**
 * Capa da faixa para o cartão de música e a figurinha "Tocando agora" (#387). O desenho é SVG e, ao publicar, vira imagem;
 * SVG como imagem não carrega endereço externo, então a capa entra como data URL (JPEG pequeno). `cores` alimenta o fundo
 * "Cor da capa".
 */
export type CapaCarregada = { dataUrl: string | null; cores: [string, string] };

const LADO = 320;

/** Capa pelo proxy (com CORS) e a cor média; sem capa ou sem CORS, a arte gerada do app. */
export async function carregarCapa(f: Pick<FaixaDoEditor, "id" | "title" | "hasCover">): Promise<CapaCarregada> {
  const g = capaGerada(f.title);
  const gerada: CapaCarregada = { dataUrl: null, cores: [g.cor, g.cor2] };
  if (!f.hasCover) return gerada;
  try {
    const imagem = new Image();
    imagem.crossOrigin = "anonymous";
    imagem.decoding = "async";
    imagem.src = `/api/tracks/${f.id}/capa`;
    await imagem.decode();
    const c = document.createElement("canvas");
    c.width = c.height = LADO;
    const ctx = c.getContext("2d", { willReadFrequently: true })!;
    // Recorte quadrado ao centro (a capa pode não ser quadrada).
    const lado = Math.min(imagem.naturalWidth, imagem.naturalHeight);
    ctx.drawImage(imagem, (imagem.naturalWidth - lado) / 2, (imagem.naturalHeight - lado) / 2, lado, lado, 0, 0, LADO, LADO);
    // Sem CORS, ler os pixels lança erro: cai na arte gerada (a publicação não pode "sujar" o canvas).
    const p = document.createElement("canvas");
    p.width = p.height = 16;
    const pc = p.getContext("2d", { willReadFrequently: true })!;
    pc.drawImage(c, 0, 0, 16, 16);
    const cor = corMedia(pc.getImageData(0, 0, 16, 16).data);
    return { dataUrl: c.toDataURL("image/jpeg", 0.85), cores: [cor, escurecer(cor, 0.35)] };
  } catch {
    return gerada;
  }
}
