"use client";

import { CheckIcon as Check, CompassIcon as Compass, RepeatIcon as Repeat, SparkleIcon as Sparkles } from "@phosphor-icons/react";
import { useActionState, useState } from "react";

import { salvarPerfilArtista, salvarPreferencias } from "@/app/ajustes/actions";
import { Enviar, grupo, Retorno, Secao } from "@/components/configuracoes";
import { Ajuda, Interruptor, Segmentado } from "@/components/ds/interativos";
import { EscolherClimas, EscolherGostos } from "@/components/escolher-gostos";
import { campo, Mensagem } from "@/components/ui";
import { gravarPreferencias, usePreferencias } from "@/lib/preferencias/cliente";
import { DESCOBERTAS, MAX_CLIMAS, MAX_GOSTOS, type Descoberta, type Preferencias } from "@/lib/preferencias/rules";
import { listaTexto, MAX_MOOD, MAX_MOODS, MAX_REFERENCIA, MAX_SOA_COMO, MOODS, type Identidade } from "@/lib/perfil/identidade";
import { MAX_LOCAL, MAX_SOBRE, REDES, type Sobre } from "@/lib/perfil/sobre";
import { MAX_BIO } from "@/lib/stories/bio";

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

/** Aba Artista: frase da bio, foto pública e o interruptor do story de bio (antes em Configurações). */
export function PerfilDeArtista({
  bio: inicial,
  foto,
  fotoPropria,
  fotoNoPerfil,
  comConta,
  sobre,
  identidade,
  faixas,
}: {
  bio: string | null;
  foto: string | null;
  fotoPropria: boolean;
  fotoNoPerfil: boolean;
  comConta: boolean;
  sobre: Sobre;
  identidade: Identidade;
  /** Faixas publicadas do artista (para "Ouça primeiro"). */
  faixas: { id: string; title: string }[];
}) {
  const [estado, acao] = useActionState(salvarPerfilArtista, null);
  const [bio, setBio] = useState(inicial ?? "");
  const { prefs, erro, mudar } = useGravacao(comConta);
  return (
    <div id="perfil-artista" className="scroll-mt-20">
      <Secao titulo="Perfil de artista">
        <form action={acao} className={`${grupo} divide-y-0 gap-4 p-4`}>
          <div className="flex flex-col gap-2">
            <label htmlFor="perfil-bio" className="text-sm font-semibold">Frase da bio</label>
            <textarea
              id="perfil-bio"
              name="bio"
              value={bio}
              onChange={(e) => setBio(e.target.value.slice(0, MAX_BIO))}
              maxLength={MAX_BIO}
              rows={2}
              autoComplete="off"
              placeholder="O som que você faz, em uma frase…"
              className={`${campo} min-h-20 resize-none py-3`}
            />
            <p aria-live="polite" className="self-end text-xs tabular-nums text-[var(--ds-texto-2)]">{bio.length}/{MAX_BIO}</p>
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="perfil-sobre" className="text-sm font-semibold">Sobre você</label>
            <textarea id="perfil-sobre" name="sobre" defaultValue={sobre.sobre ?? ""} maxLength={MAX_SOBRE} rows={5} autoComplete="off" placeholder="Sua história, influências, o que você toca…" className={`${campo} min-h-32 py-3`} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-2">
              <label htmlFor="perfil-cidade" className="text-sm font-semibold">Cidade</label>
              <input id="perfil-cidade" name="cidade" defaultValue={sobre.cidade ?? ""} maxLength={MAX_LOCAL} autoComplete="address-level2" className={campo} />
            </div>
            <div className="flex flex-col gap-2">
              <label htmlFor="perfil-pais" className="text-sm font-semibold">País</label>
              <input id="perfil-pais" name="pais" defaultValue={sobre.pais ?? ""} maxLength={MAX_LOCAL} autoComplete="country-name" className={campo} />
            </div>
          </div>
          <CamposIdentidade identidade={identidade} faixas={faixas} />
          {REDES.map((r) => (
            <div key={r.chave} className="flex flex-col gap-2">
              <label htmlFor={`perfil-link-${r.chave}`} className="text-sm font-semibold">{r.rotulo}</label>
              <input id={`perfil-link-${r.chave}`} name={`link_${r.chave}`} type="text" inputMode="url" defaultValue={sobre.links[r.chave] ?? ""} maxLength={200} autoComplete="off" spellCheck={false} placeholder={r.hosts[0] ? `https://${r.hosts[0]}/…` : "https://…"} className={campo} />
            </div>
          ))}
          {foto ? (
            <label className="flex min-h-11 items-center gap-3">
              <input type="checkbox" name="foto" value="1" defaultChecked={fotoNoPerfil} className="size-5 accent-[var(--ds-destaque)]" />
              <span className="text-pretty">{fotoPropria ? "Mostrar minha foto no perfil" : "Usar a foto da minha conta Google no perfil"}</span>
            </label>
          ) : (
            <p className="text-sm text-pretty text-[var(--ds-texto-2)]">Escolha uma foto em Configurações › Conta para mostrar no perfil.</p>
          )}
          <Retorno estado={estado} />
          <Enviar>Salvar perfil</Enviar>
        </form>
        <div className={grupo}>
          <Interruptor titulo="Story de bio" apoio="Seu card em Artistas para conhecer." ligado={prefs.storyBio} aoMudar={(v) => mudar("storyBio", v)} testId="pref-story-bio" />
        </div>
        {erro && <Mensagem tipo="erro">{erro}</Mensagem>}
        <Ajuda titulo="Como funciona o story de bio">
          Com foto, nome e ao menos uma faixa publicada, seu story de bio aparece em Artistas para conhecer e no Explorar: foto,
          gênero principal, esta frase e 15 s da sua faixa mais ouvida, com Ouvir e Seguir. Ele se atualiza sozinho e não expira.
          Para tirar do ar, desligue Story de bio aqui.
        </Ajuda>
      </Secao>
    </div>
  );
}

