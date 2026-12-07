#!/usr/bin/env node
// Gera public/og.jpg (cartão player da marca, 1200x630, JPEG <= 300 KB) com o modelo de lib/compartilhar/cartao.ts.
// Uso: node scripts/gerar-og-marca.mjs   (sharp é devDependency; roda no Actions/local, nunca no Worker)
import { writeFileSync } from "node:fs";
import sharp from "sharp";
import { CARTAO, cartaoSvg } from "../lib/compartilhar/cartao.ts";

const jpg = await sharp(Buffer.from(cartaoSvg({ tipo: "marca" }))).jpeg({ quality: 85, mozjpeg: true }).toBuffer();
if (jpg.length > CARTAO.kbMax * 1024) throw new Error(`cartão grande demais: ${jpg.length} bytes`);
writeFileSync(new URL("../public/og.jpg", import.meta.url), jpg);
console.log(`public/og.jpg: ${(jpg.length / 1024).toFixed(1)} KB`);
