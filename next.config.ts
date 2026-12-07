import type { NextConfig } from "next";

// Configuração mantida simples de propósito: sem cache de componentes,
// para que páginas e rotas de API sejam sempre dinâmicas e previsíveis.
const nextConfig: NextConfig = {
  // Não anuncia qual tecnologia o servidor usa.
  poweredByHeader: false,
  // Proteções padrão em todas as páginas.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          // Impede que o sistema seja aberto "dentro" de outro site (golpe de clique).
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
          // O navegador não "adivinha" o tipo dos arquivos.
          { key: "X-Content-Type-Options", value: "nosniff" },
          // Não envia o endereço completo das páginas para outros sites.
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          // O sistema não usa câmera, microfone nem localização.
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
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
