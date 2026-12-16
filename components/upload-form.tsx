"use client";
/* eslint-disable @next/next/no-img-element -- capa escolhida é uma URL local (blob:), sem otimizador. */

import { ArrowLeftIcon as ArrowLeft, WaveformIcon as AudioLines, CarIcon as Car, CaretDownIcon as ChevronDown, CloudCheckIcon as CloudCheck, CloudRainIcon as CloudRain, VinylRecordIcon as Disc3, DotsSixVerticalIcon as GripVertical, ImageSquareIcon as ImagePlus, MoonIcon as Moon, PlusIcon as Plus, SunIcon as Sun, TargetIcon as Target, TrashIcon as Trash2, XIcon as X } from "@phosphor-icons/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type DragEvent, type PointerEvent as ReactPointerEvent } from "react";

import { CapaArte } from "@/components/capa";
import { Abas, Ajuda } from "@/components/ds/interativos";
import { alturasDaOnda, BarraEtapas, GrupoChips, OndaArquivo, PreviaCartao, PreviaNaRadio, type OpcaoChip } from "@/components/envio/partes";
import { abrirFoto, RecorteFoto, type Foto } from "@/components/recorte-foto";
import { usePlayer } from "@/components/player-provider";
import { botao, Mensagem } from "@/components/ui";
import { destinoArraste } from "@/lib/playlists/sugestoes";
import { reordenar } from "@/lib/playlists/rules";
import { CLIMAS, GENEROS, type ClimaId } from "@/lib/radio/generos";
import {
  CHAVE_RASCUNHO,
  FICHA_VAZIA,
  faltaNoAudio,
  lerRascunho,
  MAX_FAIXAS_ALBUM,
  picosDaOnda,
  rascunhoVazio,
  tituloDoArquivo,
  type Ficha,
  type RascunhoEnvio,
} from "@/lib/storage/envio-etapas";
import { ACCEPT_AUDIO, tipoDeAudio } from "@/lib/storage/formatos";
import { erroDaRotaDeUpload, erroDoBucket } from "@/lib/storage/messages";

/**
 * Enviar música em 4 etapas (#386): Áudio → Capa → Detalhes → Direitos. Rascunho (textos e escolhas) no localStorage;
 * onda e duração lidas do arquivo no aparelho (Web Audio); capa recortada no navegador. O envio usa as mesmas rotas de
 * antes: URL assinada, PUT direto ao bucket e publicação.
 */

const MAX_AUDIO = 25 * 1024 * 1024;
const GENEROS_VISIVEIS = 10;
const ICONE_CLIMA: Record<ClimaId, OpcaoChip<ClimaId>["Icone"]> = { madrugada: Moon, estrada: Car, foco: Target, chuva: CloudRain, pista: Disc3, domingo: Sun };
const CLIMAS_CHIP = CLIMAS.map((c) => ({ ...c, Icone: ICONE_CLIMA[c.id] }));
const FICHA: readonly { campo: keyof Ficha; rotulo: string; max: number }[] = [
  { campo: "composer", rotulo: "Compositor", max: 120 },
  { campo: "performers", rotulo: "Intérpretes", max: 200 },
  { campo: "album", rotulo: "Álbum", max: 120 },
  { campo: "label", rotulo: "Selo", max: 120 },
];
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

type Lido = { duracao: number | null; alturas: number[] };
type FaixaAlbum = { id: string; arquivo: File; titulo: string } & Lido;

/** Duração lida pelo elemento de áudio (sem decodificar): plano B quando o Web Audio não abre o formato. */
function lerDuracao(arquivo: File): Promise<number | null> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(arquivo);
    const el = new Audio();
    const fim = (v: number | null) => {
      URL.revokeObjectURL(url);
      resolve(v);
    };
    el.preload = "metadata";
    el.onloadedmetadata = () => fim(Number.isFinite(el.duration) && el.duration >= 1 ? Math.round(el.duration) : null);
    el.onerror = () => fim(null);
    el.src = url;
  });
}

/**
 * Onda real e duração, no aparelho: decodifica a 3 kHz (o mínimo do Web Audio) para caber na memória do celular
 * mesmo com 25 MB de MP3. Formato que o navegador não decodifica: onda desenhada do nome e duração pelo <audio>.
 */
async function lerAudio(arquivo: File, barras: number): Promise<Lido> {
  try {
    const Ctx = window.OfflineAudioContext;
    if (!Ctx) throw new Error("sem web audio");
    const ctx = new Ctx(1, 1, 3000);
    const buf = await ctx.decodeAudioData(await arquivo.arrayBuffer());
    return { duracao: buf.duration >= 1 ? Math.round(buf.duration) : null, alturas: picosDaOnda(buf.getChannelData(0), barras) };
  } catch {
    return { duracao: await lerDuracao(arquivo), alturas: alturasDaOnda(arquivo.name, barras) };
  }
}

function chaveDoEnvio(ref: { current: { assinatura: string; chave: string } | null }, assinatura: string): string {
  if (ref.current?.assinatura !== assinatura) ref.current = { assinatura, chave: crypto.randomUUID().replace(/-/g, "") };
  return ref.current.chave;
}

