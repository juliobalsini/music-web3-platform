import type { CSSProperties } from "react";

import { FigurinhaContagem, FigurinhaEnquete } from "@/components/figurinhas/pacote";
import { restante, type Interativo } from "@/lib/stories/interativos";

/**
 * Desenho de uma figurinha interativa (#387): o mesmo SVG do pacote no editor, na prévia do formulário e no visualizador.
 * Na enquete, `votos` mostra o resultado em barras; na contagem, `agora` define o tempo que falta.
 */
export function DesenhoInterativo({ i, agora, votos, style }: { i: Interativo; agora: number; votos?: [number, number]; style?: CSSProperties }) {
  if (i.tipo === "enquete") return <FigurinhaEnquete pergunta={i.pergunta || "Enquete"} opcoes={i.opcoes} votos={votos} variante={i.variante} style={style} />;
  const r = restante(i.alvo, agora);
  return <FigurinhaContagem titulo={i.titulo} restante={r} variante={i.variante} style={style} />;
}
