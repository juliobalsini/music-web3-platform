import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";

import { DIAS_RUM, resumoRum, type LinhaRum } from "./rules";

/** Resumo do RUM dos últimos 30 dias (até 5 mil amostras mais recentes). Sem service_role ou sem tabela → null. */
export async function lerResumoRum() {
  try {
    const desde = new Date(Date.now() - DIAS_RUM * 86_400_000).toISOString();
    const { data, error } = await createAdminClient()
      .from("rum_amostras")
      .select("rota,pais,ttfb_ms,fcp_ms,lcp_ms,som_ms")
      .gte("created_at", desde)
      .order("created_at", { ascending: false })
      .limit(5000);
    if (error) return null;
    return { total: data.length, ...resumoRum((data ?? []) as LinhaRum[]) };
  } catch {
    return null;
  }
}