/** PUT com progresso (fetch não expõe o progresso do envio). */
function enviarComProgresso(url: string, tipo: string, corpo: Blob, aoProgredir: (frac: number) => void): Promise<number> {
  return new Promise((resolve, reject) => {
    const x = new XMLHttpRequest();
    x.open("PUT", url);
    x.setRequestHeader("Content-Type", tipo);
    x.upload.onprogress = (e) => e.lengthComputable && aoProgredir(e.loaded / e.total);
    x.onload = () => resolve(x.status);
    x.onerror = () => reject(new Error("rede"));
    x.send(corpo);
  });
}

/** Valida formato e tamanho; devolve a mensagem de erro ou null. */
function erroDoArquivo(f: File): string | null {
  if (!tipoDeAudio(f.name, f.type)) return `Formato não aceito em “${f.name}”. Use MP3, M4A, AAC, OGG, FLAC, WAV ou MP4.`;
  if (f.size > MAX_AUDIO) return `“${f.name}” passa de 25 MB.`;
  return null;
}

export function UploadForm({ artista, ativaArtista = false }: { artista: string; ativaArtista?: boolean }) {
  const router = useRouter();
  const player = usePlayer();
  const [etapa, setEtapa] = useState(0);
  // 1º envio (#398): confirmação simples do nome artístico, gravado no servidor junto com a ativação do perfil.
  const [nomeArtistico, setNomeArtistico] = useState(artista === "Você" ? "" : artista);
  const nomeExibido = ativaArtista ? nomeArtistico.trim() || artista : artista;
  const [r, setR] = useState<RascunhoEnvio>({ modo: "single", titulo: "", tituloAlbum: "", tipoAlbum: "ep", genero: null, clima: null, ficha: FICHA_VAZIA });
  const [restaurado, setRestaurado] = useState(false);
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [lido, setLido] = useState<Lido | null>(null);
  const [faixas, setFaixas] = useState<FaixaAlbum[]>([]);
  // `dados`: data URL para a prévia do cartão (um SVG em <img> não carrega blob:).
  const [capa, setCapa] = useState<{ blob: Blob; url: string; dados: string } | null>(null);
  const [foto, setFoto] = useState<Foto | null>(null);
  const [todosGeneros, setTodosGeneros] = useState(false);
  const [direitos, setDireitos] = useState(false);
  const [msg, setMsg] = useState<{ texto: string; erro: boolean } | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [progresso, setProgresso] = useState<{ rotulo: string; frac: number } | null>(null);
  const [publicado, setPublicado] = useState<string | null>(null);

  // Trava síncrona contra toque repetido e chave de idempotência por envio.
  const emCurso = useRef(false);
  const chaveEnvio = useRef<{ assinatura: string; chave: string } | null>(null);
  const titulo = useRef<HTMLHeadingElement>(null);
  const entradaCapa = useRef<HTMLInputElement>(null);
  const aviso = useRef<HTMLDivElement>(null);
  const album = r.modo === "album";
  const mudar = (p: Partial<RascunhoEnvio>) => setR((v) => ({ ...v, ...p }));
  const falha = (texto: string) => setMsg({ texto, erro: true });

  // Rascunho: restaura uma vez ao abrir; depois guarda a cada mudança (só textos e escolhas).
  useEffect(() => {
    const salvo = lerRascunho(localStorage.getItem(CHAVE_RASCUNHO));
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage só existe no aparelho, depois da hidratação.
    if (salvo) setR(salvo);
    setRestaurado(true);
  }, []);
  useEffect(() => {
    if (!restaurado || publicado) return;
    if (rascunhoVazio(r)) localStorage.removeItem(CHAVE_RASCUNHO);
    else localStorage.setItem(CHAVE_RASCUNHO, JSON.stringify(r));
  }, [r, restaurado, publicado]);

  // Áudio compartilhado de outro app (Web Share Target): o service worker guardou o arquivo.
  useEffect(() => {
    if (!("caches" in window)) return;
    const aviso = new URLSearchParams(window.location.search).get("compartilhado");
    void (async () => {
      if (aviso === "0") return falha("Não recebi o arquivo compartilhado. Escolha o áudio aqui.");
      const cache = await caches.open("radioon-share-v1");
      const resp = await cache.match("/__compartilhado");
      if (!resp) return;
      const nome = decodeURIComponent(resp.headers.get("X-Nome") ?? "faixa");
      const arq = new File([await resp.blob()], nome, { type: resp.headers.get("Content-Type") ?? "" });
      await cache.delete("/__compartilhado");
      await escolherAudio(arq, decodeURIComponent(resp.headers.get("X-Titulo") ?? ""));
      setMsg({ texto: `Recebi “${nome}”. Confira o título e continue.`, erro: false });
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- só ao abrir.
  }, []);

  // Erro fica à vista acima do rodapé fixo (o leitor de tela já anuncia pelo role="alert").
  useEffect(() => {
    if (msg?.erro) aviso.current?.scrollIntoView({ block: "nearest" });
  }, [msg]);

  // Libera a URL local da capa ao trocar ou sair.
  useEffect(() => () => { if (capa) URL.revokeObjectURL(capa.url); }, [capa]);

  async function escolherAudio(f: File, tituloSugerido = "") {
    const erro = erroDoArquivo(f);
    if (erro) return falha(erro);
    setMsg(null);
    setArquivo(f);
    setLido(null);
    setR((v) => ({ ...v, titulo: v.titulo.trim() ? v.titulo : tituloSugerido || tituloDoArquivo(f.name) }));
    setLido(await lerAudio(f, 64));
  }

  async function adicionarFaixas(lista: File[]) {
    setMsg(null);
    const vagas = MAX_FAIXAS_ALBUM - faixas.length;
    const aceitas: File[] = [];
    for (const f of lista) {
      const erro = erroDoArquivo(f);
      if (erro) falha(erro);
      else aceitas.push(f);
    }
    if (aceitas.length > vagas) falha(`Máximo de ${MAX_FAIXAS_ALBUM} faixas por lançamento.`);
    const novas: FaixaAlbum[] = aceitas.slice(0, Math.max(0, vagas)).map((arquivo) => ({
      id: crypto.randomUUID(),
      arquivo,
      titulo: tituloDoArquivo(arquivo.name),
      duracao: null,
      alturas: alturasDaOnda(arquivo.name, 40),
    }));
    setFaixas((v) => [...v, ...novas]);
    // Onda e duração reais, uma faixa por vez (memória do celular).
    for (const n of novas) {
      const l = await lerAudio(n.arquivo, 40);
      setFaixas((v) => v.map((x) => (x.id === n.id ? { ...x, ...l } : x)));
    }
  }

  async function escolherCapa(f: File | undefined) {
    if (!f) return;
    const res = await abrirFoto(f);
    if (typeof res === "string") return falha(res);
    setMsg(null);
    setFoto((velha) => {
      velha?.bmp.close();
      return res;
    });
  }

  async function usarCapa(jpeg: Blob | null) {
    if (!jpeg) return falha("Não deu para preparar a imagem. Tente outra.");
    const dados = await new Promise<string>((ok) => {
      const leitor = new FileReader();
      leitor.onload = () => ok(String(leitor.result));
      leitor.onerror = () => ok("");
      leitor.readAsDataURL(jpeg);
    });
    setCapa({ blob: jpeg, url: URL.createObjectURL(jpeg), dados });
    setFoto((velha) => {
      velha?.bmp.close();
      return null;
    });
  }

  function irPara(n: number) {
    setMsg(null);
    setEtapa(n);
    window.scrollTo({ top: 0 });
    // Leitor de tela: anuncia a etapa nova pelo título.
    requestAnimationFrame(() => titulo.current?.focus());
  }

  function continuar() {
    if (etapa === 0) {
      if (ativaArtista && !nomeArtistico.trim()) return falha("Escreva seu nome artístico.");
      const falta = faltaNoAudio(r.modo, { temArquivo: !!arquivo, titulo: r.titulo, tituloAlbum: r.tituloAlbum, faixas });
      if (falta) return falha(falta);
    }
    if (etapa === 1 && foto) return falha("Toque em “Usar esta capa” ou escolha outra foto.");
    if (etapa < 3) return irPara(etapa + 1);
    void publicar();
  }

  async function publicar() {
    if (emCurso.current || !direitos) return;
    emCurso.current = true;
    setEnviando(true);
    setMsg(null);
    try {
      if (album) await enviarAlbum();
      else await enviarFaixa();
    } catch {
      // Erro de rede no PUT também acontece quando o B2 recusa por cota (sem CORS na resposta).
      falha(navigator.onLine ? "Envio interrompido. Pode ser o limite diário ou a conexão. Tente mais tarde." : "Sem conexão. Confira a internet e tente de novo.");
    } finally {
      emCurso.current = false;
      setEnviando(false);
      setProgresso(null);
    }
  }

  function concluir(texto: string) {
    localStorage.removeItem(CHAVE_RASCUNHO);
    setPublicado(texto);
    // 1º envio: o topo relê os papéis no servidor e mostra "Agora você é Artista" (#398).
    if (ativaArtista) router.refresh();
    requestAnimationFrame(() => titulo.current?.focus());
  }

  const corpoCapa = capa ? { contentType: "image/jpeg", size: capa.blob.size } : null;

  async function enviarCapa(url: string | undefined, tipo: string | undefined): Promise<boolean> {
    if (!capa || !url) return true;
    setProgresso({ rotulo: "Enviando a capa…", frac: 0 });
    return enviarComProgresso(url, tipo ?? "image/jpeg", capa.blob, (frac) => setProgresso({ rotulo: "Enviando a capa…", frac }))
      .then((st) => st >= 200 && st < 300)
      .catch(() => false);
  }

  async function enviarFaixa() {
    if (!arquivo) return falha("Escolha o arquivo de áudio.");
    const tipoAudio = tipoDeAudio(arquivo.name, arquivo.type)!;
    const resp = await fetch("/api/tracks/upload", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: r.titulo,
        contentType: tipoAudio,
        size: arquivo.size,
        rightsConfirmed: direitos,
        durationSec: lido?.duracao ?? (await lerDuracao(arquivo)),
        cover: corpoCapa,
        genre: r.genero ?? "",
        mood: r.clima ?? "",
        ...(ativaArtista ? { artistName: nomeArtistico } : {}),
        uploadKey: chaveDoEnvio(chaveEnvio, `${arquivo.name}|${arquivo.size}|${arquivo.lastModified}|${r.titulo}`),
        credits: r.ficha,
      }),
    });
    const j = await resp.json().catch(() => ({}));
    if (!resp.ok) return falha(erroDaRotaDeUpload(resp.status, j.error));
    if (j.jaPublicada) {
      chaveEnvio.current = null;
      return concluir("Essa faixa já está publicada.");
    }
    setProgresso({ rotulo: "Enviando o áudio…", frac: 0 });
    const st = await enviarComProgresso(j.uploadUrl, j.contentType, arquivo, (frac) => setProgresso({ rotulo: "Enviando o áudio…", frac }));
    if (st < 200 || st >= 300) return falha(erroDoBucket(st));
    // Capa é opcional: se falhar, a faixa sai com a arte gerada do título.
    const coverOk = await enviarCapa(j.coverUploadUrl, j.coverContentType);
    const pub = await fetch(`/api/tracks/${j.trackId}/publish`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ coverOk }),
    });
    if (!pub.ok) return falha("Enviada, mas não publicada. Tente publicar de novo.");
    chaveEnvio.current = null;
    concluir(coverOk ? "Faixa publicada" : "Faixa publicada, sem a capa");
  }

  async function enviarAlbum() {
    const resp = await fetch("/api/albums/upload", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: r.tituloAlbum,
        kind: r.tipoAlbum,
        ...(ativaArtista ? { artistName: nomeArtistico } : {}),
        rightsConfirmed: direitos,
        genre: r.genero ?? "",
        mood: r.clima ?? "",
        cover: corpoCapa,
        faixas: await Promise.all(
          faixas.map(async (f) => ({
            title: f.titulo,
            contentType: tipoDeAudio(f.arquivo.name, f.arquivo.type),
            size: f.arquivo.size,
            durationSec: f.duracao ?? (await lerDuracao(f.arquivo)),
          })),
        ),
      }),
    });
    const j = await resp.json().catch(() => ({}));
    if (!resp.ok) return falha(erroDaRotaDeUpload(resp.status, j.error));
    const coverOk = await enviarCapa(j.coverUploadUrl, j.coverContentType);
    const total = faixas.length;
    for (let i = 0; i < total; i++) {
      const rotulo = `Faixa ${i + 1} de ${total}…`;
      setProgresso({ rotulo, frac: 0 });
      const st = await enviarComProgresso(j.faixas[i].uploadUrl, j.faixas[i].contentType, faixas[i].arquivo, (frac) => setProgresso({ rotulo, frac }));
      if (st < 200 || st >= 300) return falha(`${erroDoBucket(st)} ${i > 0 ? `(${i} de ${total} faixas já publicadas)` : ""}`.trim());
      const pub = await fetch(`/api/tracks/${j.faixas[i].trackId}/publish`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ coverOk }),
      });
      if (!pub.ok) return falha(`Faixa ${i + 1} enviada, mas não publicada. Tente de novo.`);
    }
    concluir(coverOk ? `${r.tipoAlbum === "album" ? "Álbum" : "EP"} publicado` : `${r.tipoAlbum === "album" ? "Álbum" : "EP"} publicado, sem a capa`);
  }

  function recomecar() {
    setPublicado(null);
    setEtapa(0);
    setR({ ...r, titulo: "", tituloAlbum: "", ficha: FICHA_VAZIA });
    setArquivo(null);
    setLido(null);
    setFaixas([]);
    setCapa(null);
    setDireitos(false);
    requestAnimationFrame(() => titulo.current?.focus());
  }

  function fechar() {
    if (window.history.length > 1) router.back();
    else router.push("/");
  }

  const nome = album ? r.tituloAlbum : r.titulo;
  const duracao = album ? (faixas[0]?.duracao ?? null) : (lido?.duracao ?? null);
  const salvo = restaurado && !rascunhoVazio(r);
  const generos = todosGeneros ? GENEROS : GENEROS.slice(0, GENEROS_VISIVEIS);
  const TITULOS = [album ? "Faixas do lançamento" : "Escolha o áudio", "Capa", "Detalhes", "Direitos"];
  // Rodapé acima do mini player quando algo toca (a navegação inferior some nesta tela).
  const baseRodape = player.atual ? "bottom-[calc(var(--nav-h)+5.25rem+env(safe-area-inset-bottom))]" : "bottom-[calc(var(--nav-h)+env(safe-area-inset-bottom))]";

  if (publicado) {
    return (
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-6 px-4 py-10 text-center" data-testid="envio-concluido">
        {capa ? (
          <img src={capa.url} alt="" width={160} height={160} className="size-40 rounded-2xl object-cover shadow-[0_16px_32px_-16px_rgb(0_0_0/0.7)]" />
        ) : (
          <CapaArte title={nome || "Sem título"} className="size-40 !rounded-2xl shadow-[0_16px_32px_-16px_rgb(0_0_0/0.7)]" />
        )}
        <div className="flex flex-col gap-1">
          <h1 ref={titulo} tabIndex={-1} className="text-2xl font-semibold text-balance outline-none">{publicado}</h1>
          <p className="text-[var(--ds-texto-2)]">{nome}</p>
        </div>
        <div className="flex w-full flex-col gap-2">
          <Link href="/minha-radio?aba=artista" className={botao} data-testid="ver-trilha">
            Ver primeiros passos
          </Link>
          <button type="button" onClick={recomecar} className="min-h-12 rounded-lg font-semibold hover:bg-[var(--ds-surface)]">
            Enviar outra
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-4 pb-28 pt-3 md:max-w-3xl md:px-8 md:pt-8" data-testid="envio-etapas" aria-busy={enviando}>
      <div className="flex items-center gap-2">
        <button type="button" onClick={fechar} aria-label="Fechar o envio" className="-ml-2 flex size-11 items-center justify-center rounded-full hover:bg-[var(--ds-surface)]">
          <X className="size-6" aria-hidden="true" />
        </button>
        <p className="min-w-0 flex-1 truncate font-semibold">{album ? "Novo álbum ou EP" : "Nova faixa"}</p>
        <p role="status" className="flex items-center gap-1.5 text-xs text-[var(--ds-texto-2)]" data-testid="rascunho-salvo">
          {salvo && (
            <>
              <CloudCheck className="size-4" aria-hidden="true" /> Rascunho salvo
            </>
          )}
        </p>
      </div>

      <BarraEtapas atual={etapa} />

      <div className="flex flex-col gap-1">
        <h1 ref={titulo} tabIndex={-1} className="text-2xl font-semibold text-balance outline-none">{TITULOS[etapa]}</h1>
      </div>

      {etapa === 0 && ativaArtista && (
        <CampoTitulo rotulo="Nome artístico" nome="nome-artistico" valor={nomeArtistico} aoMudar={setNomeArtistico} dica="Aparece nas suas faixas. Dá para mudar depois." max={80} />
      )}

      {etapa === 0 && (
        <div className="flex flex-col gap-6">
          <Abas
            rotulo="Tipo de envio"
            opcoes={[{ id: "single", rotulo: "Faixa" }, { id: "album", rotulo: "Álbum ou EP" }] as const}
            valor={r.modo}
            aoMudar={(modo) => { setMsg(null); mudar({ modo }); }}
          />
          {album ? (
            <EtapaAlbum
              nome={r.tituloAlbum}
              aoNome={(tituloAlbum) => mudar({ tituloAlbum })}
              tipo={r.tipoAlbum}
              aoTipo={(tipoAlbum) => mudar({ tipoAlbum })}
              faixas={faixas}
              setFaixas={setFaixas}
              aoAdicionar={(l) => void adicionarFaixas(l)}
            />
          ) : !arquivo ? (
            <ZonaArquivo aoEscolher={(l) => l[0] && void escolherAudio(l[0])} />
          ) : (
            <>
              <div className="flex flex-col gap-3 rounded-2xl bg-[var(--ds-surface)] p-4" data-testid="arquivo-escolhido">
                {lido ? <OndaArquivo alturas={lido.alturas} className="h-20" /> : <div className="h-20 animate-pulse rounded-lg bg-[var(--ds-surface-2)]" aria-hidden="true" />}
                <div className="flex items-center gap-3">
                  <AudioLines className="size-5 shrink-0 text-[var(--ds-destaque)]" aria-hidden="true" />
                  <p className="min-w-0 flex-1 truncate text-sm">{arquivo.name}</p>
                  <span className="text-sm font-semibold tabular-nums" data-testid="duracao-arquivo">{lido?.duracao ? mmss(lido.duracao) : "--:--"}</span>
                </div>
                <button type="button" onClick={() => { setArquivo(null); setLido(null); }} className="min-h-11 self-start rounded-lg text-sm font-semibold text-[var(--ds-destaque)] underline-offset-4 hover:underline">
                  Trocar arquivo
                </button>
              </div>
              <CampoTitulo rotulo="Título" valor={r.titulo} aoMudar={(t) => mudar({ titulo: t })} dica="Sugerido pelo nome do arquivo" max={200} />
            </>
          )}
        </div>
      )}

      {etapa === 1 && (
        <div className="flex flex-col gap-8 md:grid md:grid-cols-[minmax(0,16rem)_minmax(0,1fr)] md:items-start md:gap-10">
          <input ref={entradaCapa} type="file" accept="image/jpeg,image/png,image/webp,image/*" className="sr-only" tabIndex={-1} aria-hidden="true" data-testid="entrada-capa" onChange={(e) => { void escolherCapa(e.target.files?.[0]); e.target.value = ""; }} />
          {foto ? (
            <RecorteFoto foto={foto} rotulo="Enquadramento da capa" usar="Usar esta capa" enviando={false} erro={null} aoUsar={(j) => void usarCapa(j)} aoTrocar={() => entradaCapa.current?.click()} />
          ) : (
            <div className="flex flex-col items-center gap-3">
              <div className="relative w-[min(52vw,13rem)] md:w-full">
                {capa ? (
                  <img src={capa.url} alt="Capa escolhida" width={208} height={208} className="aspect-square w-full rounded-2xl object-cover shadow-[0_16px_32px_-16px_rgb(0_0_0/0.7)]" data-testid="capa-escolhida" />
                ) : (
                  <CapaArte title={nome || "Sem título"} className="aspect-square h-auto w-full !rounded-2xl shadow-[0_16px_32px_-16px_rgb(0_0_0/0.7)]" />
                )}
                <button
                  type="button"
                  onClick={() => entradaCapa.current?.click()}
                  className="absolute bottom-3 right-3 flex min-h-11 items-center gap-2 rounded-full bg-black/70 px-4 text-sm font-semibold text-white backdrop-blur-sm hover:bg-black/80"
                  data-testid="escolher-capa"
                >
                  <ImagePlus className="size-4" aria-hidden="true" /> {capa ? "Trocar" : "Escolher capa"}
                </button>
              </div>
              {capa ? (
                <button type="button" onClick={() => setCapa(null)} className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold text-[var(--ds-texto-2)] hover:bg-[var(--ds-surface)]">
                  <Trash2 className="size-4" aria-hidden="true" /> Usar a arte automática
                </button>
              ) : (
                <p className="text-center text-sm text-[var(--ds-texto-2)] text-pretty">Sem capa, usamos esta arte feita do título.</p>
              )}
            </div>
          )}
          <section aria-labelledby="titulo-previa" className="flex flex-col gap-4">
            <h2 id="titulo-previa" className="text-lg font-bold">Prévia</h2>
            <div className="flex flex-col gap-2">
              <p className="text-sm font-semibold text-[var(--ds-texto-2)]">Na Rádio</p>
              <PreviaNaRadio titulo={album ? (faixas[0]?.titulo ?? nome) : nome} artista={nomeExibido} duracao={duracao} capa={capa?.url} />
            </div>
            <div className="flex flex-col gap-2">
              <p className="text-sm font-semibold text-[var(--ds-texto-2)]">Ao compartilhar</p>
              <PreviaCartao titulo={nome} artista={nomeExibido} capa={capa?.dados || null} />
            </div>
          </section>
        </div>
      )}

      {etapa === 2 && (
        <div className="flex flex-col gap-8">
          <div className="flex flex-col gap-3">
            <GrupoChips legenda="Gênero" nome="genero" opcoes={generos} valor={GENEROS.find((g) => g.id === r.genero)?.id ?? null} aoMudar={(genero) => mudar({ genero })} />
            {!todosGeneros && (
              <button type="button" onClick={() => setTodosGeneros(true)} className="flex min-h-11 items-center gap-1 self-start rounded-lg text-sm font-semibold text-[var(--ds-destaque)]">
                Mais {GENEROS.length - GENEROS_VISIVEIS} gêneros <ChevronDown className="size-4" aria-hidden="true" />
              </button>
            )}
          </div>
          <GrupoChips legenda="Clima" nome="clima" opcoes={CLIMAS_CHIP} valor={CLIMAS.find((c) => c.id === r.clima)?.id ?? null} aoMudar={(clima) => mudar({ clima })} />
          {!album && (
            <details className="group rounded-2xl bg-[var(--ds-surface)]">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-4 font-semibold">
                <span>
                  Ficha técnica <span className="font-normal text-[var(--ds-texto-2)]">· opcional</span>
                </span>
                <ChevronDown className="size-5 transition-transform duration-[var(--ds-mov)] group-open:rotate-180" aria-hidden="true" />
              </summary>
              <div className="grid gap-4 px-4 pb-4 md:grid-cols-2">
                {FICHA.map((f) => (
                  <label key={f.campo} className="flex flex-col gap-1 text-sm font-semibold text-[var(--ds-texto-2)]">
                    {f.rotulo}
                    <input
                      name={f.campo}
                      value={r.ficha[f.campo]}
                      maxLength={f.max}
                      autoComplete="off"
                      onChange={(e) => mudar({ ficha: { ...r.ficha, [f.campo]: e.target.value } })}
                      className="min-h-11 rounded-lg bg-tinta/10 px-3 text-base font-normal text-tinta outline-none focus-visible:ring-2 focus-visible:ring-[var(--ds-destaque)]"
                    />
                  </label>
                ))}
              </div>
            </details>
          )}
        </div>
      )}

      {etapa === 3 && (
        <div className="flex flex-col gap-6">
          <PreviaNaRadio titulo={album ? (faixas[0]?.titulo ?? nome) : nome} artista={nomeExibido} duracao={duracao} capa={capa?.url} />
          {album && <p className="text-sm text-[var(--ds-texto-2)]">{nome} · {faixas.length} faixas</p>}
          <p className="text-pretty">Publique só música sua ou com autorização de quem tem os direitos.</p>
          <label className="flex min-h-14 cursor-pointer items-center gap-4 rounded-2xl bg-[var(--ds-surface)] px-4 py-3">
            <input type="checkbox" checked={direitos} onChange={(e) => setDireitos(e.target.checked)} className="size-6 shrink-0 accent-[var(--ds-destaque)]" />
            <span className="font-semibold">Tenho os direitos {album ? "destas faixas" : "desta faixa"}</span>
          </label>
          <Ajuda titulo="O que conta como direitos?">
            Você compôs e gravou, ou tem autorização por escrito de quem compôs, gravou e produziu. Sample sem liberação não
            vale. Se alguém reclamar com razão, a faixa sai do ar.
          </Ajuda>
        </div>
      )}

      <div ref={aviso} className="scroll-mb-28">{msg && <Mensagem tipo={msg.erro ? "erro" : "info"}>{msg.texto}</Mensagem>}</div>

      {/* Rodapé fixo: Voltar e Continuar (Publicar na última etapa). Sem a navegação inferior nesta tela. */}
      <div className={`fixed inset-x-0 ${baseRodape} z-20 border-t border-[var(--ds-borda)] bg-[var(--ds-bg)]/95 backdrop-blur-sm`} data-testid="rodape-envio">
        {progresso && (
          <div role="progressbar" aria-label={progresso.rotulo} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progresso.frac * 100)} className="h-0.5 bg-[var(--ds-borda)]">
            <div className="h-full bg-[var(--ds-destaque)] transition-[width]" style={{ width: `${Math.round(progresso.frac * 100)}%` }} />
          </div>
        )}
        <div className="mx-auto flex w-full max-w-md items-center gap-3 px-4 py-3 md:max-w-3xl md:px-8">
          {etapa > 0 && (
            <button type="button" onClick={() => irPara(etapa - 1)} disabled={enviando} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg px-4 font-semibold hover:bg-[var(--ds-surface)] disabled:opacity-60">
              <ArrowLeft className="size-5" aria-hidden="true" /> Voltar
            </button>
          )}
          <button type="button" disabled={(etapa === 3 && !direitos) || enviando} onClick={continuar} className={`${botao} flex-1`} data-testid="continuar-envio">
            {etapa < 3 ? "Continuar" : enviando ? (progresso ? `${progresso.rotulo} ${Math.round(progresso.frac * 100)}%` : "Publicando…") : "Publicar"}
          </button>
        </div>
      </div>
    </main>
  );
}

