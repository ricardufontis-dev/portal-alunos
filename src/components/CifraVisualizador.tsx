"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Gauge,
  Maximize,
  Minimize,
  Minus,
  Moon,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Sun,
} from "lucide-react";
import {
  Cifra,
  TONS_DISPONIVEIS,
  semitonsEntreTons,
  tomPrefereBemol,
  transporConteudo,
  transporTom,
} from "@/lib/cifras";

type ModoVisualizador = "palco" | "compacto";

export interface PalcoSetlist {
  nome: string;
  cifras: Cifra[];
  indice: number;
  onSelecionar: (indice: number) => void;
}

interface CifraVisualizadorProps {
  cifra: Cifra;
  modo?: ModoVisualizador;
  onFechar?: () => void;
  setlist?: PalcoSetlist;
}

export function CifraVisualizador({
  cifra,
  modo = "compacto",
  onFechar,
  setlist,
}: CifraVisualizadorProps) {
  const palco = modo === "palco";
  const [semitons, setSemitons] = useState(0);
  const [fonte, setFonte] = useState(palco ? 24 : 17);
  const [temaEscuro, setTemaEscuro] = useState(false);
  const [rolando, setRolando] = useState(false);
  const [velocidade, setVelocidade] = useState(3);
  const [telaCheia, setTelaCheia] = useState(false);
  const [montado, setMontado] = useState(false);
  const raizRef = useRef<HTMLDivElement | null>(null);
  const rolagemRef = useRef<HTMLDivElement | null>(null);
  const secoesRef = useRef<(HTMLElement | null)[]>([]);

  const menor = (cifra.tom_original || "").endsWith("m");
  const tomSemPreferencia = transporTom(cifra.tom_original, semitons);
  const tomAtual = transporTom(
    cifra.tom_original,
    semitons,
    tomPrefereBemol(tomSemPreferencia)
  );
  const conteudo = useMemo(
    () => transporConteudo(cifra.conteudo, semitons, tomPrefereBemol(tomAtual)),
    [cifra.conteudo, semitons, tomAtual]
  );

  useEffect(() => {
    setMontado(true);
  }, []);

  useEffect(() => {
    setSemitons(0);
    setRolando(false);
    rolagemRef.current?.scrollTo({ top: 0 });
  }, [cifra.id]);

  useEffect(() => {
    if (!palco) return;
    const overflowAnterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const aoTeclar = (evento: KeyboardEvent) => {
      if (evento.key === "Escape") onFechar?.();
      if (evento.key === " ") {
        evento.preventDefault();
        setRolando((atual) => !atual);
      }
    };
    window.addEventListener("keydown", aoTeclar);
    return () => {
      document.body.style.overflow = overflowAnterior;
      window.removeEventListener("keydown", aoTeclar);
    };
  }, [palco, onFechar]);

  useEffect(() => {
    const atualizar = () => setTelaCheia(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", atualizar);
    return () => document.removeEventListener("fullscreenchange", atualizar);
  }, []);

  useEffect(() => {
    if (!rolando) return;
    let quadro = 0;
    let ultimo = performance.now();
    const passo = (agora: number) => {
      const decorrido = agora - ultimo;
      ultimo = agora;
      const area = rolagemRef.current;
      if (area) {
        area.scrollTop += (velocidade * decorrido) / 90;
        if (area.scrollTop + area.clientHeight >= area.scrollHeight - 2) {
          setRolando(false);
          return;
        }
      }
      quadro = requestAnimationFrame(passo);
    };
    quadro = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(quadro);
  }, [rolando, velocidade]);

  const escolherTom = (destino: string) => {
    if (!cifra.tom_original) return;
    setSemitons(semitonsEntreTons(cifra.tom_original, destino));
  };

  const alternarTelaCheia = async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await raizRef.current?.requestFullscreen();
      }
    } catch {
      // Alguns navegadores móveis não liberam tela cheia; o modo palco continua aberto.
    }
  };

  const irParaSecao = (indice: number) => {
    setRolando(false);
    secoesRef.current[indice]?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const escuro = temaEscuro;
  const classes = {
    raiz: palco
      ? `fixed inset-0 z-[80] flex flex-col ${escuro ? "bg-[#070812] text-white" : "bg-[#faf7f0] text-slate-950"}`
      : `overflow-hidden rounded-3xl border shadow-sm ${escuro ? "border-slate-800 bg-[#0b0d1d] text-white" : "border-slate-200 bg-white text-slate-950"}`,
    cabecalho: escuro
      ? "border-white/10 bg-[#0b0d1d]/95"
      : "border-slate-200 bg-white/95",
    secundario: escuro ? "text-slate-300" : "text-slate-600",
    botao: escuro
      ? "bg-white/10 text-white hover:bg-white/20 focus-visible:ring-amber-300"
      : "bg-slate-100 text-slate-900 hover:bg-slate-200 focus-visible:ring-indigo-500",
    destaque: "bg-amber-400 text-slate-950 hover:bg-amber-300 focus-visible:ring-amber-200",
    chip: escuro
      ? "border-white/15 bg-white/10 text-white hover:bg-white/20 focus-visible:ring-amber-300"
      : "border-slate-300 bg-white text-slate-800 hover:bg-slate-100 focus-visible:ring-indigo-500",
    compasso: escuro
      ? "border-fuchsia-300/25 bg-white/[0.07] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
      : "border-indigo-200 bg-indigo-50/70 text-slate-950",
    secao: escuro ? "text-amber-300" : "text-indigo-700",
    acordeLetra: escuro ? "text-amber-300" : "text-indigo-700",
    barra: escuro
      ? "border-white/10 bg-[#0b0d1d]/97"
      : "border-slate-200 bg-white/97",
  };

  const botaoBase =
    "inline-flex min-h-12 min-w-12 items-center justify-center gap-2 rounded-2xl px-3 text-sm font-black transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-4 disabled:opacity-50";

  const visualizador = (
    <div ref={raizRef} className={classes.raiz} role={palco ? "dialog" : undefined} aria-modal={palco || undefined} aria-label={palco ? `Modo palco: ${cifra.titulo}` : undefined}>
      <header className={`shrink-0 border-b backdrop-blur ${classes.cabecalho}`}>
        <div className={`mx-auto flex w-full items-start gap-3 px-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-6 ${palco ? "max-w-7xl" : ""}`}>
          {palco && onFechar && (
            <button
              type="button"
              onClick={onFechar}
              aria-label="Voltar às cifras"
              className={`${botaoBase} ${classes.botao} shrink-0`}
            >
              <ArrowLeft className="h-5 w-5" />
              <span className="hidden sm:inline">Voltar</span>
            </button>
          )}

          <div className="min-w-0 flex-1">
            <p className={`text-[11px] font-black uppercase tracking-[0.22em] ${escuro ? "text-fuchsia-300" : "text-fuchsia-700"}`}>
              {palco ? "Modo palco • ao vivo" : "Prévia da cifra"}
            </p>
            <h3 className={`${palco ? "text-2xl sm:text-4xl" : "text-xl sm:text-2xl"} truncate font-black leading-tight`}>
              {cifra.titulo}
            </h3>
            <div className={`mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-bold ${classes.secundario}`}>
              {cifra.cantor && <span>{cifra.cantor}</span>}
              {cifra.tom_original ? (
                <span>
                  Tom <strong className={escuro ? "text-amber-300" : "text-indigo-700"}>{tomAtual}</strong>
                  {semitons !== 0 && ` • original ${cifra.tom_original}`}
                </span>
              ) : (
                <span>Tom não informado</span>
              )}
              {cifra.bpm && <span>BPM {cifra.bpm}</span>}
            </div>
          </div>

          <div className="flex shrink-0 gap-2">
            <button
              type="button"
              onClick={() => setTemaEscuro((atual) => !atual)}
              aria-label={escuro ? "Usar tema claro" : "Usar tema escuro"}
              title={escuro ? "Tema claro" : "Tema escuro"}
              className={`${botaoBase} ${classes.botao}`}
            >
              {escuro ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </button>
            {palco && (
              <button
                type="button"
                onClick={alternarTelaCheia}
                aria-label={telaCheia ? "Sair da tela cheia" : "Abrir em tela cheia"}
                title={telaCheia ? "Sair da tela cheia" : "Tela cheia"}
                className={`${botaoBase} ${classes.botao}`}
              >
                {telaCheia ? <Minimize className="h-5 w-5" /> : <Maximize className="h-5 w-5" />}
              </button>
            )}
          </div>
        </div>

        {conteudo.secoes.length > 1 && (
          <nav aria-label="Ir para seção da cifra" className={`mx-auto flex w-full gap-2 overflow-x-auto px-4 pb-3 sm:px-6 ${palco ? "max-w-7xl" : ""}`}>
            {conteudo.secoes.map((secao, indice) => (
              <button
                key={`${secao.nome}-${indice}`}
                type="button"
                onClick={() => irParaSecao(indice)}
                className={`min-h-11 shrink-0 rounded-full border px-4 text-sm font-black transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-4 ${classes.chip}`}
              >
                {secao.nome}
              </button>
            ))}
          </nav>
        )}
      </header>

      {palco && setlist && (
        <nav aria-label={`Setlist ${setlist.nome}`} className={`shrink-0 border-b ${classes.cabecalho}`}>
          <div className="mx-auto flex w-full max-w-7xl items-center gap-2 overflow-x-auto px-4 py-2.5 sm:px-6 lg:hidden">
            <span className="shrink-0 text-xs font-black uppercase tracking-wider text-indigo-700">{setlist.nome}</span>
            {setlist.cifras.map((item, indice) => (
              <button key={item.id} type="button" onClick={() => setlist.onSelecionar(indice)} aria-current={indice === setlist.indice ? "true" : undefined} className={`min-h-11 shrink-0 rounded-xl border px-3 text-left text-sm font-black cursor-pointer focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-500 ${indice === setlist.indice ? "border-indigo-700 bg-indigo-700 text-white" : "border-slate-300 bg-white text-slate-800"}`}>
                {indice + 1}. {item.titulo}
                {indice === setlist.indice + 1 && <span className="ml-2 text-[10px] uppercase text-amber-700">próxima</span>}
              </button>
            ))}
          </div>
        </nav>
      )}

      <div className={palco ? "flex min-h-0 flex-1" : ""}>
      {palco && setlist && (
        <aside className="hidden w-72 shrink-0 overflow-y-auto border-r border-slate-200 bg-[#fffdf8] p-4 lg:block" aria-label={`Setlist ${setlist.nome}`}>
          <p className="text-[11px] font-black uppercase tracking-[0.18em] text-amber-700">Setlist</p>
          <h4 className="mt-1 text-lg font-black text-slate-950">{setlist.nome}</h4>
          <p className="text-xs font-bold text-slate-500">{setlist.cifras.length} música{setlist.cifras.length === 1 ? "" : "s"}</p>
          <div className="mt-4 space-y-2">
            {setlist.cifras.map((item, indice) => (
              <button key={item.id} type="button" onClick={() => setlist.onSelecionar(indice)} aria-current={indice === setlist.indice ? "true" : undefined} className={`min-h-14 w-full rounded-2xl border p-3 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-500 ${indice === setlist.indice ? "border-indigo-700 bg-indigo-700 text-white" : "border-slate-200 bg-white text-slate-900 hover:border-indigo-300"}`}>
                <span className="flex items-center gap-2 font-black"><span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs ${indice === setlist.indice ? "bg-white text-indigo-800" : "bg-indigo-50 text-indigo-800"}`}>{indice + 1}</span><span className="min-w-0 truncate">{item.titulo}</span></span>
                <span className={`mt-1 block pl-9 text-xs font-bold ${indice === setlist.indice ? "text-indigo-100" : "text-slate-500"}`}>{item.tom_original ? `Tom ${item.tom_original}` : "Tom não informado"}{item.bpm ? ` • BPM ${item.bpm}` : ""}{indice === setlist.indice + 1 ? " • próxima" : ""}</span>
              </button>
            ))}
          </div>
        </aside>
      )}
      <div
        ref={rolagemRef}
        className={palco ? "min-h-0 flex-1 overflow-y-auto overscroll-contain" : "max-h-[70vh] overflow-y-auto"}
      >
        <div
          className={`mx-auto w-full px-4 py-6 sm:px-6 sm:py-8 ${palco ? "max-w-7xl pb-16" : ""}`}
          style={{ fontSize: fonte }}
        >
          <div className="space-y-10">
            {conteudo.secoes.map((secao, indiceSecao) => (
              <section
                key={`${secao.nome}-${indiceSecao}`}
                ref={(elemento) => { secoesRef.current[indiceSecao] = elemento; }}
                className="scroll-mt-6"
                aria-label={secao.nome}
              >
                <div className="mb-4 flex items-center gap-3">
                  <span className={`h-8 w-1.5 rounded-full ${escuro ? "bg-amber-400" : "bg-indigo-600"}`} aria-hidden="true" />
                  <h4 className={`text-[0.72em] font-black uppercase tracking-[0.2em] ${classes.secao}`}>
                    {secao.nome}
                  </h4>
                  <span className={`h-px flex-1 ${escuro ? "bg-white/10" : "bg-slate-200"}`} aria-hidden="true" />
                </div>

                <div className="space-y-4">
                  {secao.linhas.map((linha, indiceLinha) => {
                    if (linha.tipo === "compassos") {
                      return (
                        <div key={indiceLinha} className="grid grid-cols-2 gap-2.5 md:grid-cols-4 sm:gap-3">
                          {linha.compassos.map((compasso, indiceCompasso) => (
                            <div
                              key={indiceCompasso}
                              className={`flex min-h-[3.2em] items-center justify-center rounded-2xl border px-3 py-3 text-center font-black leading-none tracking-tight ${classes.compasso}`}
                              style={{ fontSize: "1.28em" }}
                            >
                              <span className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
                                {compasso.map((acorde, indiceAcorde) => (
                                  <span key={`${acorde}-${indiceAcorde}`}>{acorde}</span>
                                ))}
                              </span>
                            </div>
                          ))}
                        </div>
                      );
                    }

                    if (linha.tipo === "letra") {
                      let linhaAcordes = "";
                      for (const item of [...linha.acordes].sort((a, b) => a.posicao - b.posicao)) {
                        if (linhaAcordes.length < item.posicao) {
                          linhaAcordes += " ".repeat(item.posicao - linhaAcordes.length);
                        } else if (linhaAcordes) {
                          linhaAcordes += " ";
                        }
                        linhaAcordes += item.acorde;
                      }
                      return (
                        <div key={indiceLinha} className="overflow-x-auto pb-1">
                          {linhaAcordes && (
                            <pre className={`whitespace-pre font-mono font-black leading-tight ${classes.acordeLetra}`} style={{ fontSize: "0.92em" }}>
                              {linhaAcordes}
                            </pre>
                          )}
                          <p className="whitespace-pre-wrap font-semibold leading-snug">{linha.letra}</p>
                        </div>
                      );
                    }

                    return (
                      <p key={indiceLinha} className={`font-semibold leading-snug ${classes.secundario}`}>
                        {linha.texto}
                      </p>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        </div>
      </div>

      </div>

      <footer className={`shrink-0 border-t backdrop-blur ${classes.barra}`}>
        <div className={`mx-auto flex w-full flex-wrap items-center justify-center gap-2 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 sm:px-6 ${palco ? "max-w-7xl" : ""}`}>
          {palco && setlist && (
            <>
              <button type="button" disabled={setlist.indice === 0} onClick={() => setlist.onSelecionar(setlist.indice - 1)} className={`${botaoBase} ${classes.botao}`} aria-label="Música anterior da setlist"><ChevronLeft className="h-5 w-5" /><span className="hidden sm:inline">Anterior</span></button>
              <span className="min-w-20 text-center text-xs font-black text-slate-600">{setlist.indice + 1} de {setlist.cifras.length}{setlist.cifras[setlist.indice + 1] ? <span className="block max-w-36 truncate font-bold">Próxima: {setlist.cifras[setlist.indice + 1].titulo}</span> : null}</span>
              <button type="button" disabled={setlist.indice >= setlist.cifras.length - 1} onClick={() => setlist.onSelecionar(setlist.indice + 1)} className={`${botaoBase} bg-indigo-700 text-white hover:bg-indigo-600 focus-visible:ring-indigo-500`} aria-label="Próxima música da setlist"><span className="hidden sm:inline">Próxima</span><ChevronRight className="h-5 w-5" /></button>
            </>
          )}
          <div className={`flex items-center gap-1 rounded-2xl p-1 ${escuro ? "bg-white/10" : "bg-slate-100"}`} aria-label="Transposição de tom">
            <button
              type="button"
              aria-label="Baixar meio tom"
              onClick={() => setSemitons((valor) => Math.max(-11, valor - 1))}
              className={`${botaoBase} ${classes.botao}`}
            >
              <Minus className="h-5 w-5" />
            </button>
            {cifra.tom_original ? (
              <select
                aria-label="Escolher tom"
                value={tomAtual}
                onChange={(evento) => escolherTom(evento.target.value)}
                className={`min-h-12 rounded-xl border px-3 text-base font-black focus-visible:outline-none focus-visible:ring-4 ${escuro ? "border-white/15 bg-[#171a33] text-white focus-visible:ring-amber-300" : "border-slate-300 bg-white text-slate-950 focus-visible:ring-indigo-500"}`}
              >
                {TONS_DISPONIVEIS.map((tom) => {
                  const valor = menor ? `${tom}m` : tom;
                  return (
                    <option key={valor} value={valor}>
                      {valor}
                    </option>
                  );
                })}
              </select>
            ) : (
              <span className="min-w-16 text-center text-sm font-black">Sem tom</span>
            )}
            <button
              type="button"
              aria-label="Subir meio tom"
              onClick={() => setSemitons((valor) => Math.min(11, valor + 1))}
              className={`${botaoBase} ${classes.botao}`}
            >
              <Plus className="h-5 w-5" />
            </button>
          </div>

          <span className={`min-w-24 text-center text-sm font-black ${classes.secundario}`} aria-live="polite">
            {semitons > 0 ? `+${semitons}` : semitons} semitom{Math.abs(semitons) === 1 ? "" : "s"}
          </span>

          <button
            type="button"
            onClick={() => setSemitons(0)}
            disabled={semitons === 0}
            className={`${botaoBase} ${classes.destaque}`}
          >
            <RotateCcw className="h-5 w-5" /> Original
          </button>

          <div className={`flex items-center gap-1 rounded-2xl p-1 ${escuro ? "bg-white/10" : "bg-slate-100"}`} aria-label="Tamanho da letra">
            <button
              type="button"
              aria-label="Diminuir letra"
              onClick={() => setFonte((valor) => Math.max(palco ? 16 : 14, valor - 2))}
              className={`${botaoBase} ${classes.botao}`}
            >
              A-
            </button>
            <span className="min-w-10 text-center text-sm font-black" aria-live="polite">{fonte}</span>
            <button
              type="button"
              aria-label="Aumentar letra"
              onClick={() => setFonte((valor) => Math.min(palco ? 42 : 28, valor + 2))}
              className={`${botaoBase} ${classes.botao} text-base`}
            >
              A+
            </button>
          </div>

          <div className={`flex items-center gap-2 rounded-2xl p-1 ${escuro ? "bg-white/10" : "bg-slate-100"}`} aria-label="Rolagem automática">
            <button
              type="button"
              onClick={() => setRolando((atual) => !atual)}
              aria-label={rolando ? "Pausar rolagem automática" : "Iniciar rolagem automática"}
              aria-pressed={rolando}
              className={`${botaoBase} ${rolando ? classes.destaque : classes.botao}`}
            >
              {rolando ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}
              <span className="hidden sm:inline">{rolando ? "Pausar" : "Rolar"}</span>
            </button>
            <Gauge className={`h-5 w-5 ${classes.secundario}`} aria-hidden="true" />
            <input
              type="range"
              min="1"
              max="8"
              step="1"
              value={velocidade}
              onChange={(evento) => setVelocidade(Number(evento.target.value))}
              aria-label="Velocidade da rolagem automática"
              className="w-24 accent-amber-400 sm:w-32"
            />
            <span className="min-w-6 text-center text-sm font-black">{velocidade}</span>
          </div>
        </div>
      </footer>
    </div>
  );

  // O palco precisa sair da árvore do conteúdo: ele nasce dentro de um
  // <main relative z-10>, e sem o portal o z-index dele fica preso nesse
  // contexto, abaixo do menu fixo (z-40), cobrindo Voltar e o título.
  if (palco && montado) {
    return createPortal(visualizador, document.body);
  }
  return visualizador;
}
