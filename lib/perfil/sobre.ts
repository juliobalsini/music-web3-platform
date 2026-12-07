// Sobre do artista (#274): bio completa, cidade/país e links das redes. Regras puras (validação no servidor).

export const MAX_SOBRE = 1000;
export const MAX_LOCAL = 60;

export type RedeSobre = "instagram" | "youtube" | "spotify" | "site";

export const REDES: { chave: RedeSobre; rotulo: string; hosts: string[] }[] = [
  { chave: "instagram", rotulo: "Instagram", hosts: ["instagram.com"] },
  { chave: "youtube", rotulo: "YouTube", hosts: ["youtube.com", "youtu.be"] },
  { chave: "spotify", rotulo: "Spotify", hosts: ["spotify.com"] },
  { chave: "site", rotulo: "Site", hosts: [] },
];

export type Sobre = {
  sobre: string | null;
  cidade: string | null;
  pais: string | null;
  links: Partial<Record<RedeSobre, string>>;
};

export const SOBRE_VAZIO: Sobre = { sobre: null, cidade: null, pais: null, links: {} };

/** Texto livre: apara; vazio vira null; acima do limite → undefined (inválido). */
export function parseTexto(v: unknown, max: number): string | null | undefined {
  if (v == null) return null;
  if (typeof v !== "string") return undefined;
  const t = v.replace(/\r\n/g, "\n").trim();
  if (t === "") return null;
  return t.length > max ? undefined : t;
}

/**
 * Link de rede: aceita "https://…" ou domínio sem esquema (vira https). Só https, sem credenciais, host válido;
 * redes com domínio fixo exigem o domínio (ou subdomínio). Vazio → null; inválido → undefined.
 */
export function parseLink(v: unknown, hosts: string[]): string | null | undefined {
  if (v == null) return null;
  if (typeof v !== "string") return undefined;
  let t = v.trim();
  if (t === "") return null;
  if (!/^[a-z][a-z0-9+.-]*:/i.test(t)) t = `https://${t}`;
  try {
    const u = new URL(t);
    if (u.protocol !== "https:" || u.username || u.password || !u.hostname.includes(".")) return undefined;
    const h = u.hostname.toLowerCase().replace(/^www\./, "");
    if (hosts.length > 0 && !hosts.some((d) => h === d || h.endsWith(`.${d}`))) return undefined;
    const s = u.toString();
    return s.length > 200 ? undefined : s;
  } catch {
    return undefined;
  }
}

export type SobreForm = { ok: true; valor: Sobre } | { ok: false; erro: string };

export function parseSobreForm(form: { get(nome: string): unknown }): SobreForm {
  const sobre = parseTexto(form.get("sobre"), MAX_SOBRE);
  if (sobre === undefined) return { ok: false, erro: `Use até ${MAX_SOBRE} caracteres no Sobre.` };
  const cidade = parseTexto(form.get("cidade"), MAX_LOCAL);
  const pais = parseTexto(form.get("pais"), MAX_LOCAL);
  if (cidade === undefined || pais === undefined) return { ok: false, erro: `Cidade e país: até ${MAX_LOCAL} caracteres.` };
  const links: Sobre["links"] = {};
  for (const r of REDES) {
    const l = parseLink(form.get(`link_${r.chave}`), r.hosts);
    if (l === undefined) return { ok: false, erro: r.hosts.length ? `Link do ${r.rotulo} inválido (use o endereço de ${r.hosts[0]}).` : "Link do site inválido (use https://…)." };
    if (l) links[r.chave] = l;
  }
  return { ok: true, valor: { sobre, cidade, pais, links } };
}

/** Linha de `profiles` → Sobre (links só se ainda forem https válidos). */
export function sobreDaLinha(l: Record<string, unknown> | null | undefined): Sobre {
  if (!l) return SOBRE_VAZIO;
  const txt = (k: string) => (typeof l[k] === "string" && (l[k] as string).trim() ? (l[k] as string).trim() : null);
  const links: Sobre["links"] = {};
  for (const r of REDES) {
    const v = parseLink(l[`link_${r.chave}`], r.hosts);
    if (v) links[r.chave] = v;
  }
  return { sobre: txt("sobre"), cidade: txt("cidade"), pais: txt("pais"), links };
}

export const sobreVazio = (s: Sobre) => !s.sobre && !s.cidade && !s.pais && Object.keys(s.links).length === 0;

export const localDe = (s: Sobre) => [s.cidade, s.pais].filter(Boolean).join(", ");