/** Área grande de escolher/arrastar o áudio (no celular, só escolher). */
function ZonaArquivo({ aoEscolher, multiplo = false, compacta = false }: { aoEscolher: (l: File[]) => void; multiplo?: boolean; compacta?: boolean }) {
  const [sobre, setSobre] = useState(false);
  const soltar = (e: DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    setSobre(false);
    aoEscolher(Array.from(e.dataTransfer.files));
  };
  return (
    <label
      onDragOver={(e) => { e.preventDefault(); setSobre(true); }}
      onDragLeave={() => setSobre(false)}
      onDrop={soltar}
      className={`group flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 text-center transition-colors duration-[var(--ds-mov-rapido)] hover:border-[var(--ds-destaque)] hover:bg-[var(--ds-surface)] has-[:focus-visible]:border-[var(--ds-destaque)] ${compacta ? "min-h-12 flex-row gap-2 font-semibold text-[var(--ds-texto-2)] hover:text-[var(--ds-texto)]" : "min-h-64 gap-4"} ${sobre ? "border-[var(--ds-destaque)] bg-[var(--ds-surface)]" : "border-[var(--ds-borda)]"}`}
    >
      <input
        type="file"
        accept={ACCEPT_AUDIO}
        multiple={multiplo}
        className="sr-only"
        data-testid="entrada-audio"
        onChange={(e) => { aoEscolher(Array.from(e.target.files ?? [])); e.target.value = ""; }}
      />
      {compacta ? (
        <>
          <Plus className="size-5" aria-hidden="true" /> Adicionar faixas
        </>
      ) : (
        <>
          <span className="flex size-16 items-center justify-center rounded-full bg-[var(--ds-surface-2)] text-[var(--ds-destaque)]">
            <AudioLines className="size-8" aria-hidden="true" />
          </span>
          <span className="flex flex-col gap-1">
            <span className="text-lg font-bold">
              <span className="hidden md:inline">{multiplo ? "Arraste as faixas aqui" : "Arraste o áudio aqui"}</span>
              <span className="md:hidden">{multiplo ? "Escolha as faixas" : "Escolha o áudio"}</span>
            </span>
            <span className="text-sm text-[var(--ds-texto-2)]">
              <span className="hidden md:inline">ou clique para escolher · </span>MP3, WAV, FLAC ou M4A · até 25 MB
            </span>
          </span>
        </>
      )}
    </label>
  );
}

