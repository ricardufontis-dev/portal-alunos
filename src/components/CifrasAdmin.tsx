"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Archive, ArrowDown, ArrowUp, Check, FileUp, ListMusic, Music2, Pencil, Play, Plus, Save, Search, Trash2, X } from "lucide-react";
import { supabase } from "@/lib/supabase";
import {
  Cifra,
  Setlist,
  SetlistCifra,
  analisarTextoCifra,
  conteudoParaTexto,
  normalizarBusca,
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

export function CifrasAdmin({ alunos, podeExcluir = true }: { alunos: AlunoResumo[]; podeExcluir?: boolean }) {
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
  const [setlists, setSetlists] = useState<Setlist[]>([]);
  const [itensSetlist, setItensSetlist] = useState<SetlistCifra[]>([]);
  const [busca, setBusca] = useState("");
  const [setlistEditandoId, setSetlistEditandoId] = useState<string | null>(null);
  const [setlistNome, setSetlistNome] = useState("");
  const [setlistDestino, setSetlistDestino] = useState<"professor" | "aluno">("professor");
  const [setlistAlunoId, setSetlistAlunoId] = useState("");
  const [setlistSelecionadas, setSetlistSelecionadas] = useState<string[]>([]);
  const [salvandoSetlist, setSalvandoSetlist] = useState(false);
  const [setlistExcluindo, setSetlistExcluindo] = useState<Setlist | null>(null);
  const [liberacaoConfirmando, setLiberacaoConfirmando] = useState<{ aluno: AlunoResumo; cifra: Cifra; liberada: boolean } | null>(null);
  const [executandoLiberacao, setExecutandoLiberacao] = useState(false);
  const [palco, setPalco] = useState<{ nome: string; cifras: Cifra[]; indice: number } | null>(null);
  const carregamentoRef = useRef(0);
  const previaRef = useRef<HTMLElement | null>(null);
  const tituloRef = useRef<HTMLInputElement | null>(null);
  const corpoRef = useRef<HTMLTextAreaElement | null>(null);

  const carregar = useCallback(async () => {
    const sequencia = ++carregamentoRef.current;
    const [{ data: listaCifras, error: erroCifras }, { data: listaLiberacoes }, { data: listaSetlists }, { data: listaItens }] = await Promise.all([
      supabase.from("cifras").select("*").order("created_at", { ascending: false }),
      supabase.from("cifra_liberacoes").select("cifra_id, aluno_id"),
      supabase.from("setlists").select("*").order("updated_at", { ascending: false }),
      supabase.from("setlist_cifras").select("setlist_id, cifra_id, ordem").order("ordem", { ascending: true }),
    ]);
    // Uma leitura antiga não pode sobrescrever uma lista mais nova.
    if (sequencia !== carregamentoRef.current) return;
    if (erroCifras) { setErro(erroCifras.message); return; }
    const lista = (listaCifras as Cifra[]) || [];
    setCifras(lista);
    setLiberacoes((listaLiberacoes as Liberacao[]) || []);
    setSetlists((listaSetlists as Setlist[]) || []);
    setItensSetlist((listaItens as SetlistCifra[]) || []);
    // Liberação individual exige escolha explícita da cifra no seletor abaixo.
    setCifraLiberacao((atual) => lista.some((c) => c.id === atual && c.ativo) ? atual : "");
  }, []);

  useEffect(() => { carregar(); }, [carregar]);

  // Item 5: NOVA/editar rola ate os campos e foca o titulo, sem rolar na mao.
  useEffect(() => {
    if (!mostrarPrevia) return;
    const id = window.requestAnimationFrame(() => {
      previaRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      tituloRef.current?.focus({ preventScroll: true });
    });
    return () => window.cancelAnimationFrame(id);
  }, [mostrarPrevia, editandoId]);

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
      ? await supabase.from("cifras").update(dados).eq("id", editandoId).select("*").single()
      : await supabase.from("cifras").insert(dados).select("*").single();
    setSalvando(false);
    if (resposta.error || !resposta.data) { setErro(resposta.error?.message || "Não consegui salvar a cifra."); return; }
    const cifraSalva = resposta.data as Cifra;
    // Atualiza a lista com a linha retornada pelo banco antes da releitura,
    // para a primeira cifra não continuar aparecendo como 0 até o reload.
    carregamentoRef.current += 1;
    setCifras((atuais) => [cifraSalva, ...atuais.filter((c) => c.id !== cifraSalva.id)]);
    const textoConfirmacao = editandoId
      ? `✓ Cifra "${dados.titulo}" atualizada com sucesso.`
      : `✓ Cifra "${dados.titulo}" inserida com sucesso, sem liberação para alunos. Para liberar, escolha a cifra em Liberar por aluno.`;
    setMensagem(textoConfirmacao);
    setCifraLiberacao("");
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
    setAvisos(analisarTextoCifra(conteudoParaTexto(cifra.conteudo), { somenteCorpo: true }).avisos);
    setMostrarPrevia(true);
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

  const pedirAlternarLiberacao = (aluno: AlunoResumo) => {
    const cifra = cifras.find((c) => c.id === cifraLiberacao && c.ativo);
    if (!cifra) return;
    const liberada = liberacoes.some((l) => l.cifra_id === cifra.id && l.aluno_id === aluno.id);
    setLiberacaoConfirmando({ aluno, cifra, liberada });
  };

  const confirmarLiberacao = async () => {
    if (!liberacaoConfirmando) return;
    const { aluno, cifra, liberada } = liberacaoConfirmando;
    setExecutandoLiberacao(true);
    const resposta = liberada
      ? await supabase.from("cifra_liberacoes").delete().eq("cifra_id", cifra.id).eq("aluno_id", aluno.id)
      : await supabase.from("cifra_liberacoes").insert({ cifra_id: cifra.id, aluno_id: aluno.id });
    setExecutandoLiberacao(false);
    if (resposta.error) { setErro(resposta.error.message); return; }
    setLiberacaoConfirmando(null);
    setMensagem(liberada ? "Liberação removida." : "Cifra liberada para o aluno.");
    await carregar();
  };

  const cifrasFiltradas = useMemo(() => {
    const termo = normalizarBusca(busca);
    if (!termo) return cifras;
    return cifras.filter((cifra) => normalizarBusca(`${cifra.titulo} ${cifra.cantor || ""}`).includes(termo));
  }, [busca, cifras]);

  const cifrasDaSetlist = (setlistId: string): Cifra[] => itensSetlist
    .filter((item) => item.setlist_id === setlistId)
    .sort((a, b) => a.ordem - b.ordem)
    .map((item) => cifras.find((cifra) => cifra.id === item.cifra_id))
    .filter((cifra): cifra is Cifra => Boolean(cifra));

  const novaSetlist = () => {
    setSetlistEditandoId(null);
    setSetlistNome("");
    setSetlistDestino("professor");
    setSetlistAlunoId("");
    setSetlistSelecionadas([]);
    setErro("");
  };

  const editarSetlist = (setlist: Setlist) => {
    setSetlistEditandoId(setlist.id);
    setSetlistNome(setlist.nome);
    setSetlistDestino(setlist.destino);
    setSetlistAlunoId(setlist.aluno_id || "");
    setSetlistSelecionadas(cifrasDaSetlist(setlist.id).map((cifra) => cifra.id));
    setErro("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const alternarSelecionada = (cifraId: string) => {
    setSetlistSelecionadas((atuais) => atuais.includes(cifraId)
      ? atuais.filter((id) => id !== cifraId)
      : [...atuais, cifraId]);
  };

  const moverSelecionada = (indice: number, direcao: -1 | 1) => {
    setSetlistSelecionadas((atuais) => {
      const destino = indice + direcao;
      if (destino < 0 || destino >= atuais.length) return atuais;
      const copia = [...atuais];
      [copia[indice], copia[destino]] = [copia[destino], copia[indice]];
      return copia;
    });
  };

  const salvarSetlist = async () => {
    if (!setlistNome.trim()) { setErro("Informe o nome da setlist."); return; }
    if (!setlistSelecionadas.length) { setErro("Selecione pelo menos uma música para a setlist."); return; }
    if (setlistDestino === "aluno" && !setlistAlunoId) { setErro("Selecione o aluno que receberá esta setlist."); return; }
    setSalvandoSetlist(true);
    setErro("");
    const dados = {
      nome: setlistNome.trim(),
      destino: setlistDestino,
      aluno_id: setlistDestino === "aluno" ? setlistAlunoId : null,
      ativo: true,
      updated_at: new Date().toISOString(),
    };
    const resposta = setlistEditandoId
      ? await supabase.from("setlists").update(dados).eq("id", setlistEditandoId).select("id").single()
      : await supabase.from("setlists").insert(dados).select("*").single();
    if (resposta.error || !resposta.data) {
      setSalvandoSetlist(false);
      setErro(resposta.error?.message || "Não consegui salvar a setlist.");
      return;
    }
    const setlistId = resposta.data.id as string;
    const remocao = await supabase.from("setlist_cifras").delete().eq("setlist_id", setlistId);
    if (remocao.error) { setSalvandoSetlist(false); setErro(remocao.error.message); return; }
    const insercao = await supabase.from("setlist_cifras").insert(
      setlistSelecionadas.map((cifraId, indice) => ({ setlist_id: setlistId, cifra_id: cifraId, ordem: indice + 1 }))
    );
    setSalvandoSetlist(false);
    if (insercao.error) { setErro(insercao.error.message); return; }
    setMensagem(`Setlist "${dados.nome}" salva com ${setlistSelecionadas.length} música(s).`);
    novaSetlist();
    await carregar();
  };

  const excluirSetlist = async () => {
    if (!setlistExcluindo) return;
    const { error } = await supabase.from("setlists").delete().eq("id", setlistExcluindo.id);
    if (error) { setErro(error.message); return; }
    setMensagem(`Setlist "${setlistExcluindo.nome}" excluída.`);
    setSetlistExcluindo(null);
    if (setlistEditandoId === setlistExcluindo.id) novaSetlist();
    await carregar();
  };

  const abrirPalcoSetlist = (setlist: Setlist) => {
    const lista = cifrasDaSetlist(setlist.id).filter((cifra) => cifra.ativo);
    if (lista.length) setPalco({ nome: setlist.nome, cifras: lista, indice: 0 });
  };


  return (
    <div className="space-y-6">
      {mensagem && <div role="status" className="bg-emerald-50 border border-emerald-300 text-emerald-900 rounded-2xl p-3 text-sm font-bold flex items-center gap-2"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white"><Check className="w-4 h-4" /></span>{mensagem}</div>}
      {erro && <div className="bg-red-50 border border-red-200 text-red-900 rounded-2xl p-3 text-sm font-bold flex gap-2"><X className="w-5 h-5 shrink-0" />{erro}</div>}


      <section className="overflow-hidden rounded-3xl border border-amber-200 bg-[#fffdf8] shadow-sm">
        <div className="border-b border-amber-100 px-4 py-5 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[11px] font-black uppercase tracking-[0.2em] text-amber-700">Caderno Digital</p>
              <h2 className="mt-1 text-2xl font-black text-indigo-950">Repertório</h2>
              <p className="mt-1 text-sm font-semibold text-slate-600">Pesquise na base, monte setlists e abra no modo palco.</p>
            </div>
            <label className="relative w-full sm:w-96">
              <span className="sr-only">Pesquisar cifra pelo nome da música ou cantor</span>
              <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
              <input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Pesquisar música ou cantor..." className="min-h-12 w-full rounded-2xl border border-slate-300 bg-white py-3 pl-12 pr-4 text-base font-semibold focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-500" />
            </label>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-0 lg:grid-cols-[280px_1fr_340px]">
          <aside className="border-b border-slate-200 p-4 sm:p-5 lg:border-b-0 lg:border-r">
            <div className="flex items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 text-sm font-black uppercase tracking-wider text-indigo-950"><ListMusic className="h-4 w-4" /> Minhas setlists</h3>
              <button type="button" onClick={novaSetlist} className="flex min-h-10 items-center gap-1 rounded-xl bg-indigo-700 px-3 text-xs font-black text-white cursor-pointer focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-500"><Plus className="h-4 w-4" /> Nova</button>
            </div>
            <div className="mt-3 space-y-2">
              {setlists.map((setlist) => {
                const lista = cifrasDaSetlist(setlist.id);
                const aluno = alunos.find((a) => a.id === setlist.aluno_id);
                return (
                  <div key={setlist.id} className={`rounded-2xl border p-3 ${setlistEditandoId === setlist.id ? "border-indigo-500 bg-indigo-50" : "border-slate-200 bg-white"}`}>
                    <p className="truncate font-black text-slate-950">{setlist.nome}</p>
                    <p className="mt-0.5 text-xs font-bold text-slate-600">{lista.length} música{lista.length === 1 ? "" : "s"} • {setlist.destino === "professor" ? "Para mim ao vivo" : `Para ${aluno?.nome || "aluno"}`}</p>
                    <div className="mt-3 flex gap-1.5">
                      <button type="button" disabled={!lista.length} onClick={() => abrirPalcoSetlist(setlist)} className="flex min-h-10 flex-1 items-center justify-center gap-1 rounded-xl bg-indigo-700 px-2 text-xs font-black text-white disabled:opacity-50 cursor-pointer"><Play className="h-4 w-4" /> Palco</button>
                      <button type="button" onClick={() => editarSetlist(setlist)} aria-label={`Editar setlist ${setlist.nome}`} className="min-h-10 rounded-xl bg-slate-100 px-3 cursor-pointer"><Pencil className="h-4 w-4" /></button>
                      <button type="button" hidden={!podeExcluir} onClick={() => setSetlistExcluindo(setlist)} aria-label={`Excluir setlist ${setlist.nome}`} className="min-h-10 rounded-xl bg-red-100 px-3 text-red-700 cursor-pointer"><Trash2 className="h-4 w-4" /></button>
                    </div>
                  </div>
                );
              })}
              {!setlists.length && <p className="rounded-2xl bg-white p-4 text-sm font-semibold text-slate-600">Nenhuma setlist criada ainda.</p>}
            </div>
          </aside>

          <div className="border-b border-slate-200 p-4 sm:p-5 lg:border-b-0 lg:border-r">
            <h3 className="text-sm font-black uppercase tracking-wider text-indigo-950">Base de cifras</h3>
            <p className="mt-1 text-xs font-bold text-slate-500">Marque as músicas na ordem desejada.</p>
            <div className="mt-3 space-y-2">
              {cifrasFiltradas.filter((cifra) => cifra.ativo).map((cifra) => {
                const indice = setlistSelecionadas.indexOf(cifra.id);
                const selecionada = indice >= 0;
                return (
                  <div key={cifra.id} className={`flex min-h-16 items-center gap-3 rounded-2xl border p-3 ${selecionada ? "border-indigo-500 bg-indigo-50" : "border-slate-200 bg-white"}`}>
                    <button type="button" onClick={() => alternarSelecionada(cifra.id)} aria-pressed={selecionada} aria-label={`${selecionada ? "Remover" : "Adicionar"} ${cifra.titulo} da setlist`} className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 text-sm font-black cursor-pointer focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-500 ${selecionada ? "border-indigo-700 bg-indigo-700 text-white" : "border-slate-300 bg-white text-transparent"}`}>{selecionada ? indice + 1 : "✓"}</button>
                    <button type="button" onClick={() => alternarSelecionada(cifra.id)} className="min-w-0 flex-1 text-left cursor-pointer">
                      <span className="block truncate font-black text-slate-950">{cifra.titulo}</span>
                      <span className="block truncate text-xs font-bold text-slate-600">{cifra.cantor || "Sem cantor"}{cifra.tom_original ? ` • Tom ${cifra.tom_original}` : ""}{cifra.bpm ? ` • BPM ${cifra.bpm}` : ""}</span>
                    </button>
                    <button type="button" onClick={() => setPalco({ nome: cifra.titulo, cifras: [cifra], indice: 0 })} aria-label={`Abrir ${cifra.titulo} no palco`} className="min-h-10 rounded-xl bg-amber-100 px-3 text-xs font-black text-amber-900 cursor-pointer">Palco</button>
                  </div>
                );
              })}
              {!cifrasFiltradas.some((cifra) => cifra.ativo) && <p className="rounded-2xl bg-white p-4 text-sm font-semibold text-slate-600">Nenhuma cifra ativa encontrada{busca ? ` para “${busca}”` : ""}. Importe uma cifra abaixo.</p>}
            </div>
          </div>

          <aside className="bg-white p-4 sm:p-5">
            <h3 className="text-lg font-black text-indigo-950">{setlistEditandoId ? "Editar setlist" : "Criar setlist"}</h3>
            <label className="mt-4 block text-xs font-black text-slate-600">Nome da setlist
              <input value={setlistNome} onChange={(e) => setSetlistNome(e.target.value)} placeholder="Ex.: Culto de Domingo" className="mt-1 min-h-12 w-full rounded-xl border border-slate-300 p-3 text-sm font-semibold focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-500" />
            </label>
            <div className="mt-4">
              <p className="text-xs font-black text-slate-600">Músicas selecionadas ({setlistSelecionadas.length})</p>
              <div className="mt-2 space-y-2">
                {setlistSelecionadas.map((cifraId, indice) => {
                  const cifra = cifras.find((c) => c.id === cifraId);
                  if (!cifra) return null;
                  return (
                    <div key={cifraId} className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-[#fffdf8] p-2.5">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-700 text-xs font-black text-white">{indice + 1}</span>
                      <span className="min-w-0 flex-1"><span className="block truncate text-sm font-black">{cifra.titulo}</span><span className="text-xs font-bold text-slate-500">{cifra.tom_original ? `Tom ${cifra.tom_original}` : "Sem tom"}{cifra.bpm ? ` • BPM ${cifra.bpm}` : ""}</span></span>
                      <button type="button" disabled={indice === 0} onClick={() => moverSelecionada(indice, -1)} aria-label={`Subir ${cifra.titulo}`} className="min-h-10 rounded-lg bg-slate-100 px-2 disabled:opacity-40 cursor-pointer"><ArrowUp className="h-4 w-4" /></button>
                      <button type="button" disabled={indice === setlistSelecionadas.length - 1} onClick={() => moverSelecionada(indice, 1)} aria-label={`Descer ${cifra.titulo}`} className="min-h-10 rounded-lg bg-slate-100 px-2 disabled:opacity-40 cursor-pointer"><ArrowDown className="h-4 w-4" /></button>
                      <button type="button" onClick={() => alternarSelecionada(cifraId)} aria-label={`Remover ${cifra.titulo}`} className="min-h-10 rounded-lg bg-red-100 px-2 text-red-700 cursor-pointer"><X className="h-4 w-4" /></button>
                    </div>
                  );
                })}
                {!setlistSelecionadas.length && <p className="rounded-2xl bg-slate-50 p-4 text-sm font-semibold text-slate-600">Selecione músicas na base ao lado.</p>}
              </div>
            </div>
            <fieldset className="mt-4">
              <legend className="text-xs font-black text-slate-600">Destino</legend>
              <div className="mt-2 space-y-2">
                <label className={`flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl border-2 p-3 ${setlistDestino === "professor" ? "border-indigo-600 bg-indigo-50" : "border-slate-200"}`}>
                  <input type="radio" name="destino-setlist" checked={setlistDestino === "professor"} onChange={() => setSetlistDestino("professor")} className="h-5 w-5 accent-indigo-700" />
                  <span><span className="block text-sm font-black">Para mim ao vivo</span><span className="text-xs font-semibold text-slate-600">Setlist pessoal do professor</span></span>
                </label>
                <label className={`flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl border-2 p-3 ${setlistDestino === "aluno" ? "border-indigo-600 bg-indigo-50" : "border-slate-200"}`}>
                  <input type="radio" name="destino-setlist" checked={setlistDestino === "aluno"} onChange={() => setSetlistDestino("aluno")} className="h-5 w-5 accent-indigo-700" />
                  <span><span className="block text-sm font-black">Para um aluno</span><span className="text-xs font-semibold text-slate-600">Somente esse aluno verá a setlist</span></span>
                </label>
              </div>
              {setlistDestino === "aluno" && (
                <select value={setlistAlunoId} onChange={(e) => setSetlistAlunoId(e.target.value)} aria-label="Aluno que receberá a setlist" className="mt-2 min-h-12 w-full rounded-xl border border-slate-300 bg-white p-3 text-sm font-bold focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-500">
                  <option value="">Selecione o aluno</option>
                  {alunos.map((aluno) => <option key={aluno.id} value={aluno.id}>{aluno.nome}{aluno.usuario ? ` (@${aluno.usuario})` : ""}</option>)}
                </select>
              )}
            </fieldset>
            <button type="button" onClick={salvarSetlist} disabled={salvandoSetlist} className="mt-4 flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-indigo-700 px-4 text-sm font-black text-white disabled:opacity-50 cursor-pointer focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-500"><Save className="h-4 w-4" />{salvandoSetlist ? "Salvando..." : "Salvar setlist"}</button>
            {setlistEditandoId && <button type="button" onClick={novaSetlist} className="mt-2 min-h-11 w-full rounded-2xl bg-slate-100 text-sm font-black cursor-pointer">Cancelar edição</button>}
          </aside>
        </div>
      </section>

      <section className="scroll-mt-24 bg-white rounded-3xl border border-slate-200 shadow-sm p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-black text-lg text-slate-900 flex items-center gap-2"><Music2 className="w-5 h-5 text-indigo-700" /> Importar cifra</h2>
          <button type="button" onClick={() => { prepararPrevia("", "texto"); window.setTimeout(() => { previaRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }); tituloRef.current?.focus({ preventScroll: true }); }, 50); }} className="flex min-h-10 items-center gap-1 rounded-xl bg-indigo-700 px-3 text-xs font-black text-white cursor-pointer"><Plus className="h-4 w-4" /> Nova cifra</button>
        </div>
        <p className="text-sm text-slate-500 mt-1">Cole o texto ou importe um PDF. Nada é salvo antes da prévia editável.</p>
        <textarea value={textoColado} onChange={(e) => setTextoColado(e.target.value)} rows={9} placeholder={"MARAVILHOSA GRACA Tom -A Bpm 142\nparte A\n| A | G#m | E | D |\nrefrao\n| A | E | D | F#m|"} className="w-full mt-4 border border-slate-300 rounded-2xl p-3 font-mono text-sm outline-none focus:ring-2 focus:ring-indigo-500" />
        <div className="flex flex-wrap gap-2 mt-3">
          <button type="button" onClick={() => prepararPrevia(textoColado, "texto")} disabled={!textoColado.trim()} className="px-4 py-2.5 rounded-xl bg-indigo-700 disabled:opacity-50 text-white text-sm font-black cursor-pointer">Montar prévia do texto</button>
          <label className="px-4 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-black cursor-pointer flex items-center gap-2">
            <FileUp className="w-4 h-4" /> {importando ? "Lendo PDF..." : "Importar PDF"}
            <input type="file" accept="application/pdf,.pdf" className="hidden" onChange={(e) => importarPdf(e.target.files?.[0])} />
          </label>
        </div>
      </section>

      {mostrarPrevia && (
        <section ref={previaRef} className="scroll-mt-24 bg-white rounded-3xl border-2 border-indigo-200 shadow-sm p-4 sm:p-6 space-y-4">
          <h2 className="font-black text-lg text-slate-900">{editandoId ? "Editar cifra" : "Nova cifra — confira e salve"}</h2>
          <p className="text-sm font-semibold text-slate-500">Edite os campos abaixo; a prévia de como a cifra vai ficar está logo depois do texto. Trechos não reconhecidos aparecem junto do editor e podem ser corrigidos ali — ou ignorados, a cifra salva mesmo assim.</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <label className="text-xs font-black text-slate-600">Título<input ref={tituloRef} value={titulo} onChange={(e) => setTitulo(e.target.value)} className="mt-1 w-full border border-slate-300 rounded-xl p-2.5 text-sm font-semibold" /></label>
            <label className="text-xs font-black text-slate-600">Cantor / artista<input value={cantor} onChange={(e) => setCantor(e.target.value)} className="mt-1 w-full border border-slate-300 rounded-xl p-2.5 text-sm font-semibold" /></label>
            <label className="text-xs font-black text-slate-600">Tom original<input value={tom} onChange={(e) => setTom(e.target.value)} placeholder="Ex.: A" className="mt-1 w-full border border-slate-300 rounded-xl p-2.5 text-sm font-semibold" /></label>
            <label className="text-xs font-black text-slate-600">BPM (opcional)<input value={bpm} onChange={(e) => setBpm(e.target.value.replace(/\D/g, ""))} placeholder="Em branco se não tiver" inputMode="numeric" className="mt-1 w-full border border-slate-300 rounded-xl p-2.5 text-sm font-semibold" /></label>
          </div>
          <div>
            <label className="block text-xs font-black text-slate-600">Seções, compassos e letra
              <textarea ref={corpoRef} value={corpo} onChange={(e) => { setCorpo(e.target.value); setAvisos(analisarTextoCifra(e.target.value, { somenteCorpo: true }).avisos); }} rows={12} className="mt-1 w-full border border-slate-300 rounded-2xl p-3 font-mono text-sm font-normal outline-none focus:ring-2 focus:ring-indigo-500" />
            </label>
            {avisos.length > 0 && (
              <div className="mt-2 space-y-1.5" aria-label="Trechos para conferir">
                {avisos.map((aviso, i) => {
                  const trecho = aviso.match(/"([^"]+)"/)?.[1];
                  return (
                    <button key={i} type="button"
                      onClick={() => {
                        const area = corpoRef.current;
                        if (!area || !trecho) return;
                        const pos = area.value.indexOf(trecho);
                        area.focus();
                        if (pos >= 0) area.setSelectionRange(pos, pos + trecho.length);
                      }}
                      className="block w-full rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-left text-xs font-bold text-amber-900 cursor-pointer hover:bg-amber-100">
                      ⚠ {aviso} <span className="underline">Toque para editar o trecho.</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
          <div>
            <p className="mb-2 text-xs font-black uppercase tracking-wider text-slate-500">Prévia — como vai ficar</p>
            <CifraVisualizador cifra={cifraPrevia} modo="compacto" />
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={salvar} disabled={salvando} className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 disabled:opacity-50 text-white text-sm font-black cursor-pointer"><Save className="w-4 h-4" />{salvando ? "Salvando..." : "Salvar cifra"}</button>
            <button type="button" onClick={() => setMostrarPrevia(false)} className="px-4 py-2.5 rounded-xl bg-slate-100 text-sm font-black cursor-pointer">Cancelar</button>
          </div>
        </section>
      )}

      <section className="bg-white rounded-3xl border border-slate-200 shadow-sm p-4 sm:p-6">
        <h2 className="font-black text-lg text-slate-900">Cifras cadastradas ({cifrasFiltradas.length}{busca ? ` de ${cifras.length}` : ""})</h2>
        <div className="mt-4 space-y-3">
          {cifrasFiltradas.map((cifra) => (
            <div key={cifra.id} className={`flex flex-wrap items-center justify-between gap-3 border rounded-2xl p-3 ${cifra.ativo ? "border-slate-200" : "border-slate-200 bg-slate-50 opacity-70"}`}>
              <div>
                <p className="font-black text-slate-900">{cifra.titulo} {!cifra.ativo && <span className="text-xs text-slate-500">(arquivada)</span>}</p>
                <p className="text-xs font-semibold text-slate-500">{cifra.cantor || "Sem cantor"}{cifra.tom_original ? ` • Tom ${cifra.tom_original}` : ""}{cifra.bpm ? ` • BPM ${cifra.bpm}` : ""} • {liberacoes.filter((l) => l.cifra_id === cifra.id).length} liberação(ões)</p>
              </div>
              <div className="flex gap-2">
                {cifra.ativo && <button type="button" onClick={() => setPalco({ nome: cifra.titulo, cifras: [cifra], indice: 0 })} className="flex min-h-10 items-center gap-1 rounded-xl bg-indigo-700 px-3 text-xs font-black text-white cursor-pointer"><Play className="h-4 w-4" /> Palco</button>}
                <button type="button" onClick={() => editar(cifra)} className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 cursor-pointer" title="Editar"><Pencil className="w-4 h-4" /></button>
                <button type="button" onClick={() => arquivar(cifra)} className="p-2.5 rounded-xl bg-amber-100 hover:bg-amber-200 cursor-pointer" title={cifra.ativo ? "Arquivar" : "Reativar"}><Archive className="w-4 h-4" /></button>
                <button type="button" hidden={!podeExcluir} onClick={() => excluir(cifra)} className="p-2.5 rounded-xl bg-red-100 hover:bg-red-200 text-red-700 cursor-pointer" title="Excluir"><Trash2 className="w-4 h-4" /></button>
              </div>
            </div>
          ))}
          {!cifrasFiltradas.length && <p className="text-sm text-slate-500 font-semibold">{busca ? `Nenhuma cifra encontrada para “${busca}”.` : "Nenhuma cifra encontrada ainda."}</p>}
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
              <button key={aluno.id} type="button" disabled={!cifraLiberacao} onClick={() => pedirAlternarLiberacao(aluno)} aria-pressed={liberada} aria-label={`${liberada ? "Remover liberação de" : "Liberar"} ${cifras.find((c) => c.id === cifraLiberacao)?.titulo || "cifra selecionada"} para ${aluno.nome}`} className={`text-left rounded-2xl border-2 p-3 font-bold text-sm cursor-pointer disabled:opacity-50 ${liberada ? "bg-emerald-50 border-emerald-400 text-emerald-900" : "bg-white border-slate-200 text-slate-700"}`}>
                {liberada ? "✓ " : "○ "}{aluno.nome}{aluno.usuario ? ` (@${aluno.usuario})` : ""}
              </button>
            );
          })}
        </div>
      </section>


      {liberacaoConfirmando && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-6" role="dialog" aria-modal="true" aria-label={liberacaoConfirmando.liberada ? "Remover liberação?" : "Liberar cifra?"}>
            <h2 className="font-black text-lg text-slate-900">{liberacaoConfirmando.liberada ? "Remover liberação?" : "Liberar cifra?"}</h2>
            <p className="text-sm text-slate-600 mt-2">
              {liberacaoConfirmando.liberada
                ? `Remover o acesso de ${liberacaoConfirmando.aluno.nome} à cifra "${liberacaoConfirmando.cifra.titulo}"?`
                : `Liberar a cifra "${liberacaoConfirmando.cifra.titulo}" somente para ${liberacaoConfirmando.aluno.nome}?`}
            </p>
            <div className="flex flex-wrap justify-end gap-2 mt-5">
              <button type="button" onClick={() => setLiberacaoConfirmando(null)} disabled={executandoLiberacao} className="min-h-11 px-4 rounded-xl bg-slate-100 disabled:opacity-50 text-sm font-black cursor-pointer">Cancelar</button>
              <button type="button" onClick={confirmarLiberacao} disabled={executandoLiberacao} className="min-h-11 px-4 rounded-xl bg-emerald-600 disabled:opacity-50 text-white text-sm font-black cursor-pointer">
                {executandoLiberacao ? "Aguarde..." : liberacaoConfirmando.liberada ? "Sim, remover" : "Sim, liberar"}
              </button>
            </div>
          </div>
        </div>
      )}

      {setlistExcluindo && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-6">
            <h2 className="font-black text-lg text-slate-900">Excluir setlist?</h2>
            <p className="text-sm text-slate-600 mt-2">Excluir a setlist “{setlistExcluindo.nome}”? As cifras continuam no Repertório.</p>
            <div className="flex flex-wrap justify-end gap-2 mt-5">
              <button type="button" onClick={() => setSetlistExcluindo(null)} className="min-h-11 px-4 rounded-xl bg-slate-100 text-sm font-black cursor-pointer">Cancelar</button>
              <button type="button" onClick={excluirSetlist} className="min-h-11 px-4 rounded-xl bg-red-600 text-white text-sm font-black cursor-pointer">Sim, excluir</button>
            </div>
          </div>
        </div>
      )}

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
