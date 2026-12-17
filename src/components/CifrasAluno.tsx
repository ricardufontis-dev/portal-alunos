"use client";

import React, { useEffect, useState } from "react";
import { ArrowLeft, Music2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { Cifra } from "@/lib/cifras";
import { CifraVisualizador } from "@/components/CifraVisualizador";

export function CifrasAluno() {
  const [cifras, setCifras] = useState<Cifra[]>([]);
  const [aberta, setAberta] = useState<Cifra | null>(null);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    let ativo = true;
    supabase
      .from("cifras")
      .select("id, titulo, cantor, tom_original, bpm, conteudo, texto_original, fonte, ativo, created_at, updated_at")
      .eq("ativo", true)
      .order("titulo", { ascending: true })
      .then(({ data }) => {
        if (!ativo) return;
        setCifras((data as Cifra[]) || []);
        setCarregando(false);
      });
    return () => { ativo = false; };
  }, []);

  if (carregando) return null;
  if (!cifras.length && !aberta) return null;

  return (
    <section className="mt-8">
      <h2 className="text-sm font-black uppercase tracking-wider text-slate-500 flex items-center gap-1.5 mb-3">
        <Music2 className="w-4 h-4 text-fuchsia-600" /> Minhas Cifras ({cifras.length})
      </h2>
      {aberta ? (
        <div>
          <button type="button" onClick={() => setAberta(null)} className="flex items-center gap-1.5 text-sm font-bold text-slate-700 hover:bg-white px-3 py-2 rounded-xl mb-3 cursor-pointer">
            <ArrowLeft className="w-4 h-4" /> Voltar às cifras
          </button>
          <CifraVisualizador cifra={aberta} />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {cifras.map((cifra) => (
            <button key={cifra.id} type="button" onClick={() => setAberta(cifra)} className="text-left bg-gradient-to-br from-fuchsia-500 to-indigo-500 text-white rounded-3xl p-5 shadow-md hover:scale-[1.01] transition-transform cursor-pointer">
              <h3 className="font-black text-lg leading-snug">{cifra.titulo}</h3>
              {cifra.cantor && <p className="text-sm opacity-90 font-semibold">{cifra.cantor}</p>}
              <p className="text-xs font-bold mt-2 opacity-90">
                {cifra.tom_original ? `Tom ${cifra.tom_original}` : "Tom não informado"}
                {cifra.bpm ? ` • BPM ${cifra.bpm}` : ""}
              </p>
              <p className="mt-4 pt-3 border-t border-white/30 font-black text-sm">Abrir cifra e transpor →</p>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
