"use client";

import { CompassIcon as Compass, RepeatIcon as Repeat, SparkleIcon as Sparkles } from "@phosphor-icons/react";
import { useActionState, useState } from "react";

import { salvarPerfilArtista, salvarPreferencias } from "@/app/ajustes/actions";
import { Enviar, grupo, Retorno, Secao } from "@/components/configuracoes";
import { Ajuda, Interruptor, Segmentado } from "@/components/ds/interativos";
import { EscolherClimas, EscolherGostos } from "@/components/escolher-gostos";
import { campo, Mensagem } from "@/components/ui";
import { gravarPreferencias, usePreferencias } from "@/lib/preferencias/cliente";
import { DESCOBERTAS, MAX_CLIMAS, MAX_GOSTOS, type Descoberta, type Preferencias } from "@/lib/preferencias/rules";
import { MAX_REFERENCIA, MAX_SOA_COMO, type Identidade } from "@/lib/perfil/identidade";

/** Grava a preferência no aparelho e, com conta, na conta (erro vira aviso curto; vale no aparelho). */
function useGravacao(comConta: boolean) {
  const prefs = usePreferencias();
  const [erro, setErro] = useState<string | null>(null);
  function mudar<K extends keyof Preferencias>(k: K, v: Preferencias[K]) {
    gravarPreferencias({ [k]: v });
    if (!comConta) return;
    setErro(null);
    void salvarPreferencias({ [k]: v })
      .then((r) => !r.ok && setErro(r.erro))
      .catch(() => setErro("Sem conexão. Vale neste aparelho."));
  }
  return { prefs, erro, mudar };
}

const OPCAO_DESCOBERTA: Record<Descoberta, { nome: string; Icone: typeof Compass }> = {
  familiar: { nome: "Familiar", Icone: Repeat },
  equilibrio: { nome: "Misto", Icone: Compass },
  novo: { nome: "Novo", Icone: Sparkles },
};

/** Fim da aba Ouvinte: gêneros, climas, modo descoberta e o rótulo do perfil sonoro (calculado das escutas). */
export function PerfilDeOuvinte({ sonoro, comConta }: { sonoro: string | null; comConta: boolean }) {
  const { prefs, erro, mudar } = useGravacao(comConta);
  return (
    <section aria-labelledby="perfil-ouvinte" className="flex flex-col gap-2">
      <div className="flex flex-col gap-1 px-1">
        <h2 id="perfil-ouvinte" className="text-lg font-bold">Seu perfil de ouvinte</h2>
        <p className="text-sm text-[var(--ds-texto-2)]" data-testid="rotulo-sonoro">
          {sonoro ? (
            <>Perfil sonoro: <span className="font-semibold text-[var(--ds-destaque)]">{sonoro}</span></>
          ) : (
            "Ouça algumas faixas para ganhar seu perfil sonoro."
          )}
        </p>
      </div>
      <div className={grupo}>
        <EscolherGostos valor={prefs.gostos} aoMudar={(g) => mudar("gostos", g)} />
        <EscolherClimas valor={prefs.climas} aoMudar={(c) => mudar("climas", c)} />
        <Segmentado titulo="Modo descoberta" nome="descoberta" valores={DESCOBERTAS} opcoes={OPCAO_DESCOBERTA} valor={prefs.descoberta} aoMudar={(d) => mudar("descoberta", d)} />
      </div>
      {erro && <Mensagem tipo="erro">{erro}</Mensagem>}
      <Ajuda titulo="Para que serve">
        As playlists da Seleção radioOn dos seus gêneros (até {MAX_GOSTOS}) e climas (até {MAX_CLIMAS}) aparecem primeiro na Home.
        O modo descoberta diz se você prefere artistas que já conhece ou novos. O perfil sonoro vem das suas escutas da semana.
      </Ajuda>
    </section>
  );
}

/**
 * Ajustes do artista no modo Editar (#428): só o que não se edita no lugar (frase, cidade, Sobre e moods ficam no
 * próprio perfil): "Soa como", "Ouça primeiro", foto no perfil e o interruptor do story de bio.
 */
export function PerfilDeArtista({
  foto,
  fotoPropria,
  fotoNoPerfil,
  comConta,
  identidade,
  faixas,
}: {
  foto: string | null;
  fotoPropria: boolean;
  fotoNoPerfil: boolean;
  comConta: boolean;
  identidade: Identidade;
  /** Faixas publicadas do artista (para "Ouça primeiro"). */
  faixas: { id: string; title: string }[];
}) {
  const [estado, acao] = useActionState(salvarPerfilArtista, null);
  const { prefs, erro, mudar } = useGravacao(comConta);
  return (
    <div id="perfil-artista" className="scroll-mt-20">
      <Secao titulo="Perfil de artista">
        <form action={acao} className={`${grupo} divide-y-0 gap-4 p-4`}>
          <div className="flex flex-col gap-2">
            <label htmlFor="perfil-soa-como" className="text-sm font-semibold">Soa como</label>
            <input
              id="perfil-soa-como"
              name="soa_como"
              defaultValue={identidade.soaComo.join(", ")}
              maxLength={MAX_SOA_COMO * (MAX_REFERENCIA + 2)}
              autoComplete="off"
              placeholder={`Até ${MAX_SOA_COMO} artistas, separados por vírgula…`}
              aria-describedby="perfil-soa-como-dica"
              className={campo}
            />
            <p id="perfil-soa-como-dica" className="text-xs text-pretty text-[var(--ds-texto-2)]">Se o artista estiver na radioOn, vira link para o perfil dele.</p>
          </div>
          {faixas.length > 0 && (
            <div className="flex flex-col gap-2">
              <label htmlFor="perfil-ouca-primeiro" className="text-sm font-semibold">Ouça primeiro</label>
              <select id="perfil-ouca-primeiro" name="ouca_primeiro" defaultValue={identidade.oucaPrimeiro ?? ""} className={campo}>
                <option value="">A mais tocada</option>
                {faixas.map((f) => (
                  <option key={f.id} value={f.id}>{f.title}</option>
                ))}
              </select>
            </div>
          )}
          {foto ? (
            <label className="flex min-h-11 items-center gap-3">
              <input type="checkbox" name="foto" value="1" defaultChecked={fotoNoPerfil} className="size-5 accent-[var(--ds-destaque)]" />
              <span className="text-pretty">{fotoPropria ? "Mostrar minha foto no perfil" : "Usar a foto da minha conta Google no perfil"}</span>
            </label>
          ) : (
            <p className="text-sm text-pretty text-[var(--ds-texto-2)]">Escolha uma foto em Configurações › Conta para mostrar no perfil.</p>
          )}
          <Retorno estado={estado} />
          <Enviar>Salvar</Enviar>
        </form>
        <div className={grupo}>
          <Interruptor titulo="Story de bio" apoio="Seu card em Artistas para conhecer." ligado={prefs.storyBio} aoMudar={(v) => mudar("storyBio", v)} testId="pref-story-bio" />
        </div>
        {erro && <Mensagem tipo="erro">{erro}</Mensagem>}
      </Secao>
    </div>
  );
}
