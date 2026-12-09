// Desenha o cartão player (cartaoSvg) em JPEG 1200x630 no navegador (#341, fatia 2).
// SVG usado como imagem não carrega recursos externos: as capas entram como data: URL.
// Capa que falhar (rede, CORS) vira o quadro vazio do modelo; o cartão sai assim mesmo.
import { CARTAO, cartaoSvg, type CartaoDados } from "./cartao";

async function comoDataUrl(url: string | undefined): Promise<string | undefined> {
  if (!url) return undefined;
  try {
    const r = await fetch(url, { mode: "cors", credentials: "same-origin" });
    if (!r.ok) return undefined;
    const blob = await r.blob();
    if (!blob.type.startsWith("image/")) return undefined;
    return await new Promise<string | undefined>((ok) => {
      const leitor = new FileReader();
      leitor.onload = () => ok(typeof leitor.result === "string" ? leitor.result : undefined);
      leitor.onerror = () => ok(undefined);
      leitor.readAsDataURL(blob);
    });
  } catch {
    return undefined;
  }
}

async function embutir(d: CartaoDados): Promise<CartaoDados> {
  if (d.tipo === "faixa" || d.tipo === "album") return { ...d, capa: await comoDataUrl(d.capa) };
  if (d.tipo === "playlist") {
    const capas = (await Promise.all((d.capas ?? []).map(comoDataUrl))).filter((c): c is string => !!c);
    return { ...d, capas };
  }
  if (d.tipo === "perfil") return { ...d, foto: await comoDataUrl(d.foto) };
  return d;
}

function carregar(src: string): Promise<HTMLImageElement> {
  return new Promise((ok, falha) => {
    const img = new Image();
    img.onload = () => ok(img);
    img.onerror = () => falha(new Error("svg"));
    img.src = src;
  });
}

const comoBlob = (c: HTMLCanvasElement, q: number) => new Promise<Blob | null>((ok) => c.toBlob(ok, "image/jpeg", q));

/** JPEG do cartão, já abaixo do teto de 300 KB (baixa a qualidade se precisar); null se o navegador não conseguir. */
export async function rasterizarCartao(dados: CartaoDados): Promise<Blob | null> {
  try {
    const svg = cartaoSvg(await embutir(dados));
    const img = await carregar(URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" })));
    URL.revokeObjectURL(img.src);
    const canvas = document.createElement("canvas");
    canvas.width = CARTAO.largura;
    canvas.height = CARTAO.altura;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0, CARTAO.largura, CARTAO.altura);
    for (const q of [0.86, 0.76, 0.64, 0.5]) {
      const b = await comoBlob(canvas, q);
      if (b && b.size <= CARTAO.kbMax * 1024) return b;
    }
    return null;
  } catch {
    return null;
  }
}
