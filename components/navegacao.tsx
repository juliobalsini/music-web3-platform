import { NavInferior } from "@/components/nav-inferior";
import { NavV3 } from "@/components/nav-v3";
import { resolverConta } from "@/components/cabecalho";
import { nav3Ativa } from "@/lib/nav3";

/** Escolhe a barra: v3 (#475, atrás do cookie `radioon_nav3`) ou a atual. */
export async function Navegacao() {
  if (!(await nav3Ativa())) return <NavInferior />;
  return <NavV3 conta={await resolverConta()} />;
}
