// Links inteligentes do perfil (#405): um único campo "Adicionar link" aceita @ ou URL e reconhece a rede.
// Regras puras (o servidor valida de novo ao gravar). Só https, sem credenciais; até 6 links.

export const MAX_LINKS = 6;

export type RedeLink = "instagram" | "youtube" | "spotify" | "tiktok" | "soundcloud" | "bandcamp" | "site";

export const ROTULO_REDE: Record<RedeLink, string> = {
  instagram: "Instagram",
  youtube: "YouTube",
  spotify: "Spotify",
  tiktok: "TikTok",
  soundcloud: "SoundCloud",
  bandcamp: "Bandcamp",
  site: "Site",
};

export type LinkPerfil = {
  rede: RedeLink;
  /** URL canônica (https). */
  url: string;
  /** O que aparece no perfil: @usuário, nome do artista ou domínio do site. */
  rotulo: string;
};

const HOSTS: [RedeLink, string[]][] = [
  ["instagram", ["instagram.com", "instagr.am"]],
  ["youtube", ["youtube.com", "youtu.be", "music.youtube.com"]],
  ["spotify", ["spotify.com"]],
  ["tiktok", ["tiktok.com"]],
  ["soundcloud", ["soundcloud.com", "on.soundcloud.com"]],
  ["bandcamp", ["bandcamp.com"]],
];

const HANDLE = /^[a-z0-9._-]{1,30}$/i;

function redeDoHost(h: string): RedeLink | null {
  for (const [rede, hosts] of HOSTS) if (hosts.some((d) => h === d || h.endsWith(`.${d}`))) return rede;
  return null;
}

/** Primeiro segmento do caminho, sem @ (ex.: instagram.com/@lia/ → "lia"). */
function primeiroSegmento(u: URL): string {
  return decodeURIComponent(u.pathname.split("/").filter(Boolean)[0] ?? "").replace(/^@/, "");
}

/**
 * Reconhece o que a pessoa colou. "@lia" sozinho vira Instagram (a rede mais comum para @); "@lia" com a rede escolhida
 * usa a rede pedida. URL sem esquema ganha https. Inválido (http, credenciais, host sem ponto, @ com caractere estranho)
 * → null.
 */
export function reconhecerLink(entrada: string, redeDoArroba: Exclude<RedeLink, "site" | "spotify" | "bandcamp"> = "instagram"): LinkPerfil | null {
  const t = entrada.trim();
  if (!t || t.length > 200) return null;
  if (t.startsWith("@")) {
    const user = t.slice(1);
    if (!HANDLE.test(user)) return null;
    const base: Record<typeof redeDoArroba, string> = {
      instagram: `https://instagram.com/${user}`,
      tiktok: `https://www.tiktok.com/@${user}`,
      youtube: `https://www.youtube.com/@${user}`,
      soundcloud: `https://soundcloud.com/${user}`,
    };
    return { rede: redeDoArroba, url: base[redeDoArroba], rotulo: `@${user}` };
  }
  let u: URL;
  try {
    u = new URL(/^[a-z][a-z0-9+.-]*:/i.test(t) ? t : `https://${t}`);
  } catch {
    return null;
  }
  if (u.protocol !== "https:" || u.username || u.password || !u.hostname.includes(".")) return null;
  u.hash = "";
  const h = u.hostname.toLowerCase().replace(/^www\./, "");
  const rede = redeDoHost(h) ?? "site";
  const url = u.toString();
  if (rede === "site") return { rede, url, rotulo: h };
  if (rede === "bandcamp") {
    const sub = h.replace(/\.bandcamp\.com$/, "");
    return { rede, url, rotulo: sub && sub !== "bandcamp.com" ? sub : "Bandcamp" };
  }
  if (rede === "spotify") return { rede, url, rotulo: "Spotify" };
  const seg = primeiroSegmento(u);
  // YouTube: /@canal vira @canal; /channel/… e youtu.be ficam como "YouTube".
  if (rede === "youtube") return { rede, url, rotulo: u.pathname.startsWith("/@") && HANDLE.test(seg) ? `@${seg}` : "YouTube" };
  return { rede, url, rotulo: seg && HANDLE.test(seg) ? `@${seg}` : ROTULO_REDE[rede] };
}

/** Acrescenta sem repetir a mesma URL e sem passar do limite; devolve a lista original quando não cabe. */
export function adicionarLink(lista: readonly LinkPerfil[], novo: LinkPerfil): LinkPerfil[] {
  if (lista.length >= MAX_LINKS || lista.some((l) => l.url === novo.url)) return [...lista];
  return [...lista, novo];
}

/** Move um link de posição (arrastar ou setas do teclado). */
export function moverLink(lista: readonly LinkPerfil[], de: number, para: number): LinkPerfil[] {
  const n = [...lista];
  if (de < 0 || de >= n.length || para < 0 || para >= n.length) return n;
  const [x] = n.splice(de, 1);
  n.splice(para, 0, x);
  return n;
}

/** Coluna `profiles.links` (jsonb, lista de URLs) → links reconhecidos, na ordem gravada, sem repetir; inválido some. */
export function linksDaLinha(valor: unknown): LinkPerfil[] {
  if (!Array.isArray(valor)) return [];
  let r: LinkPerfil[] = [];
  for (const v of valor) {
    const l = typeof v === "string" ? reconhecerLink(v) : null;
    if (l) r = adicionarLink(r, l);
  }
  return r;
}

/**
 * Lista enviada pelo dono → URLs canônicas para gravar. Cada item precisa ser reconhecido; repetidos caem; mais de
 * 6 ou item inválido → undefined (o servidor recusa tudo).
 */
export function parseLinks(valor: unknown): string[] | undefined {
  if (!Array.isArray(valor) || valor.length > MAX_LINKS) return undefined;
  const urls: string[] = [];
  for (const v of valor) {
    const l = typeof v === "string" ? reconhecerLink(v) : null;
    if (!l) return undefined;
    if (!urls.includes(l.url)) urls.push(l.url);
  }
  return urls;
}
