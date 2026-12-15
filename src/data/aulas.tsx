"use client";

import React, { useState, useEffect } from "react";
import { Volume2, Play, Square } from "lucide-react";

export const FREQUENCIAS: Record<string, number> = {
  C3: 130.81,
  D3: 146.83,
  E3: 164.81,
  F3: 174.61,
  "F#3": 185.0,
  G3: 196.0,
  A3: 220.0,
  B3: 246.94,
  DÓ: 261.63,
  C4: 261.63,
  "DÓ#": 277.18,
  "C#4": 277.18,
  RÉ: 293.66,
  D4: 293.66,
  "RÉ#": 311.13,
  "D#4": 311.13,
  MI: 329.63,
  E4: 329.63,
  FÁ: 349.23,
  F4: 349.23,
  "FÁ#": 369.99,
  "F#4": 369.99,
  SOL: 392.0,
  G4: 392.0,
  "SOL#": 415.3,
  "G#4": 415.3,
  LÁ: 440.0,
  A4: 440.0,
  "LÁ#": 466.16,
  "A#4": 466.16,
  SI: 493.88,
  B4: 493.88,
  C5: 523.25,
  D5: 587.33,
  E5: 659.25,
};

export const NOTAS_TECLADO = [
  { nota: "DÓ", freq: 261.63, preta: false },
  { nota: "DÓ#", freq: 277.18, preta: true },
  { nota: "RÉ", freq: 293.66, preta: false },
  { nota: "RÉ#", freq: 311.13, preta: true },
  { nota: "MI", freq: 329.63, preta: false },
  { nota: "FÁ", freq: 349.23, preta: false },
  { nota: "FÁ#", freq: 369.99, preta: true },
  { nota: "SOL", freq: 392.0, preta: false },
  { nota: "SOL#", freq: 415.3, preta: true },
  { nota: "LÁ", freq: 440.0, preta: false },
  { nota: "LÁ#", freq: 466.16, preta: true },
  { nota: "SI", freq: 493.88, preta: false },
];

export function tocarFrequencia(freq: number, duracao = 0.7) {
  if (typeof window === "undefined") return;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;

  const ctx = new AudioCtx();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = "triangle";
  osc.frequency.setValueAtTime(freq, ctx.currentTime);

  gain.gain.setValueAtTime(0.25, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duracao);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start();
  osc.stop(ctx.currentTime + duracao);
}

export function tocarAcordePorNotas(notas: string[], duracao = 1.1) {
  notas.forEach((n) => {
    const f = FREQUENCIAS[n];
    if (f) tocarFrequencia(f, duracao);
  });
}

