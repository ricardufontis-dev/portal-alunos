"use client";

import React, { useMemo, useState } from "react";
import { Minus, Plus, RotateCcw } from "lucide-react";
import {
  Cifra,
  TONS_DISPONIVEIS,
  semitonsEntreTons,
  tomPrefereBemol,
  transporConteudo,
  transporTom,
} from "@/lib/cifras";

export function CifraVisualizador({ cifra }: { cifra: Cifra }) {
  const [semitons, setSemitons] = useState(0);
  const [fonte, setFonte] = useState(16);
  const menor = (cifra.tom_original || "").endsWith("m");
  const tomAtual = transporTom(cifra.tom_original, semitons, tomPrefereBemol(transporTom(cifra.tom_original, semitons)));
  const conteudo = useMemo(
    () => transporConteudo(cifra.conteudo, semitons, tomPrefereBemol(tomAtual)),
    [cifra.conteudo, semitons, tomAtual]
  );

  const escolherTom = (destino: string) => {
    if (!cifra.tom_original) return;
    setSemitons(semitonsEntreTons(cifra.tom_original, destino));
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-4 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <h3 className="text-xl sm:text-2xl font-black text-slate-900">{cifra.titulo}</h3>
          {cifra.cantor && <p className="text-sm text-slate-500 font-semibold">{cifra.cantor}</p>}
          <p className="text-xs font-bold text-slate-500 mt-1">
            {cifra.tom_original ? `Tom: ${tomAtual}` : "Tom não informado"}
            {cifra.bpm ? ` • BPM: ${cifra.bpm}` : ""}
            {semitons !== 0 && cifra.tom_original ? ` • original ${cifra.tom_original}` : ""}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" aria-label="Baixar meio tom" onClick={() => setSemitons((v) => Math.max(-11, v - 1))} className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 cursor-pointer"><Minus className="w-4 h-4" /></button>
          <span className="text-xs font-black min-w-14 text-center">{semitons > 0 ? `+${semitons}` : semitons} semitom{Math.abs(semitons) === 1 ? "" : "s"}</span>
          <button type="button" aria-label="Subir meio tom" onClick={() => setSemitons((v) => Math.min(11, v + 1))} className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 cursor-pointer"><Plus className="w-4 h-4" /></button>
          {cifra.tom_original && (
            <select aria-label="Escolher tom" value={tomAtual} onChange={(e) => escolherTom(e.target.value)} className="border border-slate-300 rounded-xl px-2 py-2 text-sm font-bold bg-white">
              {TONS_DISPONIVEIS.map((tom) => {
                const valor = menor ? `${tom}m` : tom;
                return <option key={valor} value={valor}>{valor}</option>;
              })}
            </select>
          )}
          <button type="button" onClick={() => setSemitons(0)} className="flex items-center gap-1 px-3 py-2 rounded-xl bg-indigo-600 text-white text-xs font-black cursor-pointer"><RotateCcw className="w-3.5 h-3.5" /> Original</button>
          <button type="button" aria-label="Diminuir fonte" onClick={() => setFonte((v) => Math.max(13, v - 1))} className="px-2.5 py-2 rounded-xl bg-slate-100 text-xs font-black cursor-pointer">A-</button>
          <button type="button" aria-label="Aumentar fonte" onClick={() => setFonte((v) => Math.min(24, v + 1))} className="px-2.5 py-2 rounded-xl bg-slate-100 text-sm font-black cursor-pointer">A+</button>
        </div>
      </div>

      <div className="pt-4 space-y-6" style={{ fontSize: fonte }}>
        {conteudo.secoes.map((secao, indiceSecao) => (
          <section key={`${secao.nome}-${indiceSecao}`}>
            <h4 className="text-xs font-black uppercase tracking-wider text-indigo-600 mb-2">{secao.nome}</h4>
            <div className="space-y-3">
              {secao.linhas.map((linha, indiceLinha) => {
                if (linha.tipo === "compassos") {
                  return (
                    <div key={indiceLinha} className="flex flex-wrap gap-2">
                      {linha.compassos.map((compasso, indiceCompasso) => (
                        <div key={indiceCompasso} className="min-w-20 flex-1 sm:flex-none border-l-2 border-slate-300 bg-slate-50 rounded-r-xl px-3 py-2 font-black text-slate-900">
                          {compasso.join("  ")}
                        </div>
                      ))}
                    </div>
                  );
                }
                if (linha.tipo === "letra") {
                  let linhaAcordes = "";
                  for (const item of [...linha.acordes].sort((a, b) => a.posicao - b.posicao)) {
                    if (linhaAcordes.length < item.posicao) linhaAcordes += " ".repeat(item.posicao - linhaAcordes.length);
                    else if (linhaAcordes) linhaAcordes += " ";
                    linhaAcordes += item.acorde;
                  }
                  return (
                    <div key={indiceLinha} className="overflow-x-auto">
                      {linhaAcordes && <pre className="font-mono font-black text-indigo-700 whitespace-pre">{linhaAcordes}</pre>}
                      <p className="whitespace-pre-wrap text-slate-800">{linha.letra}</p>
                    </div>
                  );
                }
                return <p key={indiceLinha} className="text-slate-700">{linha.texto}</p>;
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
