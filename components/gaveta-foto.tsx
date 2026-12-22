"use client";

import { CameraIcon as Camera, GoogleLogoIcon as Google, ImageIcon as Galeria } from "@phosphor-icons/react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

import { definirFoto } from "@/app/ajustes/actions";
import { PainelInferior } from "@/components/ds/interativos";
import { abrirFoto, enviarImagem, RecorteFoto, type Foto } from "@/components/recorte-foto";
import { Mensagem } from "@/components/ui";

/** Lado da foto de perfil salva (px), igual ao de Configurações. */
const LADO_FOTO = 640;

const item = "flex min-h-14 items-center gap-3 rounded-xl bg-[var(--ds-surface)] px-4 text-left font-semibold transition-colors hover:bg-[var(--ds-surface-2)] disabled:opacity-60";

/**
 * Gaveta da foto no modo "Editar perfil" (#459): câmera, galeria e "usar a foto do Google". Escolhida a imagem, o recorte
 * quadrado (máscara redonda) e o envio seguem o mesmo caminho de Configurações.
 */
export function GavetaFoto({ userId, propria, aberto, aoFechar }: { userId: string; propria: boolean; aberto: boolean; aoFechar: () => void }) {
  const router = useRouter();
  const [edicao, setEdicao] = useState<Foto | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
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
  };
  const escolher = async (f: File | undefined) => {
    setErro(null);
    if (!f) return;
    const r = await abrirFoto(f);
    if (typeof r === "string") return setErro(r);
    trocarEdicao(r);
  };
  const gravar = async (key: string | null) => {
    const r = await definirFoto(key);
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
  const doGoogle = async () => {
    setEnviando(true);
    setErro(null);
    try {
      await gravar(null);
    } finally {
      setEnviando(false);
    }
  };

  const entrada = (ref: React.RefObject<HTMLInputElement | null>, testid: string, captura?: boolean) => (
    <input
      ref={ref}
      type="file"
      accept="image/*"
      {...(captura ? { capture: "user" as const } : {})}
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
    <PainelInferior aberto={aberto} aoFechar={fechar} titulo="Foto do perfil">
      {entrada(camera, "foto-camera", true)}
      {entrada(galeria, "foto-galeria")}
      {edicao ? (
        <RecorteFoto foto={edicao} rotulo="Enquadramento da foto" usar="Usar esta foto" enviando={enviando} erro={erro} aoUsar={usar} aoTrocar={() => galeria.current?.click()} redondo ladoMax={LADO_FOTO} />
      ) : (
        <div className="flex flex-col gap-2">
          <button type="button" onClick={() => camera.current?.click()} className={item} data-testid="foto-tirar">
            <Camera className="size-5 shrink-0 text-brand" aria-hidden="true" /> Câmera
          </button>
          <button type="button" onClick={() => galeria.current?.click()} className={item} data-testid="foto-escolher">
            <Galeria className="size-5 shrink-0 text-brand" aria-hidden="true" /> Galeria
          </button>
          {propria && (
            <button type="button" onClick={doGoogle} disabled={enviando} className={item} data-testid="foto-google">
              <Google className="size-5 shrink-0 text-brand" aria-hidden="true" /> Usar a foto do Google
            </button>
          )}
          {erro && <Mensagem tipo="erro">{erro}</Mensagem>}
        </div>
      )}
    </PainelInferior>
  );
}
