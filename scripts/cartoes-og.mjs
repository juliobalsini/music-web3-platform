// Cartão player gerado no GitHub Actions (#385, item 2b). Chamado pelo transcodificador (scripts/transcodificar.mjs),
// que já tem a conexão do banco (SUPABASE_DB_URL) e a chave de escrita restrita a audio/stream/. Para toda faixa
// publicada, playlist pública, álbum com faixa publicada e perfil com faixa ou playlist pública, monta o mesmo SVG do
// app (lib/compartilhar/cartao.ts), rasteriza com sharp (JPEG ≤ 300 KB) e grava em audio/stream/og/<alvo>-<id>-<impressão>.jpg,
// atualizando `og_auto`. A impressão (título, nomes, contagem, chaves das capas) muda o nome quando o conteúdo muda:
// item sem mudança é pulado sem tocar no bucket. Teto por execução (cota do B2: cada capa lida é 1 Classe B).
// Não apaga nada (cartões antigos ficam no bucket). Nunca imprime valores de chaves.

import { GetObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import sharp from "sharp";

import { CARTAO, cartaoSvg } from "../lib/compartilhar/cartao.ts";
import { resolverAudioBaseUrl } from "../lib/audio/base-url.ts";
import { chaveOgAuto, impressaoOg } from "../lib/compartilhar/og.ts";
import { chaveDaRota } from "../lib/perfil/foto.ts";
import { generosDoArtista } from "../lib/perfil/identidade.ts";
import { capaSvgInterno } from "../lib/radio/capa-svg.ts";
import { urlDoProxy } from "../lib/storage/rules.ts";
import { fotoSegura } from "../lib/stories/bio.ts";

const TABELA = { faixa: "tracks", playlist: "playlists", album: "albums", perfil: "profiles" };

const BASE_PROXY = resolverAudioBaseUrl(process.env.NEXT_PUBLIC_AUDIO_BASE_URL);

/** Bytes da capa: pelo proxy público (covers/ com cache; a chave de leitura do Actions não alcança covers/) e, se não der, direto do bucket. */
async function baixar(s3, bucket, origem) {
  const url = /^https:\/\//.test(origem) ? origem : urlDoProxy(origem, BASE_PROXY);
  if (url) {
    const r = await fetch(url).catch(() => null);
    if (r?.ok) return Buffer.from(await r.arrayBuffer());
    if (/^https:\/\//.test(origem)) return null;
  }
  const o = await s3.send(new GetObjectCommand({ Bucket: bucket, Key: origem }));
  return Buffer.from(await o.Body.transformToByteArray());
}

/** Capa do bucket (ou foto https do Google) → data: URL JPEG de até 640 px; falha → undefined (o cartão usa a arte). */
async function embutir(s3, bucket, origem) {
  try {
    const bytes = await baixar(s3, bucket, origem);
    if (!bytes) return undefined;
    const jpg = await sharp(bytes).rotate().resize(640, 640, { fit: "cover" }).jpeg({ quality: 82 }).toBuffer();
    return `data:image/jpeg;base64,${jpg.toString("base64")}`;
  } catch {
    return undefined;
  }
}

/** Sem capa enviada: a mesma arte gerada que o app mostra (capaSvgInterno, derivada do título), como data: URL. */
async function arte(titulo) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="640" height="640">${capaSvgInterno(titulo)}</svg>`;
  const jpg = await sharp(Buffer.from(svg)).jpeg({ quality: 85 }).toBuffer();
  return `data:image/jpeg;base64,${jpg.toString("base64")}`;
}

/** SVG → JPEG 1200x630 ≤ 300 KB (baixa a qualidade até caber). */
async function rasterizar(svg) {
  for (const q of [86, 78, 70, 60, 50]) {
    const jpg = await sharp(Buffer.from(svg), { density: 72 }).resize(CARTAO.largura, CARTAO.altura).flatten({ background: "#00112A" }).jpeg({ quality: q, mozjpeg: true }).toBuffer();
    if (jpg.length <= CARTAO.kbMax * 1024) return jpg;
  }
  return null;
}

async function candidatos(db) {
  const faixas = await db.query(`
    select t.id, t.title, t.cover_key, t.og_auto, coalesce(nullif(trim(p.display_name), ''), 'Artista') as artista
    from public.tracks t join public.profiles p on p.id = t.artist_id
    where t.status = 'published' and t.deleted_at is null`);
  const playlists = await db.query(`
    select pl.id, pl.title, pl.cover_path, pl.og_auto, coalesce(nullif(trim(p.display_name), ''), 'radioOn') as curador,
      coalesce((select array_agg(t.cover_key order by pt.position) from public.playlist_tracks pt join public.tracks t on t.id = pt.track_id
        where pt.playlist_id = pl.id and coalesce(pt.hidden, false) = false and t.status = 'published' and t.deleted_at is null), '{}') as capas,
      (select count(*) from public.playlist_tracks pt join public.tracks t on t.id = pt.track_id
        where pt.playlist_id = pl.id and coalesce(pt.hidden, false) = false and t.status = 'published' and t.deleted_at is null)::int as n
    from public.playlists pl join public.profiles p on p.id = pl.curator_id
    where pl.is_public and pl.deleted_at is null and pl.archived_at is null`);
  const albuns = await db.query(`
    select a.id, a.title, a.created_at, a.og_auto, coalesce(nullif(trim(p.display_name), ''), 'Artista') as artista,
      (select t.cover_key from public.tracks t where t.album_id = a.id and t.status = 'published' and t.deleted_at is null
        order by t.track_no asc nulls last limit 1) as capa,
      exists (select 1 from public.tracks t where t.album_id = a.id and t.status = 'published' and t.deleted_at is null) as tem
    from public.albums a join public.profiles p on p.id = a.artist_id
    where a.deleted_at is null`);
  const perfis = await db.query(`
    select p.id, p.display_name, p.avatar_url, p.og_auto,
      coalesce((select array_agg(t.genre) from public.tracks t where t.artist_id = p.id and t.status = 'published' and t.deleted_at is null), '{}') as generos,
      (select count(*) from public.tracks t where t.artist_id = p.id and t.status = 'published' and t.deleted_at is null)::int as faixas,
      (select count(*) from public.playlists pl where pl.curator_id = p.id and pl.is_public and pl.deleted_at is null)::int as playlists
    from public.profiles p where p.deleted_at is null`);

  const itens = [];
  for (const t of faixas.rows) {
    const base = { tipo: "faixa", titulo: t.title, artista: t.artista };
    itens.push({ alvo: "faixa", id: t.id, atual: t.og_auto, base, capas: [t.cover_key ?? null] });
  }
  for (const p of playlists.rows) {
    const chaves = p.cover_path ? [p.cover_path] : p.capas.filter(Boolean).slice(0, 4);
    const base = { tipo: "playlist", titulo: p.title, curador: p.curador, faixas: p.n };
    itens.push({ alvo: "playlist", id: p.id, atual: p.og_auto, base, capas: chaves, lista: true });
  }
  for (const a of albuns.rows) {
    if (!a.tem) continue;
    const ano = new Date(a.created_at).getUTCFullYear();
    const base = { tipo: "album", titulo: a.title, artista: a.artista, ano: Number.isFinite(ano) ? ano : null };
    itens.push({ alvo: "album", id: a.id, atual: a.og_auto, base, capas: [a.capa ?? null] });
  }
  for (const p of perfis.rows) {
    if (!p.faixas && !p.playlists) continue;
    const foto = fotoSegura(p.avatar_url);
    const propria = foto?.startsWith("/api/perfil/") ? new URL(foto, "https://x.invalid") : null;
    const chaveFoto = propria ? chaveDaRota(p.id, propria.searchParams.get("v")) : foto && /^https:/.test(foto) ? foto : null;
    const base = {
      tipo: "perfil",
      nome: p.display_name?.trim() || "radioOn",
      papel: p.faixas ? "Artista" : "Playlister",
      generos: generosDoArtista(p.generos.map((genre) => ({ genre }))),
    };
    itens.push({ alvo: "perfil", id: p.id, atual: p.og_auto, base, capas: [chaveFoto], foto: true });
  }
  return itens;
}

/** Gera os cartões que faltam ou mudaram. Devolve { gerados, pulados, falhas }. */
export async function gerarCartoesOg({ db, s3Leitura, s3Escrita, bucket, max = 40 }) {
  const coluna = await db.query(`select 1 from information_schema.columns where table_schema = 'public' and table_name = 'tracks' and column_name = 'og_auto'`);
  if (coluna.rowCount === 0) {
    console.log("Cartões OG: coluna og_auto ainda não existe (migration pendente); pulado.");
    return { gerados: 0, pulados: 0, falhas: 0 };
  }
  const itens = await candidatos(db);
  let gerados = 0;
  let pulados = 0;
  let falhas = 0;
  for (const it of itens) {
    // `gerador` versiona este desenho: mudar o modelo ou corrigir a leitura das capas regera todos.
    const chave = chaveOgAuto(it.alvo, it.id, impressaoOg({ ...it.base, gerador: 3 }, it.capas));
    if (it.atual === chave) {
      pulados += 1;
      continue;
    }
    if (gerados + falhas >= max) break;
    try {
      const fontes = it.capas.filter(Boolean);
      const urls = (await Promise.all(fontes.map((k) => embutir(s3Leitura, bucket, k)))).filter(Boolean);
      // Capa que não carregou: grava o cartão (melhor que a marca), mas com outra impressão, para tentar de novo depois.
      const completo = urls.length === fontes.length;
      const destino = completo ? chave : chaveOgAuto(it.alvo, it.id, impressaoOg({ ...it.base, gerador: 3, incompleto: true }, it.capas));
      if (!completo) console.log(`cartão ${it.alvo} ${it.id}: ${fontes.length - urls.length} capa(s) não carregaram; tenta de novo na próxima`);
      // Sem capa (nenhuma enviada ou nenhuma carregou): arte gerada do título, nunca o quadro vazio. Perfil sem foto fica como está.
      const semCapa = !it.foto && urls.length === 0 ? await arte(it.base.titulo) : undefined;
      const dados = it.lista
        ? { ...it.base, capas: semCapa ? [semCapa] : urls }
        : it.foto
          ? { ...it.base, foto: urls[0] }
          : { ...it.base, capa: urls[0] ?? semCapa };
      const jpg = await rasterizar(cartaoSvg(dados));
      if (!jpg) throw new Error("cartão acima de 300 KB");
      await s3Escrita.send(new PutObjectCommand({ Bucket: bucket, Key: destino, Body: jpg, ContentType: "image/jpeg", CacheControl: "public, max-age=31536000, immutable" }));
      await db.query(`update public.${TABELA[it.alvo]} set og_auto = $2 where id = $1`, [it.id, destino]);
      gerados += 1;
      console.log(`cartão ${it.alvo} ${it.id} ${Math.round(jpg.length / 1024)} KB`);
    } catch (err) {
      falhas += 1;
      console.log(`cartão falhou ${it.alvo} ${it.id}: ${String(err?.message ?? err).replace(/\s+/g, " ").slice(0, 200)}`);
    }
  }
  console.log(`Cartões OG: ${gerados} gerado(s), ${pulados} em dia, ${falhas} falha(s), ${itens.length} item(ns) públicos.`);
  return { gerados, pulados, falhas };
}
