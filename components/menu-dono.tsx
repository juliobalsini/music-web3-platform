import { CartaoOgDono } from "@/components/cartao-og-dono";
import { MenuEnvio } from "@/components/envios";
import type { AlvoOg } from "@/lib/compartilhar/og";
import type { TipoEnvio } from "@/lib/envios/rules";
import { getSessionRole } from "@/lib/session";

/**
 * ⋯ (Editar/Apagar) só para o dono do item; para os demais, nada. O servidor confere de novo ao apagar.
 * `cartaoOg`: aproveita a visita do dono para manter em dia o cartão player do item (og:image).
 */
export async function MenuDono({ tipo, id, titulo, donoId, cartaoOg }: { tipo: TipoEnvio; id: string; titulo: string; donoId: string; cartaoOg?: AlvoOg }) {
  const sessao = await getSessionRole().catch(() => null);
  if (!sessao || sessao.userId !== donoId) return null;
  return (
    <>
      <MenuEnvio tipo={tipo} id={id} titulo={titulo} depois="/meus-envios" />
      {cartaoOg && <CartaoOgDono alvo={cartaoOg} id={id} />}
    </>
  );
}
