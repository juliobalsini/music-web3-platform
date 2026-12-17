// Edição no próprio perfil (#405, fatia 3): cada campo salva sozinho ao sair dele. Regras puras; o servidor valida
// de novo tudo o que chega do navegador (app/perfil/actions.ts) e grava só na conta da sessão.

import { parseNome } from "../preferencias/rules.ts";
import { parseBio } from "../stories/bio.ts";
import { listaTexto, MAX_MOOD, MAX_MOODS } from "./identidade.ts";
import { parseLinks } from "./links.ts";
import { MAX_LOCAL, MAX_SOBRE, parseTexto } from "./sobre.ts";

export type CampoPerfil = "nome" | "local" | "frase" | "sobre" | "moods" | "links";

/** Colunas de `profiles` gravadas por campo (valor já validado). */
export type Gravacao = Record<string, string | string[] | null>;

export type ResultadoCampo = { ok: true; gravar: Gravacao } | { ok: false; erro: string };

/** "Recife, Brasil" → cidade e país (a última vírgula separa o país); sem vírgula, só a cidade. */
export function parseLocal(v: unknown): { cidade: string | null; pais: string | null } | undefined {
  const t = parseTexto(v, MAX_LOCAL * 2 + 2);
  if (t === undefined) return undefined;
  if (t === null) return { cidade: null, pais: null };
  const i = t.lastIndexOf(",");
  const cidade = (i < 0 ? t : t.slice(0, i)).trim() || null;
  const pais = i < 0 ? null : t.slice(i + 1).trim() || null;
  if ((cidade?.length ?? 0) > MAX_LOCAL || (pais?.length ?? 0) > MAX_LOCAL) return undefined;
  return { cidade, pais };
}

export const textoLocal = (cidade: string | null, pais: string | null) => [cidade, pais].filter(Boolean).join(", ");

export function validarCampo(campo: unknown, valor: unknown): ResultadoCampo {
  switch (campo) {
    case "nome": {
      const nome = parseNome(valor);
      return nome ? { ok: true, gravar: { display_name: nome } } : { ok: false, erro: "Use de 1 a 80 caracteres no nome." };
    }
    case "local": {
      const l = parseLocal(valor);
      return l ? { ok: true, gravar: { cidade: l.cidade, pais: l.pais } } : { ok: false, erro: `Cidade e país: até ${MAX_LOCAL} caracteres cada.` };
    }
    case "frase": {
      const bio = parseBio(valor);
      return bio === undefined ? { ok: false, erro: "Use até 140 caracteres na frase." } : { ok: true, gravar: { bio } };
    }
    case "sobre": {
      const sobre = parseTexto(valor, MAX_SOBRE);
      return sobre === undefined ? { ok: false, erro: `Use até ${MAX_SOBRE} caracteres no Sobre.` } : { ok: true, gravar: { sobre } };
    }
    case "moods": {
      const m = Array.isArray(valor) ? listaTexto(valor, MAX_MOOD) : undefined;
      if (!m || m.length > MAX_MOODS) return { ok: false, erro: `Escolha até ${MAX_MOODS} moods.` };
      return { ok: true, gravar: { moods: m.map((x) => x.toLocaleLowerCase("pt-BR")) } };
    }
    case "links": {
      const urls = parseLinks(valor);
      return urls ? { ok: true, gravar: { links: urls } } : { ok: false, erro: "Link inválido." };
    }
    default:
      return { ok: false, erro: "Campo inválido." };
  }
}

export type Falta = "foto" | "frase" | "local" | "links" | "sobre";

/** O que falta no perfil, para os ícones discretos do modo Editar (sem texto longo). */
export function faltasDoPerfil(p: { foto: boolean; frase: string; local: string; links: number; sobre: string }): Falta[] {
  const r: Falta[] = [];
  if (!p.foto) r.push("foto");
  if (!p.frase.trim()) r.push("frase");
  if (!p.local.trim()) r.push("local");
  if (p.links === 0) r.push("links");
  if (!p.sobre.trim()) r.push("sobre");
  return r;
}
