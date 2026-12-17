"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Archive, Check, FileUp, Music2, Pencil, Save, Trash2, X } from "lucide-react";
import { supabase } from "@/lib/supabase";
import {
  Cifra,
  analisarTextoCifra,
  conteudoParaTexto,
} from "@/lib/cifras";
import { CifraVisualizador } from "@/components/CifraVisualizador";

interface AlunoResumo {
  id: string;
  nome: string;
  usuario: string | null;
}

interface Liberacao {
  cifra_id: string;
  aluno_id: string;
}

async function extrairTextoPdf(arquivo: File): Promise<string> {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL(
    "pdfjs-dist/build/pdf.worker.min.mjs",
    import.meta.url
  ).toString();
  const dados = new Uint8Array(await arquivo.arrayBuffer());
  const documento = await pdfjs.getDocument({ data: dados }).promise;
  const paginas: string[] = [];

  for (let numero = 1; numero <= documento.numPages; numero++) {
    const pagina = await documento.getPage(numero);
    const conteudo = await pagina.getTextContent();
    const linhas = new Map<number, { x: number; texto: string }[]>();
    for (const item of conteudo.items) {
      if (!("str" in item) || !item.str.trim()) continue;
      const y = Math.round(item.transform[5]);
      const chave = [...linhas.keys()].find((existente) => Math.abs(existente - y) <= 2) ?? y;
      const linha = linhas.get(chave) || [];
      linha.push({ x: item.transform[4], texto: item.str });
      linhas.set(chave, linha);
    }
    const textoPagina = [...linhas.entries()]
      .sort((a, b) => b[0] - a[0])
      .map(([, itens]) => itens.sort((a, b) => a.x - b.x).map((i) => i.texto).join(" "))
      .join("\n");
    paginas.push(textoPagina);
  }
  return paginas.join("\n\n");
}

