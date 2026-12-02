"use client";

import { useEffect } from "react";

/** Marca <html data-rolou> quando a página saiu do topo; o CSS aplica fundo e desfoque ao topo (sem salto de layout). */
export function MarcaRolagem() {
  useEffect(() => {
    const raiz = document.documentElement;
    const atualizar = () => raiz.toggleAttribute("data-rolou", window.scrollY > 4);
    atualizar();
    window.addEventListener("scroll", atualizar, { passive: true });
    return () => {
      window.removeEventListener("scroll", atualizar);
      raiz.removeAttribute("data-rolou");
    };
  }, []);
  return null;
}