function TecladoBasicoInterativo() {
  const [notasAtivas, setNotasAtivas] = useState<string[]>([]);
  const [acordeSelecionado, setAcordeSelecionado] = useState<"nenhum" | "D" | "Dm">("nenhum");

  const acionarNota = (nota: string, freq: number) => {
    setAcordeSelecionado("nenhum");
    setNotasAtivas([nota]);
    tocarFrequencia(freq, 0.65);
    setTimeout(() => setNotasAtivas([]), 350);
  };

  const tocarAcorde = (tipo: "D" | "Dm") => {
    setAcordeSelecionado(tipo);
    const notasDoAcorde = tipo === "D" ? ["RÉ", "FÁ#", "LÁ"] : ["RÉ", "FÁ", "LÁ"];
    setNotasAtivas(notasDoAcorde);
    tocarAcordePorNotas(notasDoAcorde, 1.1);
  };

  const brancas = NOTAS_TECLADO.filter((n) => !n.preta);

  return (
    <div className="bg-slate-900 text-white p-3.5 sm:p-6 rounded-2xl shadow-md my-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2">
          <Volume2 className="w-5 h-5 text-sky-400 shrink-0" />
          <span className="font-bold text-sm sm:text-base">
            Teclado Interativo (Toque nas teclas!)
          </span>
        </div>

        <div className="grid grid-cols-2 sm:flex gap-2">
          <button
            type="button"
            onClick={() => tocarAcorde("D")}
            className={`cursor-pointer touch-manipulation px-3 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all min-h-[44px] ${
              acordeSelecionado === "D"
                ? "bg-amber-500 text-slate-950 shadow-lg"
                : "bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-500/40"
            }`}
          >
            🎹 Ré Maior (D)
          </button>

          <button
            type="button"
            onClick={() => tocarAcorde("Dm")}
            className={`cursor-pointer touch-manipulation px-3 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all min-h-[44px] ${
              acordeSelecionado === "Dm"
                ? "bg-emerald-500 text-slate-950 shadow-lg"
                : "bg-slate-800 hover:bg-slate-700 text-emerald-300 border border-emerald-500/40"
            }`}
          >
            🎹 Ré Menor (Dm)
          </button>
        </div>
      </div>

      <div className="relative h-44 sm:h-52 select-none bg-slate-800 p-1.5 sm:p-2 rounded-xl overflow-hidden">
        <div className="grid grid-cols-7 gap-1 h-full">
          {brancas.map((item) => {
            const ativa = notasAtivas.includes(item.nota);
            const isFa = item.nota === "FÁ" && acordeSelecionado === "Dm";
            const isBase =
              (item.nota === "RÉ" || item.nota === "LÁ") && acordeSelecionado !== "nenhum";

            return (
              <button
                key={item.nota}
                type="button"
                onClick={() => acionarNota(item.nota, item.freq)}
                className={`cursor-pointer touch-manipulation rounded-b-xl flex flex-col justify-end items-center pb-2.5 font-extrabold text-[11px] sm:text-sm transition-colors ${
                  isFa
                    ? "bg-emerald-300 text-emerald-950"
                    : isBase || ativa
                    ? "bg-sky-200 text-sky-950"
                    : "bg-white text-slate-800 active:bg-sky-100"
                }`}
              >
                <span>{item.nota}</span>
              </button>
            );
          })}
        </div>

        {[
          { nota: "DÓ#", left: "10.2%" },
          { nota: "RÉ#", left: "24.5%" },
          { nota: "FÁ#", left: "53.2%" },
          { nota: "SOL#", left: "67.5%" },
          { nota: "LÁ#", left: "81.8%" },
        ].map((preta) => {
          const dados = NOTAS_TECLADO.find((n) => n.nota === preta.nota)!;
          const ativa = notasAtivas.includes(preta.nota);
          const isFaSustenido = preta.nota === "FÁ#" && acordeSelecionado === "D";

          return (
            <button
              key={preta.nota}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                acionarNota(dados.nota, dados.freq);
              }}
              style={{ left: preta.left }}
              className={`cursor-pointer touch-manipulation absolute top-1.5 sm:top-2 w-[9.8%] h-[58%] rounded-b-lg flex flex-col justify-end items-center pb-2 font-bold text-[9px] sm:text-xs shadow-md transition-colors z-10 ${
                isFaSustenido
                  ? "bg-amber-500 text-slate-950"
                  : ativa
                  ? "bg-blue-500 text-white"
                  : "bg-slate-950 text-slate-200 active:bg-blue-600"
              }`}
            >
              <span>{preta.nota}</span>
            </button>
          );
        })}
      </div>

      {acordeSelecionado !== "nenhum" && (
        <p className="mt-3 text-xs sm:text-sm text-slate-300 text-center">
          {acordeSelecionado === "D"
            ? "✨ Ré Maior (D): RÉ + FÁ# (laranja) + LÁ → Som aberto, brilhante e alegre!"
            : "🌙 Ré Menor (Dm): RÉ + FÁ (verde) + LÁ → Escorregou meio tom para trás: som mais emotivo!"}
        </p>
      )}
    </div>
  );
}