function CampoTitulo({ rotulo, valor, aoMudar, dica, max, nome = "titulo" }: { rotulo: string; valor: string; aoMudar: (v: string) => void; dica?: string; max: number; nome?: string }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-sm font-semibold text-[var(--ds-texto-2)]">{rotulo}</span>
      <input
        value={valor}
        onChange={(e) => aoMudar(e.target.value)}
        maxLength={max}
        name={nome}
        autoComplete="off"
        className="min-h-12 w-full border-b-2 border-[var(--ds-borda)] bg-transparent pb-1 text-xl font-semibold outline-none transition-colors focus-visible:border-[var(--ds-destaque)]"
      />
      {dica && <span className="text-xs text-[var(--ds-texto-2)]">{dica}</span>}
    </label>
  );
}

/** Álbum/EP: nome, formato e a lista de faixas (arrastar pela alça ou setas; título editável na própria linha). */
function EtapaAlbum({
  nome,
  aoNome,
  tipo,
  aoTipo,
  faixas,
  setFaixas,
  aoAdicionar,
}: {
  nome: string;
  aoNome: (v: string) => void;
  tipo: "ep" | "album";
  aoTipo: (v: "ep" | "album") => void;
  faixas: FaixaAlbum[];
  setFaixas: (f: FaixaAlbum[] | ((v: FaixaAlbum[]) => FaixaAlbum[])) => void;
  aoAdicionar: (l: File[]) => void;
}) {
  const arraste = useRef<{ id: string; y0: number; altura: number } | null>(null);
  const [arrastando, setArrastando] = useState<string | null>(null);
  const mover = (de: number, para: number) => {
    if (para < 0 || para >= faixas.length) return;
    setFaixas(reordenar(faixas, de, para));
  };
  const iniciar = (e: ReactPointerEvent<HTMLButtonElement>, id: string) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    arraste.current = { id, y0: e.clientY, altura: e.currentTarget.closest("li")?.offsetHeight || 56 };
    setArrastando(id);
  };
  const moverArraste = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const a = arraste.current;
    if (!a) return;
    const de = faixas.findIndex((x) => x.id === a.id);
    const para = destinoArraste(de, e.clientY - a.y0, a.altura, faixas.length);
    if (para === de) return;
    a.y0 += (para - de) * a.altura;
    setFaixas(reordenar(faixas, de, para));
  };
  const soltar = () => {
    arraste.current = null;
    setArrastando(null);
  };
  const total = faixas.reduce((s, f) => s + (f.duracao ?? 0), 0);
  return (
    <>
      <CampoTitulo rotulo="Nome do lançamento" valor={nome} aoMudar={aoNome} max={120} />
      <Abas rotulo="Formato" opcoes={[{ id: "ep", rotulo: "EP" }, { id: "album", rotulo: "Álbum" }] as const} valor={tipo} aoMudar={aoTipo} />
      <section aria-labelledby="titulo-faixas-ep" className="flex flex-col gap-2">
        <h2 id="titulo-faixas-ep" className="flex items-baseline justify-between text-lg font-bold">
          Faixas{" "}
          {faixas.length > 0 && (
            <span className="text-sm font-normal tabular-nums text-[var(--ds-texto-2)]">
              {faixas.length}
              {total > 0 && ` · ${mmss(total)}`}
            </span>
          )}
        </h2>
        {faixas.length === 0 ? (
          <ZonaArquivo multiplo aoEscolher={aoAdicionar} />
        ) : (
          <>
            <ol aria-label="Faixas do lançamento" className="flex flex-col divide-y divide-[var(--ds-borda)] rounded-2xl bg-[var(--ds-surface)]">
              {faixas.map((f, i) => (
                <li key={f.id} className={`flex items-center gap-1 py-1 pl-1 pr-1 transition-shadow ${arrastando === f.id ? "relative z-10 rounded-xl bg-[var(--ds-surface-2)] shadow-[0_8px_20px_-8px_rgb(0_0_0/0.6)]" : ""}`} data-testid="faixa-album">
                  <button
                    type="button"
                    aria-label={`Mover ${f.titulo || `faixa ${i + 1}`}: setas para cima e para baixo`}
                    onPointerDown={(e) => iniciar(e, f.id)}
                    onPointerMove={moverArraste}
                    onPointerUp={soltar}
                    onPointerCancel={soltar}
                    onKeyDown={(e) => {
                      if (e.key === "ArrowUp") { e.preventDefault(); mover(i, i - 1); }
                      if (e.key === "ArrowDown") { e.preventDefault(); mover(i, i + 1); }
                    }}
                    className="flex size-11 shrink-0 cursor-grab touch-none items-center justify-center rounded-lg text-[var(--ds-texto-2)] hover:bg-[var(--ds-surface-2)] active:cursor-grabbing"
                  >
                    <GripVertical className="size-5" aria-hidden="true" />
                  </button>
                  <span className="w-5 shrink-0 text-sm font-semibold tabular-nums text-[var(--ds-texto-2)]">{i + 1}</span>
                  <div className="min-w-0 flex-1">
                    <input
                      value={f.titulo}
                      maxLength={200}
                      autoComplete="off"
                      aria-label={`Título da faixa ${i + 1}`}
                      onChange={(e) => setFaixas((v) => v.map((x) => (x.id === f.id ? { ...x, titulo: e.target.value } : x)))}
                      className="-mx-1 w-full rounded-md bg-transparent px-1 font-semibold outline-none hover:bg-[var(--ds-surface-2)] focus-visible:bg-[var(--ds-surface-2)] focus-visible:ring-2 focus-visible:ring-[var(--ds-destaque)]"
                      data-testid="titulo-faixa-album"
                    />
                    <OndaArquivo alturas={f.alturas} className="mt-1 h-4 max-w-40" />
                  </div>
                  <span className="text-sm tabular-nums text-[var(--ds-texto-2)]">{f.duracao ? mmss(f.duracao) : "--:--"}</span>
                  <button
                    type="button"
                    aria-label={`Tirar ${f.titulo || `faixa ${i + 1}`}`}
                    onClick={() => setFaixas((v) => v.filter((x) => x.id !== f.id))}
                    className="flex size-11 shrink-0 items-center justify-center rounded-lg text-[var(--ds-texto-2)] hover:bg-[var(--ds-surface-2)]"
                  >
                    <X className="size-4" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ol>
            {faixas.length < MAX_FAIXAS_ALBUM && <ZonaArquivo multiplo compacta aoEscolher={aoAdicionar} />}
          </>
        )}
      </section>
    </>
  );
}
