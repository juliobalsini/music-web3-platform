import { getCloudflareContext } from "@opennextjs/cloudflare";

import { lerAmostra, lerColo, lerPais, lerPausa, RUM_POR_MINUTO } from "@/lib/rum/rules";
import { createAdminClient } from "@/lib/supabase/admin";

// Beacon do RUM próprio (#354, fatia 5). Público de propósito (mede visitantes sem conta), mas:
// só a mesma origem, corpo pequeno e validado, limite por IP (na memória do Worker) e nada pessoal gravado
// (o IP só vira chave do limite e não sai daqui). Falha de gravação nunca aparece para quem navega.
const vazio = () => new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
const janelas = new Map<string, { inicio: number; n: number }>();

function dentroDoLimite(ip: string, agora = Date.now()): boolean {
  if (janelas.size > 5000) janelas.clear();
  const j = janelas.get(ip);
  if (!j || agora - j.inicio > 60_000) {
    janelas.set(ip, { inicio: agora, n: 1 });
    return true;
  }
  j.n += 1;
  return j.n <= RUM_POR_MINUTO;
}

function mesmaOrigem(request: Request): boolean {
  const origem = request.headers.get("origin");
  if (!origem) return request.headers.get("sec-fetch-site") === "same-origin";
  try {
    return new URL(origem).host === new URL(request.url).host;
  } catch {
    return false;
  }
}

function colo(): string | null {
  try {
    return lerColo((getCloudflareContext().cf as { colo?: unknown } | undefined)?.colo);
  } catch {
    return null; // fora do Worker (dev, testes)
  }
}

export async function POST(request: Request) {
  if (!mesmaOrigem(request)) return vazio();
  if (Number(request.headers.get("content-length") ?? 0) > 1024) return vazio();
  const ip = request.headers.get("cf-connecting-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "?";
  if (!dentroDoLimite(ip)) return vazio();
  const texto = await request.text().catch(() => "");
  if (texto.length > 1024) return vazio();
  let corpo: unknown = null;
  try {
    corpo = JSON.parse(texto);
  } catch {
    return vazio();
  }
  // Pausa não pedida (#385): só o log do Worker (Workers Logs), sem banco.
  const pausa = lerPausa(corpo);
  if (pausa) {
    console.log(`[pausa] ${pausa.motivo} ctx=${pausa.ctx} vis=${pausa.vis} pais=${lerPais(request.headers.get("cf-ipcountry")) ?? "?"}`);
    return vazio();
  }
  const a = lerAmostra(corpo);
  if (!a) return vazio();
  try {
    await createAdminClient().from("rum_amostras").insert({
      rota: a.rota,
      pais: lerPais(request.headers.get("cf-ipcountry")),
      colo: colo(),
      ttfb_ms: a.ttfb,
      fcp_ms: a.fcp,
      lcp_ms: a.lcp,
      som_ms: a.som,
    });
  } catch {
    /* sem service_role (prévias) ou tabela ausente: ignora */
  }
  return vazio();
}
