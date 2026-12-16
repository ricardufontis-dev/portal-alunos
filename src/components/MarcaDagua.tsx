import React from "react";

export function MarcaDagua() {
  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 flex items-center justify-center overflow-hidden select-none"
      >
        <div className="-rotate-24 text-center opacity-[0.045]">
          <p className="text-4xl sm:text-6xl font-black tracking-[0.25em] uppercase text-slate-900">
            RICARDO FONTES
          </p>
          <p className="text-xs sm:text-sm font-bold tracking-[0.35em] uppercase text-slate-900 mt-1">
            Material Didático Exclusivo
          </p>
        </div>
      </div>

      <footer className="relative z-10 text-center py-6 text-[11px] font-semibold tracking-wider uppercase text-slate-400 select-none">
        © 2026 • Prof. Ricardo Fontes • Uso Exclusivo para Alunos
      </footer>
    </>
  );
}