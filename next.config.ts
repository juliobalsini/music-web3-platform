import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // Cache Components desligado: no Cloudflare Workers (OpenNext) toda página travava ("Worker hung", 500; #287).
  // O catálogo da Home usa unstable_cache (lib/radio/queries.ts) no lugar de "use cache".
  experimental: {
    // Voltar à Home (toque na logo, aba Rádio) em até 30 s reaproveita a página já carregada no
    // cliente, sem nova ida ao servidor. Ações (curtir, publicar) limpam esse cache na hora.
    staleTimes: { dynamic: 30 },
    // Phosphor (#387) não está na lista padrão do Next: importa só os ícones usados (bundle e tamanho do Worker).
    optimizePackageImports: ["@phosphor-icons/react", "@phosphor-icons/react/ssr"],
  },
  // "Minha rádio" substitui Métricas e Pontos.
  async redirects() {
    return [
      { source: "/metricas", destination: "/minha-radio", permanent: true },
      { source: "/pontos", destination: "/minha-radio", permanent: true },
      // Tela de escolher perfil aposentada (#398): todo mundo é Ouvinte e conquista Playlister/Artista publicando.
      { source: "/onboarding", destination: "/", permanent: false },
      // Cartões de compartilhamento: sem geração de imagem no Worker (limite de tamanho); imagem estática da marca.
      { source: "/api/tracks/:id/og", destination: "/og.jpg", permanent: false },
      { source: "/og.png", destination: "/og.jpg", permanent: false },
      { source: "/api/playlists/:id/cartao", destination: "/og.jpg", permanent: false },
      { source: "/api/stories/:id/cartao", destination: "/og.jpg", permanent: false },
    ];
  },
  // Headers de segurança (auditoria semanal: scripts/auditoria-seguranca.mjs). CSP completa fica como proposta
  // (exige nonces por causa dos scripts inline do Next); aqui só diretivas que não quebram a página.
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'" },
        ],
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
