import React from "react";

interface LogoPortalProps {
  tamanho?: "sm" | "md" | "lg";
  escuro?: boolean;
}

export function LogoPortal({ tamanho = "md", escuro = false }: LogoPortalProps) {
  const dimensao =
    tamanho === "lg"
      ? "w-14 h-14"
      : tamanho === "sm"
      ? "w-9 h-9"
      : "w-11 h-11";

  return (
    <div
      className={`${dimensao} rounded-2xl bg-gradient-to-br from-indigo-600 via-indigo-700 to-slate-900 border ${
        escuro ? "border-indigo-400/30" : "border-indigo-500/20"
      } shadow-md flex items-center justify-center shrink-0 select-none overflow-hidden`}
      aria-label="Logotipo Caderno Digital Prof. Ricardo Fontes"
    >
      <svg
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full p-1.5"
      >
        {/* Teclas brancas estilizadas na base */}
        <rect x="8" y="34" width="11" height="22" rx="2.5" fill="#FFFFFF" />
        <rect x="21" y="34" width="11" height="22" rx="2.5" fill="#FFFFFF" />
        <rect x="34" y="34" width="11" height="22" rx="2.5" fill="#FFFFFF" />
        <rect x="47" y="34" width="9" height="22" rx="2.5" fill="#E0E7FF" />

        {/* Teclas pretas */}
        <rect x="16" y="34" width="7" height="13" rx="1.5" fill="#0F172A" />
        <rect x="29" y="34" width="7" height="13" rx="1.5" fill="#0F172A" />
        <rect x="42" y="34" width="6" height="13" rx="1.5" fill="#0F172A" />

        {/* Nota musical e monograma RF no topo */}
        <text
          x="10"
          y="25"
          fill="#FFFFFF"
          fontFamily="system-ui, -apple-system, sans-serif"
          fontWeight="900"
          fontSize="17"
          letterSpacing="-0.5"
        >
          RF
        </text>
        <path
          d="M46 11V24.5C45.1 24 44 23.8 42.8 24.1C40.7 24.6 39.3 26.4 39.8 28.2C40.3 30 42.4 31 44.5 30.5C46.3 30 47.6 28.6 47.6 27V16.2L54 14.6V10.5L46 11Z"
          fill="#38BDF8"
        />
      </svg>
    </div>
  );
}