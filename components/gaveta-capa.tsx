"use client";

import { CameraIcon as Camera, ImageIcon as Galeria, TrashIcon as Lixo } from "@phosphor-icons/react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

import { definirCapaPerfil } from "@/app/perfil/actions";
import { PainelInferior } from "@/components/ds/interativos";
import { abrirFoto, enviarImagem, RecorteFoto, type Foto } from "@/components/recorte-foto";
import { Mensagem } from "@/components/ui";

/** Capa horizontal 16:9, otimizada no aparelho (1280 px de largura, JPEG ≤ 2 MB). */
const PROPORCAO_CAPA = 16 / 9;
const LARGURA_CAPA = 1280;

const item = "flex min-h-14 items-center gap-3 rounded-xl bg-[var(--ds-surface)] px-4 text-left font-semibold transition-colors hover:bg-[var(--ds-surface-2)] disabled:opacity-60";

/** Gaveta da capa do perfil (#460): câmera, galeria (recorte 16:9 no aparelho) e remover (volta à foto ampliada). */
export function GavetaCapa({ userId, temCapa, aberto, aoFechar }: { userId: string; temCapa: boolean; aberto: boolean; aoFechar: () => void }) {
  const router = useRouter();
  const [edicao, setEdicao] = useState<Foto | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  /** Remover pede um 2º toque (ação destrutiva sem desfazer). */
  const [confirmar, setConfirmar] = useState(false);
  const camera = useRef<HTMLInputElement>(null);
  const galeria = useRef<HTMLInputElement>(null);

  const trocarEdicao = (nova: Foto | null) =>
    setEdicao((velha) => {
      if (velha && velha !== nova) velha.bmp.close();
      return nova;
    });
  const fechar = () => {
    if (enviando) return;
    aoFechar();
    trocarEdicao(null);
    setErro(null);
    setConfirmar(false);
  };
  const escolher = async (f: File | undefined) => {
    setErro(null);
    if (!f) return;
    const r = await abrirFoto(f);
    if (typeof r === "string") return setErro(r);
    trocarEdicao(r);
  };
  const gravar = async (key: string | null) => {
    const r = await definirCapaPerfil(key);
    if (!r.ok) return setErro(r.erro);
    aoFechar();
    trocarEdicao(null);
    router.refresh();
  };
  const usar = async (jpeg: Blob | null) => {
    if (!jpeg) return setErro("Não deu para preparar a imagem. Tente outra.");
    setEnviando(true);
    setErro(null);
    try {
      const r = await enviarImagem(`/api/perfil/${userId}/foto`, jpeg);
      if ("erro" in r) return setErro(r.erro);
      await gravar(r.key);
    } finally {
      setEnviando(false);
    }
  };
  const remover = async () => {
    if (!confirmar) return setConfirmar(true);
    setEnviando(true);
    setErro(null);
    try {
      await gravar(null);
    } finally {
      setEnviando(false);
      setConfirmar(false);
    }
  };

  const entrada = (ref: React.RefObject<HTMLInputElement | null>, testid: string, captura?: boolean) => (
    <input
      ref={ref}
      type="file"
      accept="image/*"
      {...(captura ? { capture: "environment" as const } : {})}
      data-testid={testid}
      className="sr-only"
      tabIndex={-1}
      aria-hidden="true"
      onChange={(e) => {
        escolher(e.target.files?.[0]);
        e.target.value = "";
      }}
    />
  );

  return (
    <PainelInferior aberto={aberto} aoFechar={fechar} titulo="Capa do perfil">
      {entrada(camera, "capa-camera", true)}
      {entrada(galeria, "capa-galeria")}
      {edicao ? (
        <RecorteFoto foto={edicao} rotulo="Enquadramento da capa" usar="Usar esta capa" enviando={enviando} erro={erro} aoUsar={usar} aoTrocar={() => galeria.current?.click()} ladoMax={LARGURA_CAPA} proporcao={PROPORCAO_CAPA} />
      ) : (
        <div className="flex flex-col gap-2">
          <button type="button" onClick={() => camera.current?.click()} className={item} data-testid="capa-tirar">
            <Camera className="size-5 shrink-0 text-brand" aria-hidden="true" /> Câmera
          </button>
          <button type="button" onClick={() => galeria.current?.click()} className={item} data-testid="capa-escolher">
            <Galeria className="size-5 shrink-0 text-brand" aria-hidden="true" /> Galeria
          </button>
          {temCapa && (
            <button type="button" onClick={remover} disabled={enviando} className={item} data-testid="capa-remover">
              <Lixo className="size-5 shrink-0 text-brand" aria-hidden="true" /> {enviando ? "Removendo…" : confirmar ? "Tocar de novo para remover" : "Remover a capa"}
            </button>
          )}
          {erro && <Mensagem tipo="erro">{erro}</Mensagem>}
        </div>
      )}
    </PainelInferior>
  );
}
