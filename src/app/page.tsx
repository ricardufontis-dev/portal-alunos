"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import {
  BookOpen,
  PenTool,
  Eraser,
  Trash2,
  Eye,
  ArrowLeft,
  Sparkles,
  Search,
  CheckCircle2,
  HelpCircle,
  Music,
  Layers,
  GraduationCap,
} from "lucide-react";
import { LISTA_AULAS, MaterialAula } from "@/data/aulas";
import { MarcaDagua } from "@/components/MarcaDagua";

export default function BibliotecaDigital() {
  const [materialAtivo, setMaterialAtivo] = useState<MaterialAula | null>(null);
  const [busca, setBusca] = useState("");
  const [respostasAbertas, setRespostasAbertas] = useState<Record<number, boolean>>({});

  // Estados da Lousa Interativa
  const [modoLousa, setModoLousa] = useState(false);
  const [corCaneta, setCorCaneta] = useState("#2563EB");
  const [borracha, setBorracha] = useState(false);
  const folhaRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const desenhando = useRef(false);

  // Garante meta viewport correta no iPhone / iPad
  useEffect(() => {
    let meta = document.querySelector('meta[name="viewport"]');
    if (!meta) {
      meta = document.createElement("meta");
      meta.setAttribute("name", "viewport");
      document.head.appendChild(meta);
    }
    meta.setAttribute("content", "width=device-width, initial-scale=1, maximum-scale=5");
  }, []);

  // Dimensiona o canvas sempre que o modoLousa é ativado
  useEffect(() => {
    if (!modoLousa) return;
    const canvas = canvasRef.current;
    const folha = folhaRef.current;
    if (!canvas || !folha) return;

    canvas.width = folha.clientWidth;
    canvas.height = folha.clientHeight;
  }, [modoLousa]);

  const iniciarDesenho = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    e.currentTarget.setPointerCapture(e.pointerId);

    if (canvas.width === 0 && folhaRef.current) {
      canvas.width = folhaRef.current.clientWidth;
      canvas.height = folhaRef.current.clientHeight;
    }

    desenhando.current = true;
    const rect = canvas.getBoundingClientRect();
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.beginPath();
    ctx.moveTo(e.clientX - rect.left, e.clientY - rect.top);
  };

  const moverDesenho = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!desenhando.current || !canvas) return;

    const rect = canvas.getBoundingClientRect();
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.lineWidth = borracha ? 26 : 4;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.globalCompositeOperation = borracha ? "destination-out" : "source-over";
    ctx.strokeStyle = corCaneta;

    ctx.lineTo(e.clientX - rect.left, e.clientY - rect.top);
    ctx.stroke();
  };

  const pararDesenho = () => {
    desenhando.current = false;
  };

  const limparLousa = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    ctx?.clearRect(0, 0, canvas.width, canvas.height);
  };

  const toggleResposta = (index: number) => {
    setRespostasAbertas((prev) => ({ ...prev, [index]: !prev[index] }));
  };

  const abrirMaterial = (item: MaterialAula) => {
    setMaterialAtivo(item);
    setRespostasAbertas({});
    setModoLousa(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const materiaisFiltrados = LISTA_AULAS.filter(
    (m) =>
      m.titulo.toLowerCase().includes(busca.toLowerCase()) ||
      m.materia.toLowerCase().includes(busca.toLowerCase()) ||
      m.resumo.toLowerCase().includes(busca.toLowerCase())
  );

  // TELA 1: ESTANTE DE MATERIAIS DO ALUNO
  if (!materialAtivo) {
    return (
      <div className="min-h-screen w-full bg-[#FAFAF9] text-slate-800 pb-8 overflow-x-hidden relative">
        <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-bold shadow-sm shrink-0">
                <BookOpen className="w-5 h-5" />
              </div>
              <div className="truncate">
                <h1 className="font-bold text-base sm:text-lg leading-tight truncate">
                  Caderno Digital
                </h1>
                <p className="text-xs text-slate-500 truncate">Professor Ricardo Fontes</p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span className="hidden sm:flex text-xs font-medium bg-indigo-50 text-indigo-700 px-3 py-1.5 rounded-full items-center gap-1">
                <Layers className="w-3.5 h-3.5" /> {LISTA_AULAS.length} Aulas
              </span>
              <Link
                href="/login"
                className="flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-bold px-3.5 py-2 rounded-xl shadow-sm transition-colors"
              >
                <GraduationCap className="w-4 h-4 text-sky-400" />
                <span>Teste 2026</span>
              </Link>
            </div>
          </div>
        </header>

        <main className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 pt-5 sm:pt-8">
          <div className="relative mb-5 sm:mb-6">
            <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Buscar aula por tema, acorde ou nível..."
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              className="w-full pl-11 pr-4 py-3.5 rounded-2xl bg-white/95 border border-slate-200 text-base focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
            {materiaisFiltrados.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => abrirMaterial(item)}
                className="w-full cursor-pointer touch-manipulation text-left bg-white/95 p-5 sm:p-6 rounded-2xl border border-slate-200 hover:border-indigo-400 active:bg-indigo-50/40 shadow-sm transition-colors flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className={`text-xs font-semibold px-3 py-1 rounded-full ${item.corTag}`}>
                      {item.materia}
                    </span>
                    <span className="text-xs font-medium text-slate-400">{item.data}</span>
                  </div>
                  <h2 className="font-bold text-lg sm:text-xl text-slate-900 mb-2 leading-snug">
                    {item.titulo}
                  </h2>
                  <p className="text-sm text-slate-600 leading-relaxed">{item.resumo}</p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-indigo-600 font-semibold text-sm">
                  <span className="flex items-center gap-1.5">
                    <Music className="w-4 h-4" /> Abrir aula interativa
                  </span>
                  <span>→</span>
                </div>
              </button>
            ))}
          </div>
        </main>

        <MarcaDagua />
      </div>
    );
  }

  // TELA 2: LEITOR INTERATIVO + LOUSA DE RABISCO
  return (
    <div className="min-h-screen w-full bg-[#FAFAF9] text-slate-800 pb-12 overflow-x-hidden relative">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-sm">
        <div className="max-w-4xl mx-auto px-3 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              setModoLousa(false);
              setMaterialAtivo(null);
            }}
            className="cursor-pointer touch-manipulation flex items-center gap-1.5 px-3 py-2 rounded-xl text-slate-700 hover:bg-slate-100 active:bg-slate-200 font-medium text-sm min-h-[44px]"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Estante</span>
          </button>

          {/* Controles da Caneta/Lousa */}
          <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => {
                setModoLousa((prev) => !prev);
                setBorracha(false);
              }}
              className={`cursor-pointer touch-manipulation flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all min-h-[40px] ${
                modoLousa && !borracha
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-slate-700 hover:bg-white"
              }`}
            >
              <PenTool className="w-4 h-4" />
              <span>{modoLousa ? "Desenhando" : "Ativar Caneta"}</span>
            </button>

            {modoLousa && (
              <>
                {["#2563EB", "#DC2626", "#16A34A", "#D97706"].map((cor) => (
                  <button
                    key={cor}
                    type="button"
                    onClick={() => {
                      setCorCaneta(cor);
                      setBorracha(false);
                    }}
                    className={`cursor-pointer touch-manipulation w-7 h-7 sm:w-8 sm:h-8 rounded-full border-2 transition-transform ${
                      corCaneta === cor && !borracha ? "scale-110 border-slate-900" : "border-white"
                    }`}
                    style={{ backgroundColor: cor }}
                    aria-label="Cor da caneta"
                  />
                ))}

                <button
                  type="button"
                  onClick={() => setBorracha(!borracha)}
                  className={`cursor-pointer touch-manipulation p-2 rounded-lg ${
                    borracha ? "bg-slate-800 text-white" : "text-slate-600 hover:bg-white"
                  }`}
                  title="Borracha"
                >
                  <Eraser className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={limparLousa}
                  className="cursor-pointer touch-manipulation p-2 rounded-lg text-red-600 hover:bg-white"
                  title="Limpar tudo"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </>
            )}
          </div>
        </div>

        {modoLousa && (
          <div className="bg-indigo-600 text-white text-center text-xs py-1.5 px-3 font-medium">
            Modo Caneta ativo: risque sobre a aula! Para rolar a página, toque em &quot;Desenhando&quot; para pausar.
          </div>
        )}
      </header>

      <main className="relative z-10 max-w-4xl mx-auto px-3 sm:px-6 pt-4 sm:pt-6">
        <div
          ref={folhaRef}
          className="relative bg-white/95 rounded-2xl sm:rounded-3xl border border-slate-200 shadow-sm p-4 sm:p-10 overflow-hidden"
        >
          {modoLousa && (
            <canvas
              ref={canvasRef}
              onPointerDown={iniciarDesenho}
              onPointerMove={moverDesenho}
              onPointerUp={pararDesenho}
              onPointerCancel={pararDesenho}
              style={{ touchAction: "none" }}
              className="absolute inset-0 z-20 w-full h-full cursor-crosshair"
            />
          )}

          <div className="border-b border-slate-100 pb-5 mb-6">
            <span className={`text-xs font-bold px-3 py-1 rounded-full ${materialAtivo.corTag}`}>
              {materialAtivo.materia}
            </span>
            <h1 className="text-xl sm:text-3xl font-extrabold text-slate-900 mt-3 leading-tight">
              {materialAtivo.titulo}
            </h1>
            <p className="text-slate-500 text-sm sm:text-base mt-2">
              {materialAtivo.resumo} • <strong>Professor Ricardo Fontes</strong>
            </p>
          </div>

          {materialAtivo.renderConteudo()}

          <div className="mt-10 pt-8 border-t border-slate-100">
            <div className="flex items-center gap-2 mb-4">
              <Sparkles className="w-5 h-5 text-indigo-600 shrink-0" />
              <h3 className="font-bold text-lg text-slate-900">
                Revisão Rápida (Toque para revelar a resposta)
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {materialAtivo.perguntas.map((q, idx) => {
                const aberta = !!respostasAbertas[idx];
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => toggleResposta(idx)}
                    className={`cursor-pointer touch-manipulation text-left p-4 sm:p-5 rounded-2xl border-2 transition-colors min-h-[100px] flex flex-col justify-between ${
                      aberta
                        ? "bg-emerald-50 border-emerald-300"
                        : "bg-slate-50 border-dashed border-slate-300 hover:border-indigo-400"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-semibold text-slate-900 text-sm sm:text-base">
                        {q.pergunta}
                      </span>
                      {aberta ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                      ) : (
                        <HelpCircle className="w-5 h-5 text-slate-400 shrink-0" />
                      )}
                    </div>

                    {aberta ? (
                      <p className="mt-3 text-sm font-medium text-emerald-900 bg-white/80 p-3 rounded-xl">
                        {q.resposta}
                      </p>
                    ) : (
                      <span className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600">
                        <Eye className="w-3.5 h-3.5" /> Toque para descobrir
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </main>

      <MarcaDagua />
    </div>
  );
}