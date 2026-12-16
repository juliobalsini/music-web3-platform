// Link do Player On (#404): `/faixa/<id>?de=radio` abre direto a Rádio com a faixa no topo (`/?tocar=<id>`).
// Robôs de pré-visualização (WhatsApp, redes, buscadores) seguem recebendo a página com a meta OG.

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Agentes que leem a meta OG/Twitter para montar a prévia do link (não executam JS nem tocam áudio). */
const ROBO =
  /(?:^|[^a-z])bot\b|bot\/|crawler|spider|preview|facebookexternalhit|facebookcatalog|meta-externalagent|whatsapp|telegram|slack|discord|linkedin|skype|pinterest|redditbot|embedly|iframely|vkshare|quora link|outbrain|nuzzel|bitlybot|mastodon|bluesky|google-inspectiontool|googleother|bingpreview|applebot|yandex|baidu|duckduck|petalbot|headlesschrome\/.*lighthouse|^$/i;

export function ehRoboDePrevia(ua: string | null | undefined): boolean {
  return ROBO.test((ua ?? "").trim());
}

/** Id válido da faixa de `?tocar=` (Rádio), ou null. */
export function lerFaixaCompartilhada(v: string | string[] | undefined): string | null {
  const s = Array.isArray(v) ? v[0] : v;
  return s && UUID.test(s) ? s.toLowerCase() : null;
}

/** Destino do redirecionamento para pessoas, ou null quando a página deve ser servida como está. */
export function destinoLinkRadio(caminho: string, busca: URLSearchParams, ua: string | null | undefined): string | null {
  if (busca.get("de") !== "radio") return null;
  const m = /^\/faixa\/([^/]+)\/?$/.exec(caminho);
  if (!m || !UUID.test(m[1])) return null;
  if (ehRoboDePrevia(ua)) return null;
  return `/?tocar=${m[1].toLowerCase()}`;
}
