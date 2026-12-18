import { NextResponse, type NextRequest } from "next/server";

import { continuacaoDaEstacao } from "@/lib/player/estacao";
import { carregarRadio } from "@/lib/radio/queries";

/** Estação contínua (#455): faixas para seguir depois da fila atual (mesmo artista, gênero/clima, programação). Só leitura pública. */
export async function GET(req: NextRequest) {
  const de = req.nextUrl.searchParams.get("de") ?? "";
  const excluir = new Set((req.nextUrl.searchParams.get("excluir") ?? "").split(",").filter(Boolean).slice(0, 200));
  const radio = await carregarRadio();
  const base = radio.faixas.find((f) => f.id === de);
  const programacao = radio.noAr ? [radio.noAr.faixa, ...radio.noAr.fila] : [];
  const faixas = continuacaoDaEstacao(radio.faixas, base, programacao, excluir);
  return NextResponse.json({ faixas }, { headers: { "Cache-Control": "private, no-store" } });
}
