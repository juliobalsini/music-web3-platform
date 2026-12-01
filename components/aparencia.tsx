"use client";

import { useEffect } from "react";

import { usePreferencias } from "@/lib/preferencias/cliente";
import { atributosAparencia, COR_BARRA, TEMAS } from "@/lib/preferencias/rules";

/**
 * Aplica a aparência antes da 1ª pintura (sem piscar o marinho): lê o aparelho e marca <html>.
 * Mesma lógica de `atributosAparencia`; texto fixo, sem dados de fora. Tema antigo ou desconhecido = Original.
 */
export const SCRIPT_APARENCIA = `(function(){try{var p=JSON.parse(localStorage.getItem("radioon:prefs")||"{}"),d=document.documentElement,c=${JSON.stringify(
  Object.fromEntries(TEMAS.filter((t) => t !== "original").map((t) => [t, COR_BARRA[t]])),
)};if(Object.prototype.hasOwnProperty.call(c,p.tema)){d.setAttribute("data-tema",p.tema);document.querySelectorAll('meta[name="theme-color"]').forEach(function(m){m.setAttribute("content",c[p.tema])})}if(p.textoMaior===true)d.setAttribute("data-texto","maior");if(p.reduzirAnimacoes===true)d.setAttribute("data-movimento","reduzido")}catch(e){}})()`;

/** Mantém <html> e a barra do navegador em dia quando a pessoa muda a aparência (nesta aba, em outra ou ao entrar). */
export function Aparencia() {
  const { tema, textoMaior, reduzirAnimacoes } = usePreferencias();
  useEffect(() => {
    const raiz = document.documentElement;
    const attrs = atributosAparencia({ tema, textoMaior, reduzirAnimacoes });
    for (const [nome, valor] of Object.entries(attrs)) {
      if (valor === null) raiz.removeAttribute(nome);
      else raiz.setAttribute(nome, valor);
    }
    document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute("content", COR_BARRA[tema]));
  }, [tema, textoMaior, reduzirAnimacoes]);
  return null;
}
