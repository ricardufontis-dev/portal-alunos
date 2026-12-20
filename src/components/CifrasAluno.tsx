"use client";

import React, { useEffect, useMemo, useState } from "react";
import { ListMusic, Music2, Play, Search } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { Cifra, Setlist, SetlistCifra, normalizarBusca } from "@/lib/cifras";
import { CifraVisualizador } from "@/components/CifraVisualizador";

interface PalcoAberto { nome: string; cifras: Cifra[]; indice: number; }

export function CifrasAluno({ admin = false, sempreMostrar = false }: { admin?: boolean; sempreMostrar?: boolean }) {
  const [cifras, setCifras] = useState<Cifra[]>([]);
  const [setlists, setSetlists] = useState<Setlist[]>([]);
  const [itens, setItens] = useState<SetlistCifra[]>([]);
  const [palco, setPalco] = useState<PalcoAberto | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [busca, setBusca] = useState("");
  const [externos, setExternos] = useState<{ rotulo: string; url: string }[]>([]);
  const [buscandoExterno, setBuscandoExterno] = useState(false);
  const [erroExterno, setErroExterno] = useState("");
  const buscarExterno = async () => {
    if (busca.trim().length < 3 || buscandoExterno) return;
    setBuscandoExterno(true); setErroExterno(""); setExternos([]);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const r = await fetch("/api/busca-externa", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${session?.access_token || ""}` }, body: JSON.stringify({ termo: busca.trim() }) });
      const dados = await r.json().catch(() => ({}));
      if (!r.ok) setErroExterno(dados.erro || "A IA não respondeu agora.");
      else setExternos(dados.candidatos || []);
    } catch { setErroExterno("Sem conexão para buscar fora agora."); }
    setBuscandoExterno(false);
  };

  useEffect(() => {
    let ativo = true;
    Promise.all([
      supabase.from("cifras").select("id, titulo, cantor, tom_original, bpm, conteudo, texto_original, fonte, ativo, created_at, updated_at").eq("ativo", true).order("titulo", { ascending: true }),
      supabase.from("setlists").select("id, nome, destino, aluno_id, ativo, created_at, updated_at").eq("ativo", true).order("updated_at", { ascending: false }),
      supabase.from("setlist_cifras").select("setlist_id, cifra_id, ordem").order("ordem", { ascending: true }),
    ]).then(([resCifras, resSetlists, resItens]) => {
      if (!ativo) return;
      setCifras((resCifras.data as Cifra[]) || []);
      const todas = (resSetlists.data as Setlist[]) || [];
      setSetlists(admin ? todas.filter((s) => s.destino === "professor") : todas);
      setItens((resItens.data as SetlistCifra[]) || []);
      setCarregando(false);
    });
    return () => { ativo = false; };
  }, [admin]);

  const cifrasPorId = useMemo(() => new Map(cifras.map((c) => [c.id, c])), [cifras]);
  const cifrasDaSetlist = (setlistId: string): Cifra[] => itens
    .filter((item) => item.setlist_id === setlistId)
    .sort((a, b) => a.ordem - b.ordem)
    .map((item) => cifrasPorId.get(item.cifra_id))
    .filter((cifra): cifra is Cifra => Boolean(cifra));

  const termo = normalizarBusca(busca);
  const cifrasFiltradas = useMemo(() => !termo ? cifras : cifras.filter((cifra) =>
    normalizarBusca(`${cifra.titulo} ${cifra.cantor || ""} ${cifra.texto_original || ""}`).includes(termo)
  ), [cifras, termo]);
  const setlistsFiltradas = useMemo(() => !termo ? setlists : setlists.filter((setlist) =>
    normalizarBusca(setlist.nome).includes(termo) ||
    cifrasDaSetlist(setlist.id).some((cifra) => normalizarBusca(`${cifra.titulo} ${cifra.cantor || ""}`).includes(termo))
  ), [setlists, itens, cifrasPorId, termo]); // eslint-disable-line react-hooks/exhaustive-deps

  if (carregando) return null;
  if (!cifras.length && !setlists.length && !palco && !sempreMostrar) return null;

  const abrirSetlist = (setlist: Setlist) => {
    const lista = cifrasDaSetlist(setlist.id);
    if (lista.length) setPalco({ nome: setlist.nome, cifras: lista, indice: 0 });
  };

  return (
    <section className="mb-8 overflow-hidden rounded-3xl border border-amber-200/80 bg-[#fffdf8] text-slate-950 shadow-sm" aria-label="Repertório de cifras">
      <div className="px-5 py-6 sm:px-7">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="flex items-center gap-2 text-[11px] font-black uppercase tracking-[0.2em] text-amber-700"><Music2 className="h-4 w-4" /> Repertório</p>
            <h2 className="mt-1 text-2xl font-black leading-tight text-indigo-950">{admin ? "Repertório ao vivo" : "Minhas setlists e cifras"}</h2>
            <p className="mt-1 text-sm font-semibold text-slate-600">{setlists.length} setlist{setlists.length === 1 ? "" : "s"} • {cifras.length} cifra{cifras.length === 1 ? "" : "s"} disponíve{cifras.length === 1 ? "l" : "is"}</p>
          </div>
          <label className="relative w-full sm:w-80">
            <span className="sr-only">Pesquisar cifra pelo nome da música ou cantor</span>
            <button type="button" onClick={buscarExterno} aria-label="Buscar fora com IA" title="Buscar fora com IA (gasta 1 requisição do dia)" className="absolute left-2 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-xl text-indigo-700 hover:bg-indigo-50 cursor-pointer"><Search className="h-5 w-5" /></button>
            <input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); buscarExterno(); } }} placeholder="Música, cantor ou trecho da letra..." className="min-h-12 w-full rounded-2xl border border-slate-300 bg-white py-3 pl-14 pr-4 text-base font-semibold text-slate-950 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-500" />
            <span className="mt-1 block text-[11px] font-semibold text-slate-500">Digitando busca no seu Caderno. Lupa/Enter busca fora com IA.</span>
          </label>
        </div>

        {(buscandoExterno || erroExterno || externos.length > 0) && (
          <div className="mt-5 rounded-2xl border border-indigo-200 bg-indigo-50/70 p-4" aria-live="polite">
            <h3 className="text-sm font-black uppercase tracking-wider text-indigo-900">Na internet (IA)</h3>
            {buscandoExterno && <p className="mt-2 text-sm font-bold text-slate-700">Buscando...</p>}
            {erroExterno && <p className="mt-2 text-sm font-bold text-red-700">{erroExterno}</p>}
            <ul className="mt-2 space-y-2">
              {externos.map((c, i) => (
                <li key={i}>{c.url ? <a href={c.url} target="_blank" rel="noreferrer" className="block rounded-xl bg-white p-3 text-sm font-bold text-indigo-800 underline">{c.rotulo} ↗</a> : <span className="block rounded-xl bg-white p-3 text-sm font-bold text-slate-800">{c.rotulo}</span>}</li>
              ))}
            </ul>
          </div>
        )}

        {setlistsFiltradas.length > 0 && (
          <div className="mt-6">
            <h3 className="flex items-center gap-2 text-sm font-black uppercase tracking-wider text-indigo-900"><ListMusic className="h-4 w-4" /> Setlists</h3>
            <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
              {setlistsFiltradas.map((setlist) => {
                const lista = cifrasDaSetlist(setlist.id);
                return (
                  <button key={setlist.id} type="button" disabled={!lista.length} onClick={() => abrirSetlist(setlist)} className="min-h-28 rounded-3xl border border-indigo-200 bg-indigo-50/70 p-5 text-left transition-colors hover:border-indigo-400 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-500 disabled:opacity-60 cursor-pointer">
                    <span className="flex items-start justify-between gap-3">
                      <span className="min-w-0">
                        <span className="block truncate text-lg font-black text-indigo-950">{setlist.nome}</span>
                        <span className="mt-1 block text-sm font-semibold text-slate-600">{lista.length} música{lista.length === 1 ? "" : "s"}{lista[0] ? ` • começa com ${lista[0].titulo}` : ""}</span>
                      </span>
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-indigo-700 text-white" aria-hidden="true"><Play className="h-5 w-5 fill-current" /></span>
                    </span>
                    <span className="mt-4 block text-sm font-black text-indigo-700">Abrir setlist no palco →</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="mt-6">
          <h3 className="text-sm font-black uppercase tracking-wider text-indigo-900">Cifras</h3>
          {cifrasFiltradas.length ? (
            <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
              {cifrasFiltradas.map((cifra) => (
                <button key={cifra.id} type="button" onClick={() => setPalco({ nome: cifra.titulo, cifras: [cifra], indice: 0 })} aria-label={`Abrir ${cifra.titulo} em modo palco`} className="min-h-28 rounded-3xl border border-slate-200 bg-white p-5 text-left shadow-sm transition-colors hover:border-amber-400 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-500 cursor-pointer">
                  <span className="flex items-start justify-between gap-4">
                    <span className="min-w-0">
                      <span className="block truncate text-lg font-black text-slate-950">{cifra.titulo}</span>
                      {cifra.cantor && <span className="mt-1 block truncate text-sm font-semibold text-slate-600">{cifra.cantor}</span>}
                    </span>
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-100 text-amber-800" aria-hidden="true"><Play className="h-5 w-5 fill-current" /></span>
                  </span>
                  <span className="mt-4 flex flex-wrap gap-2 text-xs font-black">
                    <span className="rounded-full bg-amber-100 px-3 py-1.5 text-amber-900">{cifra.tom_original ? `Tom ${cifra.tom_original}` : "Tom não informado"}</span>
                    {cifra.bpm && <span className="rounded-full bg-slate-100 px-3 py-1.5 text-slate-700">BPM {cifra.bpm}</span>}
                    <span className="ml-auto text-sm text-indigo-700">Modo palco →</span>
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <p className="mt-3 rounded-2xl border border-slate-200 bg-white p-5 text-sm font-bold text-slate-700">{busca ? `Nenhuma cifra encontrada para “${busca}”.` : admin ? "Nenhuma cifra cadastrada ainda. Importe no Painel Admin, aba Repertório." : "Nenhuma cifra liberada para você ainda."}</p>
          )}
        </div>
      </div>

      {palco && palco.cifras[palco.indice] && (
        <CifraVisualizador
          cifra={palco.cifras[palco.indice]}
          modo="palco"
          onFechar={() => setPalco(null)}
          setlist={palco.cifras.length > 1 ? {
            nome: palco.nome,
            cifras: palco.cifras,
            indice: palco.indice,
            onSelecionar: (indice) => setPalco((atual) => atual ? { ...atual, indice } : atual),
          } : undefined}
        />
      )}
    </section>
  );
}
