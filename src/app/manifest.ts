import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Caderno Digital • Prof. Ricardo Fontes",
    short_name: "Caderno Digital",
    description: "Portal de Aulas Interativas de Teclado e Avaliações do Prof. Ricardo Fontes",
    start_url: "/",
    display: "standalone",
    background_color: "#0F172A",
    theme_color: "#312E81",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}