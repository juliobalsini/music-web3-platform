"use client";

import { BookmarkSimpleIcon as Bookmark, BookmarkSimpleIcon as BookmarkCheck, DotsThreeIcon as MoreHorizontal, PencilSimpleIcon as Pencil, PlayIcon as Play, EyeIcon as Eye, EyeSlashIcon as EyeOff, ShareNetworkIcon as Share2, ShuffleIcon as Shuffle, TrashIcon as Trash2 } from "@phosphor-icons/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { alternarSalvar, apagarPlaylist, arquivarPlaylist } from "@/app/playlist/actions";
import { PainelInferior } from "@/components/ds/interativos";
import { usePlayer } from "@/components/player-provider";
import { PainelCompartilharAlvo, SobreTudo } from "@/components/story-paineis";
import { cartaoDaPlaylist } from "@/lib/compartilhar/cartao";
import type { FaixaListada } from "@/lib/radio/rules";

const btn = "flex min-h-11 items-center justify-center gap-2 rounded-full px-4 text-sm font-semibold";

/** Tocar tudo, Aleatório, Salvar, Compartilhar e menu ⋯ do dono (Editar, Arquivar/Republicar, Apagar). */
export function AcoesPlaylist({
  id, titulo, autor, faixas, capa = null, saves, salva, logado, dono, abrirCompartilhar, arquivada = false,
}: {
  id: string; titulo: string; autor: string | null; faixas: FaixaListada[]; capa?: string | null; saves: number; salva: boolean; logado: boolean; dono: boolean; abrirCompartilhar: boolean; arquivada?: boolean;
}) {
  const router = useRouter();
  const [confirmarApagar, setConfirmarApagar] = useState(false);
  const { tocar } = usePlayer();
  const [salvaAgora, setSalva] = useState(salva);
  const [total, setTotal] = useState(saves);
  const [compartilhar, setCompartilhar] = useState(abrirCompartilhar);
  const [menu, setMenu] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const [pendente, iniciar] = useTransition();

  function aleatorio() {
    const f = [...faixas];
    for (let i = f.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [f[i], f[j]] = [f[j], f[i]];
    }
    if (f[0]) tocar(f[0], f);
  }
  function salvar() {
    if (!logado) return setAviso("Entre na sua conta para salvar playlists.");
    iniciar(async () => {
      const r = await alternarSalvar(id);
      if (!r.ok) return setAviso(r.erro);
      setSalva(!!r.salva);
      setTotal((n) => Math.max(0, n + (r.salva ? 1 : -1)));
    });
  }

  /** #271: arquivar tira do público (reversível); republicar devolve. */
  function alternarArquivo() {
    setMenu(false);
    setConfirmarApagar(false);
    iniciar(async () => {
      const r = await arquivarPlaylist(id, !arquivada);
      if (!r.ok) return setAviso(r.erro);
      setAviso(arquivada ? "Playlist republicada." : "Playlist arquivada. Só você a vê.");
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" disabled={faixas.length === 0} onClick={() => tocar(faixas[0], faixas)} className={`${btn} bg-gradient-to-br from-brand to-brand-2 text-sobre-destaque disabled:opacity-50`}>
          <Play className="size-4" aria-hidden="true" /> Tocar tudo
        </button>
        <button type="button" disabled={faixas.length === 0} onClick={aleatorio} className={`${btn} bg-tinta/10 hover:bg-tinta/15 disabled:opacity-50`}>
          <Shuffle className="size-4" aria-hidden="true" /> Aleatório
        </button>
        {!dono && (
          <button type="button" onClick={salvar} disabled={pendente} aria-pressed={salvaAgora} className={`${btn} bg-tinta/10 hover:bg-tinta/15`}>
            {salvaAgora ? <BookmarkCheck weight="fill" className="size-4 text-brand" aria-hidden="true" /> : <Bookmark className="size-4" aria-hidden="true" />}
            {salvaAgora ? "Salva" : "Salvar"}
          </button>
        )}
        <button type="button" onClick={() => setCompartilhar(true)} aria-label="Compartilhar" className={`${btn} bg-tinta/10 hover:bg-tinta/15`}>
          <Share2 className="size-4" aria-hidden="true" />
        </button>
        {dono && (
          <div className="relative">
            <button type="button" onClick={() => setMenu((m) => !m)} aria-label="Mais opções" aria-expanded={menu} className={`${btn} bg-tinta/10 hover:bg-tinta/15`}>
              <MoreHorizontal className="size-4" aria-hidden="true" />
            </button>
            {menu && (
              <div role="menu" className="absolute right-0 z-20 mt-1 flex w-44 flex-col rounded-xl bg-fundo-2 p-1 shadow-lg ring-1 ring-tinta/10">
                <Link role="menuitem" href={`/playlist/${id}?editar=1`} className="flex min-h-11 items-center gap-2 rounded-lg px-3 hover:bg-tinta/10"><Pencil className="size-4" aria-hidden="true" /> Editar</Link>
                <button type="button" role="menuitem" onClick={alternarArquivo} disabled={pendente} className="flex min-h-11 w-full items-center gap-2 rounded-lg px-3 text-left hover:bg-tinta/10">
                  {arquivada ? <Eye className="size-4" aria-hidden="true" /> : <EyeOff className="size-4" aria-hidden="true" />}
                  {arquivada ? "Republicar" : "Tirar do perfil"}
                </button>
                <button type="button" role="menuitem" onClick={() => (setMenu(false), setConfirmarApagar(true))} className="flex min-h-11 w-full items-center gap-2 rounded-lg px-3 text-left hover:bg-tinta/10">
                  <Trash2 className="size-4" aria-hidden="true" /> Apagar
                </button>
              </div>
            )}
          </div>
        )}
      </div>
      <p className="text-sm text-tinta/70">
        {total} {total === 1 ? "salvamento" : "salvamentos"}
      </p>
      {aviso && <p role="status" className="text-sm text-brand-2">{aviso}</p>}
      {dono && (
        <PainelInferior aberto={confirmarApagar} aoFechar={() => setConfirmarApagar(false)} titulo="Apagar playlist?">
          <p className="text-pretty">
            Isso não pode ser desfeito.{arquivada ? "" : " Prefere tirar do perfil? Ela some do público e só você continua vendo."}
          </p>
          <div className="flex flex-wrap gap-2">
            {!arquivada && (
              <button type="button" onClick={alternarArquivo} disabled={pendente} className={`${btn} flex-1 bg-tinta/10 hover:bg-tinta/15`}>
                <EyeOff className="size-4" aria-hidden="true" /> Tirar do perfil
              </button>
            )}
            <form action={apagarPlaylist.bind(null, id)} className="flex flex-1">
              <button type="submit" className={`${btn} w-full bg-[var(--ds-erro)] text-[var(--ds-bg)]`}>
                <Trash2 className="size-4" aria-hidden="true" /> Apagar
              </button>
            </form>
          </div>
        </PainelInferior>
      )}
      {compartilhar && (
        <SobreTudo>
          <PainelCompartilharAlvo
            caminho={`/playlist/${id}`}
            texto={`${titulo}${autor ? ` · ${autor}` : ""} na radioOn`}
            cartao={cartaoDaPlaylist({ titulo, curador: autor, faixas, capa })}
            arquivo={`playlist-radioon-${id}.jpg`}
            onFechar={() => setCompartilhar(false)}
          />
        </SobreTudo>
      )}
    </div>
  );
}