/** Identidade (#323): moods (lista curada + livres, até 5 no total), "Soa como" e a faixa de "Ouça primeiro". */
function CamposIdentidade({ identidade, faixas }: { identidade: Identidade; faixas: { id: string; title: string }[] }) {
  const curados = MOODS as readonly string[];
  const [marcados, setMarcados] = useState(identidade.moods.filter((m) => curados.includes(m)));
  const [livres, setLivres] = useState(identidade.moods.filter((m) => !curados.includes(m)).join(", "));
  const total = marcados.length + (listaTexto([livres], Number.MAX_SAFE_INTEGER) ?? []).filter((m) => !marcados.includes(m.toLocaleLowerCase("pt-BR"))).length;
  const cheio = total >= MAX_MOODS;
  return (
    <>
      <fieldset className="flex flex-col gap-3" aria-describedby="perfil-moods-conta">
        <legend className="float-left mb-1 text-sm font-semibold">Moods do seu som</legend>
        <p id="perfil-moods-conta" aria-live="polite" className={`clear-left text-sm tabular-nums ${total > MAX_MOODS ? "text-[var(--ds-erro)]" : "text-[var(--ds-texto-2)]"}`}>
          {total} de {MAX_MOODS}
        </p>
        <div className="flex flex-wrap gap-2">
          {MOODS.map((m) => {
            const marcado = marcados.includes(m);
            return (
              <label key={m} className="cursor-pointer has-[:disabled]:cursor-not-allowed">
                <input
                  type="checkbox"
                  name="moods"
                  value={m}
                  checked={marcado}
                  disabled={!marcado && cheio}
                  onChange={() => setMarcados(marcado ? marcados.filter((x) => x !== m) : [...marcados, m])}
                  data-testid={`perfil-mood-${m}`}
                  className="peer sr-only"
                />
                <span className="flex min-h-11 items-center gap-1.5 rounded-full border border-[var(--ds-borda)] px-4 text-sm font-semibold text-[var(--ds-texto-2)] transition-colors duration-[var(--ds-mov-rapido)] peer-checked:border-transparent peer-checked:bg-[var(--ds-destaque)] peer-checked:text-sobre-destaque peer-disabled:opacity-50 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--ds-texto)]">
                  {marcado && <Check weight="bold" className="size-4" aria-hidden="true" />}
                  {m}
                </span>
              </label>
            );
          })}
        </div>
        <label htmlFor="perfil-moods-livres" className="text-sm font-semibold">Outros moods</label>
        <input
          id="perfil-moods-livres"
          name="moods_livres"
          value={livres}
          onChange={(e) => setLivres(e.target.value)}
          maxLength={MAX_MOODS * (MAX_MOOD + 2)}
          autoComplete="off"
          placeholder="Separe por vírgula…"
          className={campo}
        />
      </fieldset>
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
    </>
  );
}