export function CifrasAdmin({ alunos }: { alunos: AlunoResumo[] }) {
  const [cifras, setCifras] = useState<Cifra[]>([]);
  const [liberacoes, setLiberacoes] = useState<Liberacao[]>([]);
  const [textoColado, setTextoColado] = useState("");
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [titulo, setTitulo] = useState("");
  const [cantor, setCantor] = useState("");
  const [tom, setTom] = useState("");
  const [bpm, setBpm] = useState("");
  const [corpo, setCorpo] = useState("");
  const [textoOriginal, setTextoOriginal] = useState("");
  const [fonte, setFonte] = useState<"texto" | "pdf" | "manual">("texto");
  const [avisos, setAvisos] = useState<string[]>([]);
  const [mostrarPrevia, setMostrarPrevia] = useState(false);
  const [cifraLiberacao, setCifraLiberacao] = useState("");
  const [mensagem, setMensagem] = useState("");
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [importando, setImportando] = useState(false);
  const [confirmacao, setConfirmacao] = useState<{
    cifra: Cifra;
    acao: "arquivar" | "reativar" | "excluir";
  } | null>(null);
  const [executandoConfirmacao, setExecutandoConfirmacao] = useState(false);

  const carregar = useCallback(async () => {
    const [{ data: listaCifras }, { data: listaLiberacoes }] = await Promise.all([
      supabase.from("cifras").select("*").order("created_at", { ascending: false }),
      supabase.from("cifra_liberacoes").select("cifra_id, aluno_id"),
    ]);
    const lista = (listaCifras as Cifra[]) || [];
    setCifras(lista);
    setLiberacoes((listaLiberacoes as Liberacao[]) || []);
    setCifraLiberacao((atual) => atual || lista.find((c) => c.ativo)?.id || "");
  }, []);

  useEffect(() => { carregar(); }, [carregar]);

  const prepararPrevia = (texto: string, origem: "texto" | "pdf") => {
    const analisada = analisarTextoCifra(texto);
    setEditandoId(null);
    setTitulo(analisada.titulo);
    setCantor(analisada.cantor);
    setTom(analisada.tomOriginal);
    setBpm(analisada.bpm ? String(analisada.bpm) : "");
    setCorpo(conteudoParaTexto(analisada.conteudo));
    setTextoOriginal(texto);
    setFonte(origem);
    setAvisos(analisada.avisos);
    setMostrarPrevia(true);
    setErro("");
    setMensagem("Prévia montada. Confira e corrija antes de salvar.");
  };

  const importarPdf = async (arquivo: File | undefined) => {
    if (!arquivo) return;
    setImportando(true);
    setErro("");
    try {
      const texto = await extrairTextoPdf(arquivo);
      if (!texto.trim()) throw new Error("O PDF não tem texto selecionável. Cole o texto da cifra ou exporte um PDF com texto.");
      setTextoColado(texto);
      prepararPrevia(texto, "pdf");
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não consegui ler este PDF.");
    } finally {
      setImportando(false);
    }
  };

  const cifraPrevia = useMemo<Cifra>(() => ({
    id: editandoId || "previa",
    titulo: titulo || "Cifra sem título",
    cantor: cantor || null,
    tom_original: tom || null,
    bpm: bpm ? Number(bpm) : null,
    conteudo: analisarTextoCifra(corpo, { somenteCorpo: true }).conteudo,
    texto_original: textoOriginal,
    fonte,
    ativo: true,
  }), [editandoId, titulo, cantor, tom, bpm, corpo, textoOriginal, fonte]);

  const salvar = async () => {
    if (!titulo.trim()) { setErro("Informe o título da cifra."); return; }
    if (!corpo.trim()) { setErro("A cifra está vazia."); return; }
    setSalvando(true);
    setErro("");
    const dados = {
      titulo: titulo.trim(),
      cantor: cantor.trim() || null,
      tom_original: tom.trim() || null,
      bpm: bpm.trim() ? Number(bpm) : null,
      conteudo: analisarTextoCifra(corpo, { somenteCorpo: true }).conteudo,
      texto_original: textoOriginal || corpo,
      fonte,
      ativo: true,
      updated_at: new Date().toISOString(),
    };
    const resposta = editandoId
      ? await supabase.from("cifras").update(dados).eq("id", editandoId).select("id").single()
      : await supabase.from("cifras").insert(dados).select("id").single();
    setSalvando(false);
    if (resposta.error) { setErro(resposta.error.message); return; }
    setMensagem(`Cifra "${dados.titulo}" salva. Agora libere para os alunos.`);
    setCifraLiberacao(resposta.data.id);
    setMostrarPrevia(false);
    setEditandoId(null);
    await carregar();
  };

  const editar = (cifra: Cifra) => {
    setEditandoId(cifra.id);
    setTitulo(cifra.titulo);
    setCantor(cifra.cantor || "");
    setTom(cifra.tom_original || "");
    setBpm(cifra.bpm ? String(cifra.bpm) : "");
    setCorpo(conteudoParaTexto(cifra.conteudo));
    setTextoOriginal(cifra.texto_original || "");
    setFonte(cifra.fonte);
    setAvisos([]);
    setMostrarPrevia(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const arquivar = (cifra: Cifra) => {
    setConfirmacao({ cifra, acao: cifra.ativo ? "arquivar" : "reativar" });
  };

  const excluir = (cifra: Cifra) => {
    setConfirmacao({ cifra, acao: "excluir" });
  };

  const confirmarAcao = async () => {
    if (!confirmacao) return;
    const { cifra, acao } = confirmacao;
    setExecutandoConfirmacao(true);
    const resposta = acao === "excluir"
      ? await supabase.from("cifras").delete().eq("id", cifra.id)
      : await supabase.from("cifras").update({ ativo: acao === "reativar", updated_at: new Date().toISOString() }).eq("id", cifra.id);
    setExecutandoConfirmacao(false);
    if (resposta.error) { setErro(resposta.error.message); return; }
    setConfirmacao(null);
    setMensagem(
      acao === "excluir"
        ? `Cifra "${cifra.titulo}" excluída.`
        : `Cifra "${cifra.titulo}" ${acao === "arquivar" ? "arquivada" : "reativada"}.`
    );
    await carregar();
  };

  const alternarLiberacao = async (alunoId: string) => {
    if (!cifraLiberacao) return;
    const liberada = liberacoes.some((l) => l.cifra_id === cifraLiberacao && l.aluno_id === alunoId);
    const resposta = liberada
      ? await supabase.from("cifra_liberacoes").delete().eq("cifra_id", cifraLiberacao).eq("aluno_id", alunoId)
      : await supabase.from("cifra_liberacoes").insert({ cifra_id: cifraLiberacao, aluno_id: alunoId });
    if (resposta.error) { setErro(resposta.error.message); return; }
    setMensagem(liberada ? "Liberação removida." : "Cifra liberada para o aluno.");
    await carregar();
  };

  return (
    <div className="space-y-6">
      {mensagem && <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-2xl p-3 text-sm font-bold flex gap-2"><Check className="w-5 h-5 shrink-0" />{mensagem}</div>}
      {erro && <div className="bg-red-50 border border-red-200 text-red-900 rounded-2xl p-3 text-sm font-bold flex gap-2"><X className="w-5 h-5 shrink-0" />{erro}</div>}

      <section className="bg-white rounded-3xl border border-slate-200 shadow-sm p-4 sm:p-6">
        <h2 className="font-black text-lg text-slate-900 flex items-center gap-2"><Music2 className="w-5 h-5 text-fuchsia-600" /> Importar cifra</h2>
        <p className="text-sm text-slate-500 mt-1">Cole o texto ou importe um PDF. Nada é salvo antes da prévia editável.</p>
        <textarea value={textoColado} onChange={(e) => setTextoColado(e.target.value)} rows={9} placeholder={"MARAVILHOSA GRACA Tom -A Bpm 142\nparte A\n| A | G#m | E | D |\nrefrao\n| A | E | D | F#m|"} className="w-full mt-4 border border-slate-300 rounded-2xl p-3 font-mono text-sm outline-none focus:ring-2 focus:ring-fuchsia-500" />
        <div className="flex flex-wrap gap-2 mt-3">
          <button type="button" onClick={() => prepararPrevia(textoColado, "texto")} disabled={!textoColado.trim()} className="px-4 py-2.5 rounded-xl bg-fuchsia-600 disabled:opacity-50 text-white text-sm font-black cursor-pointer">Montar prévia do texto</button>
          <label className="px-4 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-black cursor-pointer flex items-center gap-2">
            <FileUp className="w-4 h-4" /> {importando ? "Lendo PDF..." : "Importar PDF"}
            <input type="file" accept="application/pdf,.pdf" className="hidden" onChange={(e) => importarPdf(e.target.files?.[0])} />
          </label>
        </div>
      </section>

      {mostrarPrevia && (
        <section className="bg-white rounded-3xl border-2 border-fuchsia-200 shadow-sm p-4 sm:p-6 space-y-4">
          <h2 className="font-black text-lg text-slate-900">{editandoId ? "Editar cifra" : "Prévia da cifra"}</h2>
          {avisos.length > 0 && (
            <div className="bg-amber-50 border border-amber-200 text-amber-900 rounded-2xl p-3 text-sm">
              <p className="font-black">Confira estes trechos:</p>
              <ul className="list-disc pl-5">{avisos.map((aviso, i) => <li key={i}>{aviso}</li>)}</ul>
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <label className="text-xs font-black text-slate-600">Título<input value={titulo} onChange={(e) => setTitulo(e.target.value)} className="mt-1 w-full border border-slate-300 rounded-xl p-2.5 text-sm font-semibold" /></label>
            <label className="text-xs font-black text-slate-600">Cantor / artista<input value={cantor} onChange={(e) => setCantor(e.target.value)} className="mt-1 w-full border border-slate-300 rounded-xl p-2.5 text-sm font-semibold" /></label>
            <label className="text-xs font-black text-slate-600">Tom original<input value={tom} onChange={(e) => setTom(e.target.value)} placeholder="Ex.: A" className="mt-1 w-full border border-slate-300 rounded-xl p-2.5 text-sm font-semibold" /></label>
            <label className="text-xs font-black text-slate-600">BPM (opcional)<input value={bpm} onChange={(e) => setBpm(e.target.value.replace(/\D/g, ""))} placeholder="Em branco se não tiver" inputMode="numeric" className="mt-1 w-full border border-slate-300 rounded-xl p-2.5 text-sm font-semibold" /></label>
          </div>
          <label className="block text-xs font-black text-slate-600">Seções, compassos e letra
            <textarea value={corpo} onChange={(e) => setCorpo(e.target.value)} rows={12} className="mt-1 w-full border border-slate-300 rounded-2xl p-3 font-mono text-sm font-normal outline-none focus:ring-2 focus:ring-fuchsia-500" />
          </label>
          <CifraVisualizador cifra={cifraPrevia} />
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={salvar} disabled={salvando} className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 disabled:opacity-50 text-white text-sm font-black cursor-pointer"><Save className="w-4 h-4" />{salvando ? "Salvando..." : "Salvar cifra"}</button>
            <button type="button" onClick={() => setMostrarPrevia(false)} className="px-4 py-2.5 rounded-xl bg-slate-100 text-sm font-black cursor-pointer">Cancelar</button>
          </div>
        </section>
      )}

      <section className="bg-white rounded-3xl border border-slate-200 shadow-sm p-4 sm:p-6">
        <h2 className="font-black text-lg text-slate-900">Cifras cadastradas ({cifras.length})</h2>
        <div className="mt-4 space-y-3">
          {cifras.map((cifra) => (
            <div key={cifra.id} className={`flex flex-wrap items-center justify-between gap-3 border rounded-2xl p-3 ${cifra.ativo ? "border-slate-200" : "border-slate-200 bg-slate-50 opacity-70"}`}>
              <div>
                <p className="font-black text-slate-900">{cifra.titulo} {!cifra.ativo && <span className="text-xs text-slate-500">(arquivada)</span>}</p>
                <p className="text-xs font-semibold text-slate-500">{cifra.cantor || "Sem cantor"}{cifra.tom_original ? ` • Tom ${cifra.tom_original}` : ""}{cifra.bpm ? ` • BPM ${cifra.bpm}` : ""} • {liberacoes.filter((l) => l.cifra_id === cifra.id).length} liberação(ões)</p>
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={() => editar(cifra)} className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 cursor-pointer" title="Editar"><Pencil className="w-4 h-4" /></button>
                <button type="button" onClick={() => arquivar(cifra)} className="p-2.5 rounded-xl bg-amber-100 hover:bg-amber-200 cursor-pointer" title={cifra.ativo ? "Arquivar" : "Reativar"}><Archive className="w-4 h-4" /></button>
                <button type="button" onClick={() => excluir(cifra)} className="p-2.5 rounded-xl bg-red-100 hover:bg-red-200 text-red-700 cursor-pointer" title="Excluir"><Trash2 className="w-4 h-4" /></button>
              </div>
            </div>
          ))}
          {!cifras.length && <p className="text-sm text-slate-500 font-semibold">Nenhuma cifra cadastrada ainda.</p>}
        </div>
      </section>

      <section className="bg-white rounded-3xl border border-slate-200 shadow-sm p-4 sm:p-6">
        <h2 className="font-black text-lg text-slate-900">Liberar por aluno</h2>
        <select value={cifraLiberacao} onChange={(e) => setCifraLiberacao(e.target.value)} className="mt-3 w-full sm:w-auto border border-slate-300 rounded-xl p-2.5 text-sm font-bold bg-white">
          <option value="">Selecione a cifra</option>
          {cifras.filter((c) => c.ativo).map((c) => <option key={c.id} value={c.id}>{c.titulo}</option>)}
        </select>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 mt-4">
          {alunos.map((aluno) => {
            const liberada = liberacoes.some((l) => l.cifra_id === cifraLiberacao && l.aluno_id === aluno.id);
            return (
              <button key={aluno.id} type="button" disabled={!cifraLiberacao} onClick={() => alternarLiberacao(aluno.id)} className={`text-left rounded-2xl border-2 p-3 font-bold text-sm cursor-pointer disabled:opacity-50 ${liberada ? "bg-emerald-50 border-emerald-400 text-emerald-900" : "bg-white border-slate-200 text-slate-700"}`}>
                {liberada ? "✓ " : "○ "}{aluno.nome}{aluno.usuario ? ` (@${aluno.usuario})` : ""}
              </button>
            );
          })}
        </div>
      </section>

      {confirmacao && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-6">
            <h2 className="font-black text-lg text-slate-900">
              {confirmacao.acao === "excluir"
                ? "Excluir cifra?"
                : confirmacao.acao === "arquivar"
                ? "Arquivar cifra?"
                : "Reativar cifra?"}
            </h2>
            <p className="text-sm text-slate-600 mt-2">
              {confirmacao.acao === "excluir"
                ? `Excluir definitivamente a cifra "${confirmacao.cifra.titulo}" e suas liberações?`
                : `Deseja ${confirmacao.acao} a cifra "${confirmacao.cifra.titulo}"?`}
            </p>
            <div className="flex flex-wrap justify-end gap-2 mt-5">
              <button type="button" onClick={() => setConfirmacao(null)} disabled={executandoConfirmacao} className="px-4 py-2.5 rounded-xl bg-slate-100 disabled:opacity-50 text-sm font-black cursor-pointer">Cancelar</button>
              <button type="button" onClick={confirmarAcao} disabled={executandoConfirmacao} className={`px-4 py-2.5 rounded-xl disabled:opacity-50 text-white text-sm font-black cursor-pointer ${confirmacao.acao === "excluir" ? "bg-red-600" : "bg-amber-600"}`}>
                {executandoConfirmacao ? "Aguarde..." : `Sim, ${confirmacao.acao}`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