function CompassoInterativo() {
  const [tocando, setTocando] = useState(false);
  const [tempoAtual, setTempoAtual] = useState<number>(0);

  useEffect(() => {
    if (!tocando) {
      setTempoAtual(0);
      return;
    }

    let passo = 1;
    setTempoAtual(1);
    tocarFrequencia(523.25, 0.12);

    const intervalo = setInterval(() => {
      passo = passo >= 4 ? 1 : passo + 1;
      setTempoAtual(passo);
      tocarFrequencia(passo === 1 ? 523.25 : 392.0, 0.1);
    }, 750);

    return () => clearInterval(intervalo);
  }, [tocando]);

  const tempos = [
    { num: 1, forca: "Forte", acao: "Toca o acorde" },
    { num: 2, forca: "Fraco", acao: 'Conta "dois"' },
    { num: 3, forca: "Médio", acao: 'Conta "três"' },
    { num: 4, forca: "Fraco", acao: 'Conta "quatro"' },
  ];

  return (
    <div className="bg-sky-50 border border-sky-200 rounded-2xl p-4 sm:p-6 my-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div>
          <h4 className="font-bold text-sky-950 text-base sm:text-lg">
            Simulador de Compasso 4/4
          </h4>
          <p className="text-xs sm:text-sm text-sky-700">
            Ouça e veja a contagem dos 4 tempos dentro do compasso:
          </p>
        </div>

        <button
          type="button"
          onClick={() => setTocando(!tocando)}
          className={`cursor-pointer touch-manipulation flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-bold text-sm min-h-[44px] shadow-sm transition-colors ${
            tocando ? "bg-red-600 text-white" : "bg-sky-600 hover:bg-sky-700 text-white"
          }`}
        >
          {tocando ? (
            <>
              <Square className="w-4 h-4 fill-current" /> Parar Contagem
            </>
          ) : (
            <>
              <Play className="w-4 h-4 fill-current" /> Iniciar 4/4
            </>
          )}
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
        {tempos.map((t) => {
          const ativo = tempoAtual === t.num;
          return (
            <div
              key={t.num}
              className={`p-3 rounded-xl border-2 text-center transition-all ${
                ativo
                  ? "bg-sky-600 border-sky-700 text-white scale-[1.03] shadow-md"
                  : "bg-white border-sky-100 text-slate-800"
              }`}
            >
              <div className="text-lg sm:text-2xl font-black">Tempo {t.num}</div>
              <div
                className={`text-xs font-bold uppercase tracking-wider mt-0.5 ${
                  ativo ? "text-sky-200" : "text-sky-600"
                }`}
              >
                {t.forca}
              </div>
              <div className={`text-xs mt-1.5 ${ativo ? "text-white" : "text-slate-600"}`}>
                {t.acao}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function SimuladorTetrades() {
  const [ativo, setAtivo] = useState<string>("");

  const acordes = [
    { grau: "I", cifra: "C7M", notasTxt: "Dó - Mi - Sol - Si", som: ["C3", "C4", "E4", "G4", "B4"] },
    { grau: "II", cifra: "Dm7", notasTxt: "Ré - Fá - Lá - Dó", som: ["D3", "D4", "F4", "A4", "C5"] },
    { grau: "III", cifra: "Em7", notasTxt: "Mi - Sol - Si - Ré", som: ["E3", "E4", "G4", "B4", "D5"] },
    { grau: "IV", cifra: "F7M", notasTxt: "Fá - Lá - Dó - Mi", som: ["F3", "F4", "A4", "C5", "E5"] },
    { grau: "V", cifra: "G7", notasTxt: "Sol - Si - Ré - Fá", som: ["G3", "G4", "B4", "D5", "F4"] },
    { grau: "VI", cifra: "Am7", notasTxt: "Lá - Dó - Mi - Sol", som: ["A3", "A4", "C5", "E5", "G4"] },
    { grau: "VII", cifra: "Bm7(b5)", notasTxt: "Si - Ré - Fá - Lá", som: ["B3", "B4", "D5", "F4", "A4"] },
  ];

  return (
    <div className="bg-slate-900 text-white p-4 sm:p-6 rounded-2xl my-6">
      <div className="flex items-center gap-2 mb-4">
        <Volume2 className="w-5 h-5 text-emerald-400" />
        <h4 className="font-bold text-sm sm:text-base">
          Toque nos 7 Graus em Tétrades (Tom de Dó Maior):
        </h4>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {acordes.map((a) => (
          <button
            key={a.cifra}
            type="button"
            onClick={() => {
              setAtivo(a.cifra);
              tocarAcordePorNotas(a.som, 1.2);
            }}
            className={`cursor-pointer touch-manipulation p-3 rounded-xl border text-left transition-all min-h-[76px] ${
              ativo === a.cifra
                ? "bg-emerald-500 text-slate-950 border-emerald-300 scale-[1.02]"
                : "bg-slate-800 border-slate-700 hover:border-emerald-400"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold opacity-75">Grau {a.grau}</span>
              <span className="text-base font-black">{a.cifra}</span>
            </div>
            <p className="text-xs mt-1.5 font-medium opacity-90">{a.notasTxt}</p>
          </button>
        ))}
      </div>
    </div>
  );
}

function SimuladorNashville() {
  const [tom, setTom] = useState<"C" | "G" | "D" | "F">("C");

  const mapas = {
    C: {
      nome: "Dó Maior (C)",
      graus: ["C (1)", "Dm (2m)", "Em (3m)", "F (4)", "G (5)", "Am (6m)"],
      prog: "C  →  G  →  Am  →  F",
      som: [
        ["C3", "C4", "E4", "G4"],
        ["G3", "G4", "B4", "D5"],
        ["A3", "A4", "C5", "E5"],
        ["F3", "F4", "A4", "C5"],
      ],
    },
    G: {
      nome: "Sol Maior (G)",
      graus: ["G (1)", "Am (2m)", "Bm (3m)", "C (4)", "D (5)", "Em (6m)"],
      prog: "G  →  D  →  Em  →  C",
      som: [
        ["G3", "G4", "B4", "D5"],
        ["D3", "D4", "F#4", "A4"],
        ["E3", "E4", "G4", "B4"],
        ["C3", "C4", "E4", "G4"],
      ],
    },
    D: {
      nome: "Ré Maior (D)",
      graus: ["D (1)", "Em (2m)", "F#m (3m)", "G (4)", "A (5)", "Bm (6m)"],
      prog: "D  →  A  →  Bm  →  G",
      som: [
        ["D3", "D4", "F#4", "A4"],
        ["A3", "A4", "C#4", "E4"],
        ["B3", "B4", "D5", "F#4"],
        ["G3", "G4", "B4", "D5"],
      ],
    },
    F: {
      nome: "Fá Maior (F)",
      graus: ["F (1)", "Gm (2m)", "Am (3m)", "Bb (4)", "C (5)", "Dm (6m)"],
      prog: "F  →  C  →  Dm  →  Bb",
      som: [
        ["F3", "F4", "A4", "C5"],
        ["C3", "C4", "E4", "G4"],
        ["D3", "D4", "F4", "A4"],
        ["A#3", "A#4", "D5", "F4"],
      ],
    },
  };

  const atual = mapas[tom];

  return (
    <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 sm:p-6 my-6">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <span className="font-bold text-amber-950 text-sm sm:text-base">
          Transposição Instantânea (Escolha o Tom):
        </span>
        <div className="flex gap-1.5">
          {(["C", "G", "D", "F"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTom(t)}
              className={`cursor-pointer touch-manipulation px-3.5 py-2 rounded-xl font-bold text-sm min-h-[40px] ${
                tom === t
                  ? "bg-amber-600 text-white shadow-sm"
                  : "bg-white text-amber-900 border border-amber-300"
              }`}
            >
              Tom {t}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 mb-4">
        {atual.graus.map((g) => (
          <div
            key={g}
            className="bg-white p-2.5 rounded-xl border border-amber-200 text-center font-bold text-xs sm:text-sm text-slate-800"
          >
            {g}
          </div>
        ))}
      </div>

      <div className="bg-white p-4 rounded-xl border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <span className="text-xs font-bold uppercase text-amber-700">
            Progressão Universal: 1 - 5 - 6m - 4
          </span>
          <div className="text-lg sm:text-xl font-black text-slate-900 mt-0.5">{atual.prog}</div>
        </div>
        <button
          type="button"
          onClick={() => {
            atual.som.forEach((acorde, i) => {
              setTimeout(() => tocarAcordePorNotas(acorde, 0.8), i * 650);
            });
          }}
          className="cursor-pointer touch-manipulation px-4 py-2.5 rounded-xl bg-amber-600 text-white font-bold text-xs sm:text-sm min-h-[44px]"
        >
          🔊 Ouvir em {atual.nome}
        </button>
      </div>
    </div>
  );
}

function SimuladorVoicings() {
  const [acordeAtivo, setAcordeAtivo] = useState<string>("");

  const loop = [
    { nome: "Dm7", maoEsq: "Ré (D)", maoDir: "Fá - Lá - Dó - Ré", som: ["D3", "F4", "A4", "C5", "D5"] },
    { nome: "G7", maoEsq: "Sol (G)", maoDir: "Fá - Sol - Si - Ré", som: ["G3", "F4", "G4", "B4", "D5"] },
    { nome: "C7M", maoEsq: "Dó (C)", maoDir: "Mi - Sol - Si - Dó", som: ["C3", "E4", "G4", "B4", "C5"] },
    { nome: "A7(4/9)", maoEsq: "Lá (A)", maoDir: "Mi - Sol - Lá - Ré", som: ["A3", "E4", "G4", "A4", "D5"] },
  ];

  return (
    <div className="bg-indigo-950 text-white p-4 sm:p-6 rounded-2xl my-6">
      <div className="flex items-center justify-between gap-2 mb-4">
        <span className="font-bold text-sm sm:text-base">
          🎹 Toque nos Voicings (Observe como os dedos quase não se mexem!):
        </span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {loop.map((item) => (
          <button
            key={item.nome}
            type="button"
            onClick={() => {
              setAcordeAtivo(item.nome);
              tocarAcordePorNotas(item.som, 1.3);
            }}
            className={`cursor-pointer touch-manipulation p-4 rounded-xl border text-left transition-all ${
              acordeAtivo === item.nome
                ? "bg-indigo-600 border-indigo-300 shadow-lg"
                : "bg-indigo-900/60 border-indigo-800 hover:border-indigo-500"
            }`}
          >
            <div className="text-lg font-black text-amber-300">{item.nome}</div>
            <div className="text-xs text-indigo-200 mt-1">
              <strong>Mão Esquerda (Baixo):</strong> {item.maoEsq}
            </div>
            <div className="text-xs text-white mt-0.5">
              <strong>Mão Direita (Voicing):</strong> {item.maoDir}
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

export interface MaterialAula {
  id: string;
  titulo: string;
  materia: string;
  corTag: string;
  data: string;
  resumo: string;
  renderConteudo: () => React.ReactNode;
  perguntas: { pergunta: string; resposta: string }[];
}

export const LISTA_AULAS: MaterialAula[] = [
  {
    id: "teclado-01",
    titulo: "Aula Básica de Teclado: Escala Cromática, Ritmo e Acordes",
    materia: "Iniciante • Fundamentos",
    corTag: "bg-indigo-100 text-indigo-700",
    data: "Aula 01",
    resumo:
      "Descobrindo as teclas pretas, o tempo da música (4/4) e a diferença entre Acorde Maior (D) e Menor (Dm).",
    renderConteudo: () => (
      <div className="space-y-7 text-slate-700 text-base sm:text-lg leading-relaxed">
        <section>
          <h2 className="font-bold text-lg sm:text-xl text-slate-900 mb-3">
            1. A Escala Cromática (Todas as 12 Notas!)
          </h2>
          <p className="mb-4">
            Você já conhece as 7 notas naturais (<strong>Dó - Ré - Mi - Fá - Sol - Lá - Si</strong>).
            Quando juntamos as teclas brancas com as teclas pretas que ficam no meio delas,
            formamos a <strong>Escala Cromática</strong>, que tem 12 notas subindo degrau por
            degrau, sem pular nenhuma tecla:
          </p>

          <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-12 gap-1.5 my-4">
            {NOTAS_TECLADO.map((n) => (
              <button
                key={n.nota}
                type="button"
                onClick={() => tocarFrequencia(n.freq, 0.5)}
                className={`cursor-pointer touch-manipulation py-2.5 px-1 rounded-xl font-bold text-xs text-center shadow-sm active:scale-95 transition-transform ${
                  n.preta
                    ? "bg-slate-900 text-white"
                    : "bg-indigo-50 text-indigo-900 border border-indigo-200"
                }`}
              >
                {n.nota}
              </button>
            ))}
          </div>

          <div className="bg-amber-50 border-l-4 border-amber-400 p-4 rounded-r-2xl text-amber-900 text-sm sm:text-base">
            <strong>💡 Repare no segredo:</strong> entre <strong>Mi e Fá</strong> e entre{" "}
            <strong>Si e Dó</strong> não existe tecla preta! Elas já ficam grudadinhas uma na outra.
          </div>
        </section>

        <TecladoBasicoInterativo />

        <section>
          <h2 className="font-bold text-lg sm:text-xl text-slate-900 mb-3">
            2. Como identificar as Teclas Pretas no Teclado?
          </h2>
          <ul className="space-y-2.5 bg-slate-50 p-4 sm:p-5 rounded-2xl border border-slate-200 text-sm sm:text-base">
            <li>
              • <strong>Grupo de 2 teclas pretas:</strong> a tecla branca logo à esquerda delas é
              o <strong>DÓ</strong>. Subindo para a primeira tecla preta, temos o{" "}
              <strong>DÓ#</strong> (e a segunda é o <strong>RÉ#</strong>).
            </li>
            <li>
              • <strong>Grupo de 3 teclas pretas:</strong> a tecla branca logo à esquerda delas é
              o <strong>FÁ</strong>. Subindo para a primeira tecla preta, temos o{" "}
              <strong>FÁ#</strong> (depois vêm <strong>SOL#</strong> e <strong>LÁ#</strong>).
            </li>
          </ul>
        </section>

        <section>
          <h2 className="font-bold text-lg sm:text-xl text-slate-900 mb-3">
            3. O que é o Acidente (#), Tom e Semitom?
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-sky-50 border border-sky-200 p-4 rounded-2xl">
              <h3 className="font-bold text-sky-950 mb-1">Semitom (Meio Tom)</h3>
              <p className="text-sm text-sky-900">
                É a menor distância possível entre duas teclas vizinhas (ex: sair do{" "}
                <strong>DÓ</strong> para o <strong>DÓ#</strong>, ou de <strong>Mi para Fá</strong>).
              </p>
            </div>
            <div className="bg-indigo-50 border border-indigo-200 p-4 rounded-2xl">
              <h3 className="font-bold text-indigo-950 mb-1">Tom Inteiro</h3>
              <p className="text-sm text-indigo-900">
                É a soma de <strong>2 semitons</strong>, quando pulamos uma tecla no meio (ex: sair
                do <strong>DÓ</strong> para o <strong>RÉ</strong>, passando pelo DÓ#).
              </p>
            </div>
          </div>
        </section>

        <section>
          <h2 className="font-bold text-lg sm:text-xl text-slate-900 mb-3">
            4. Compasso x Tempo (Exemplo 4/4)
          </h2>
          <CompassoInterativo />
        </section>

        <section>
          <h2 className="font-bold text-lg sm:text-xl text-slate-900 mb-3">
            5. Ré Maior (D) x Ré Menor (Dm)
          </h2>
          <div className="overflow-x-auto rounded-2xl border border-slate-200">
            <table className="w-full text-left border-collapse text-sm sm:text-base">
              <thead>
                <tr className="bg-slate-900 text-white">
                  <th className="p-3">Acorde</th>
                  <th className="p-3">Cifra</th>
                  <th className="p-3">Teclas Juntas</th>
                  <th className="p-3">Sensação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                <tr className="bg-amber-50/50">
                  <td className="p-3 font-bold">Ré Maior</td>
                  <td className="p-3 font-extrabold text-amber-700">D</td>
                  <td className="p-3">RÉ + <strong>FÁ#</strong> (preta) + LÁ</td>
                  <td className="p-3">Alegre e brilhante</td>
                </tr>
                <tr className="bg-emerald-50/50">
                  <td className="p-3 font-bold">Ré Menor</td>
                  <td className="p-3 font-extrabold text-emerald-700">Dm</td>
                  <td className="p-3">RÉ + <strong>FÁ</strong> (branca) + LÁ</td>
                  <td className="p-3">Mais triste / emotivo</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </div>
    ),
    perguntas: [
      {
        pergunta: "1. Quais são as duas duplas de teclas brancas que NÃO têm tecla preta no meio?",
        resposta: "Entre MI e FÁ, e entre SI e DÓ! Elas ficam grudadinhas uma na outra.",
      },
      {
        pergunta: "2. Como achar rápido a nota DÓ e a nota FÁ no teclado?",
        resposta:
          "Olhe para o grupo de 2 teclas pretas: a branca logo à esquerda é o DÓ. No grupo de 3 pretas, a branca logo à esquerda é o FÁ.",
      },
      {
        pergunta: "3. O que muda entre o acorde Ré Maior (D) e Ré Menor (Dm)?",
        resposta:
          "Apenas a tecla do meio desce meio tom: no D usamos FÁ# (tecla preta) e no Dm usamos FÁ (tecla branca).",
      },
    ],
  },
  {
    id: "tetrades-02",
    titulo: "Campo Harmônico: Tétrades (Acordes de 4 Notas)",
    materia: "Intermediário • Harmonia",
    corTag: "bg-emerald-100 text-emerald-700",
    data: "Aula 02",
    resumo:
      "Evoluindo das tríades para acordes de 4 notas (Fundamental, Terça, Quinta e Sétima) com som moderno.",
    renderConteudo: () => (
      <div className="space-y-7 text-slate-700 text-base sm:text-lg leading-relaxed">
        <section>
          <h2 className="font-bold text-lg sm:text-xl text-slate-900 mb-3">
            O que é uma Tétrade?
          </h2>
          <p>
            São <strong>4 notas tocadas juntas</strong> (Fundamental, Terça, Quinta e Sétima). Ao
            adicionar a sétima em cada grau do campo harmônico, o som deixa de ser básico e ganha
            um brilho moderno para pop, gospel e arranjos no teclado.
          </p>
        </section>

        <section>
          <h2 className="font-bold text-lg sm:text-xl text-slate-900 mb-3">
            1. A Fórmula de Ouro dos Graus
          </h2>
          <div className="bg-emerald-50 border border-emerald-200 p-4 rounded-2xl text-center font-extrabold text-emerald-950 text-base sm:text-xl tracking-wide">
            I7M • IIm7 • IIIm7 • IV7M • V7 • VIm7 • VIIm7(b5)
          </div>
        </section>

        <SimuladorTetrades />

        <section>
          <h2 className="font-bold text-lg sm:text-xl text-slate-900 mb-3">
            2. Destaque Especial: O 7º Grau (Meio-Diminuto)
          </h2>
          <div className="bg-amber-50 border-l-4 border-amber-400 p-4 rounded-r-2xl text-amber-900 text-sm sm:text-base">
            O sétimo grau é o único com a 5ª diminuta (bemol). Ele pode aparecer escrito como{" "}
            <strong>Bm7(b5)</strong> ou com o símbolo <strong>Bø</strong> (bolinha cortada ao meio).
          </div>
        </section>

        <section>
          <div className="bg-indigo-600 text-white p-5 rounded-2xl">
            <h3 className="font-extrabold text-lg mb-1">🎯 Exercício Prático</h3>
            <p className="text-indigo-100 text-sm sm:text-base">
              Toque a progressão <strong>| C7M | Am7 | Dm7 | G7 |</strong> fazendo a nota
              fundamental com a mão esquerda no grave e as 4 notas completas com a mão direita.
            </p>
          </div>
        </section>
      </div>
    ),
    perguntas: [
      {
        pergunta: "1. Quais são as 4 notas que formam a estrutura de uma tétrade?",
        resposta: "Fundamental, Terça, Quinta e Sétima.",
      },
      {
        pergunta: "2. Quais graus do Campo Harmônico Maior recebem Sétima Maior (7M)?",
        resposta: "Apenas o I grau (C7M) e o IV grau (F7M).",
      },
      {
        pergunta: "3. O que significa o símbolo Bø nas cifras?",
        resposta: "É o acorde meio-diminuto Bm7(b5) (Si, Ré, Fá e Lá).",
      },
    ],
  },
  {
    id: "funcoes-harmonicas-03",
    titulo: "Funções Harmônicas: Tônica, Subdominante e Dominante",
    materia: "Intermediário • Harmonia",
    corTag: "bg-sky-100 text-sky-700",
    data: "Aula 03",
    resumo:
      "Entenda as sensações de repouso, movimento e tensão para substituir acordes com segurança.",
    renderConteudo: () => (
      <div className="space-y-7 text-slate-700 text-base sm:text-lg leading-relaxed">
        <section>
          <p>
            As <strong>funções harmônicas</strong> são as sensações de movimento, tensão ou repouso
            que cada acorde traz para a música. Conhecê-las permite substituir acordes sem perder o
            sentido da melodia.
          </p>
        </section>

        <section>
          <h2 className="font-bold text-lg sm:text-xl text-slate-900 mb-3">
            1. As 3 Funções e Seus Graus
          </h2>
          <div className="overflow-x-auto rounded-2xl border border-slate-200">
            <table className="w-full text-left border-collapse text-sm sm:text-base">
              <thead>
                <tr className="bg-slate-900 text-white">
                  <th className="p-3">Função</th>
                  <th className="p-3">Graus</th>
                  <th className="p-3">Sensação na Música</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                <tr className="bg-emerald-50/40">
                  <td className="p-3 font-bold text-emerald-900">Tônica</td>
                  <td className="p-3 font-extrabold">I, VI, III</td>
                  <td className="p-3">Repouso, estabilidade, conclusão (&quot;sensação de casa&quot;).</td>
                </tr>
                <tr className="bg-sky-50/40">
                  <td className="p-3 font-bold text-sky-900">Subdominante</td>
                  <td className="p-3 font-extrabold">IV, II</td>
                  <td className="p-3">Movimento, preparação suave, afastamento da tônica.</td>
                </tr>
                <tr className="bg-amber-50/40">
                  <td className="p-3 font-bold text-amber-900">Dominante</td>
                  <td className="p-3 font-extrabold">V, VII</td>
                  <td className="p-3">Tensão, instabilidade, pedido forte de resolução na Tônica.</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section>
          <h2 className="font-bold text-lg sm:text-xl text-slate-900 mb-3">
            2. Exemplos de Substituição no Tom de Dó Maior (C)
          </h2>
          <div className="space-y-3">
            <div className="bg-slate-50 border border-slate-200 p-4 rounded-2xl">
              <span className="text-xs font-bold uppercase text-slate-500">Base Tradicional (I - IV - V - I)</span>
              <div className="font-black text-slate-900 text-base sm:text-lg mt-1">
                | C (I) | F (IV) | G (V) | C (I) |
              </div>
            </div>
            <div className="bg-indigo-50 border border-indigo-200 p-4 rounded-2xl">
              <span className="text-xs font-bold uppercase text-indigo-600">Substituindo pelos Relativos (VI - II - VII - I)</span>
              <div className="font-black text-indigo-950 text-base sm:text-lg mt-1">
                | Am (VI) | Dm (II) | Bm7(b5) (VII) | C (I) |
              </div>
            </div>
            <div className="bg-sky-50 border border-sky-200 p-4 rounded-2xl">
              <span className="text-xs font-bold uppercase text-sky-600">Usando Tônica III (Em)</span>
              <div className="font-black text-sky-950 text-base sm:text-lg mt-1">
                | Em (III) | F (IV) | G (V) | C (I) |
              </div>
            </div>
          </div>
        </section>
      </div>
    ),
    perguntas: [
      {
        pergunta: "1. Qual função harmônica traz sensação de 'casa' e repouso?",
        resposta: "A função Tônica (graus I, VI e III).",
      },
      {
        pergunta: "2. Por qual acorde podemos substituir o IV grau (Fá) mantendo a função Subdominante?",
        resposta: "Pelo II grau menor (Dm em Dó Maior).",
      },
    ],
  },
  {
    id: "nashville-04",
    titulo: "Sistema Nashville & Mapa Harmônico",
    materia: "Intermediário • Leitura Rápida",
    corTag: "bg-amber-100 text-amber-700",
    data: "Aula 04",
    resumo:
      "Aprenda a ler cifras por números (1, 2m, 5, 6m) para mudar o tom de qualquer música na hora.",
    renderConteudo: () => (
      <div className="space-y-7 text-slate-700 text-base sm:text-lg leading-relaxed">
        <section>
          <h2 className="font-bold text-lg sm:text-xl text-slate-900 mb-3">
            1. O que é o Sistema Nashville?
          </h2>
          <p>
            Criado nos estúdios de Nashville (EUA), é um método que substitui o nome fixo das
            notas (C, Dm, G) por <strong>NÚMEROS (1, 2m, 5)</strong> baseados na posição do acorde
            dentro do Campo Harmônico. Se o cantor pedir para subir o tom na hora do culto ou show,
            os números continuam exatamente os mesmos!
          </p>
        </section>

        <section>
          <h2 className="font-bold text-lg sm:text-xl text-slate-900 mb-3">
            2. A Regra dos Graus Maiores e Menores
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-emerald-50 border border-emerald-200 p-4 rounded-2xl">
              <h3 className="font-bold text-emerald-950">Graus 1, 4 e 5 → Sempre MAIORES</h3>
              <p className="text-sm text-emerald-900 mt-1">
                Trazem som aberto, brilhante e firme. Em Dó: <strong>C (1), F (4), G (5)</strong>.
              </p>
            </div>
            <div className="bg-indigo-50 border border-indigo-200 p-4 rounded-2xl">
              <h3 className="font-bold text-indigo-950">Graus 2m, 3m e 6m → Sempre MENORES</h3>
              <p className="text-sm text-indigo-900 mt-1">
                Trazem sonoridade fechada e expressiva. Em Dó: <strong>Dm (2m), Em (3m), Am (6m)</strong>.
              </p>
            </div>
          </div>
        </section>

        <SimuladorNashville />
      </div>
    ),
    perguntas: [
      {
        pergunta: "1. Em qualquer tonalidade maior, quais números são sempre acordes MAIORES?",
        resposta: "Os graus 1, 4 e 5.",
      },
      {
        pergunta: "2. Se uma música é 1 - 5 - 6m - 4 no tom de Sol Maior (G), quais são os acordes?",
        resposta: "G (1) - D (5) - Em (6m) - C (4).",
      },
    ],
  },
  {
    id: "voicings-05",
    titulo: "O que são Voicings no Teclado?",
    materia: "Intermediário / Avançado • Técnica",
    corTag: "bg-purple-100 text-purple-700",
    data: "Aula 05",
    resumo:
      "Como distribuir e inverter as notas entre as mãos para tocar com suavidade, clareza e riqueza harmônica.",
    renderConteudo: () => (
      <div className="space-y-7 text-slate-700 text-base sm:text-lg leading-relaxed">
        <section>
          <h2 className="font-bold text-lg sm:text-xl text-slate-900 mb-3">
            1. O que é Voicing e qual o objetivo?
          </h2>
          <p>
            <strong>Voicing</strong> é a forma como organizamos e invertemos as notas de um acorde
            nas teclas. Em vez de dar pulos grandes com a mão direita, distribuímos as notas para
            conseguir <strong>suavidade</strong> (movimento mínimo dos dedos),{" "}
            <strong>clareza sonora</strong> e <strong>riqueza harmônica</strong> (7ªs e 9ªs).
          </p>
        </section>

        <section>
          <h2 className="font-bold text-lg sm:text-xl text-slate-900 mb-3">
            2. Loop Prático em Dó Maior: Dm7 - G7 - C7M - A7(4/9)
          </h2>
          <SimuladorVoicings />
          <div className="bg-amber-50 border-l-4 border-amber-400 p-4 rounded-r-2xl text-amber-900 text-sm sm:text-base">
            <strong>💡 Dica de Treino:</strong> Observe como na Mão Direita as notas quase não saem
            do lugar durante as trocas entre Dm7, G7, C7M e A7(4/9). Essa é a mágica do Voicing!
          </div>
        </section>
      </div>
    ),
    perguntas: [
      {
        pergunta: "1. Qual o papel da mão esquerda e da mão direita quando usamos voicings?",
        resposta:
          "A mão esquerda faz o baixo (notas fundamentais graves) e a mão direita monta as inversões e extensões (7ªs e 9ªs) na região média com movimentos curtos.",
      },
    ],
  },
  {
    id: "sofisticando-harmonia-06",
    titulo: "Sofisticando a Harmonia no Teclado (Tom de Sol Maior - G)",
    materia: "Intermediário / Avançado • Arranjo",
    corTag: "bg-rose-100 text-rose-700",
    data: "Aula 06",
    resumo:
      "Evolua a progressão | G | Em | C | D | usando inversões no baixo (D/F#, Em/D, C/E), extensões e empréstimo modal (Cm6).",
    renderConteudo: () => (
      <div className="space-y-7 text-slate-700 text-base sm:text-lg leading-relaxed">
        <section>
          <p>
            Vamos pegar a progressão base em Sol Maior: <strong>| G | Em | C | D |</strong> (I - VIm
            - IV - V) e evoluí-la em 3 níveis de sofisticação:
          </p>
        </section>

        <section className="space-y-4">
          <div className="bg-slate-50 border border-slate-200 p-5 rounded-2xl">
            <h3 className="font-bold text-slate-900 text-lg">
              Nível 1: Conduzindo o Baixo por Grau Conjunto (Sem pulos)
            </h3>
            <p className="text-sm sm:text-base mt-1 mb-3">
              Criamos uma linha de baixo descendente usando acordes invertidos:
            </p>
            <div className="font-black text-indigo-700 text-base sm:text-lg bg-white p-3 rounded-xl border border-slate-200">
              | G | D/F# | Em | Em/D | C | C/E | D |
            </div>
          </div>

          <div className="bg-indigo-50 border border-indigo-200 p-5 rounded-2xl">
            <h3 className="font-bold text-indigo-950 text-lg">
              Nível 2: Extensões Modernas (7M, 7 e 9)
            </h3>
            <p className="text-sm sm:text-base text-indigo-900 mt-1 mb-3">
              Transformamos tríades simples em tétrades com nona para deixar o timbre mais aberto:
            </p>
            <div className="font-black text-indigo-950 text-base sm:text-lg bg-white p-3 rounded-xl border border-indigo-200">
              | G7M | Em7(9) | C7M(9) | D7(sus4) → D7(9,13) |
            </div>
          </div>

          <div className="bg-rose-50 border border-rose-200 p-5 rounded-2xl">
            <h3 className="font-bold text-rose-950 text-lg">
              Nível 3: Dominante Secundário (B7/D#) & Empréstimo Modal (Cm6)
            </h3>
            <ul className="text-sm sm:text-base text-rose-900 space-y-2 mt-2">
              <li>
                • <strong>B7/D# (Preparação):</strong> Entra antes do Em. O baixo sobe meio tom
                (Ré#) empurrando o som direto para o Mi menor.
              </li>
              <li>
                • <strong>Cm6 (Subdominante Menor):</strong> Entra no lugar do C antes de voltar
                para o G (o Mi natural vira Mi bemol), criando uma resolução emotiva estilo cinema!
              </li>
            </ul>
          </div>
        </section>
      </div>
    ),
    perguntas: [
      {
        pergunta: "1. Qual acorde entra entre o G e o Em para criar uma linha descendente no baixo?",
        resposta: "O acorde de Ré com baixo em Fá sustenido (D/F#).",
      },
      {
        pergunta: "2. Qual acorde de Empréstimo Modal entra no lugar do C para dar um clima emotivo antes de voltar ao G?",
        resposta: "O Dó menor com sexta (Cm6).",
      },
    ],
  },
];