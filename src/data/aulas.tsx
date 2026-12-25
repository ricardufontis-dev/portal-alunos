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

  const janela = window as unknown as { __cadernoAudioCtx?: AudioContext };
  if (!janela.__cadernoAudioCtx) janela.__cadernoAudioCtx = new AudioCtx();
  const ctx = janela.__cadernoAudioCtx;
  if (ctx.state === "suspended") void ctx.resume();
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
  const [bpm, setBpm] = useState(80);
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
    }, Math.round(60000 / bpm));

    return () => clearInterval(intervalo);
  }, [tocando, bpm]);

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

      <label className="mb-4 flex items-center gap-3 text-sm font-bold text-sky-950">
        Andamento do metrônomo
        <input type="range" min={60} max={120} step={1} value={bpm} onChange={(e) => setBpm(Number(e.target.value))} className="flex-1 accent-sky-600" />
        <span className="min-w-16 text-right">{bpm} bpm</span>
      </label>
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


type NotaExercicio = { nome: string; freq: number; dedo?: string; preta?: boolean };

function TecladinhoExercicio({
  titulo,
  instrucao,
  notas,
  sequencia,
  rotuloSequencia = "Ouvir exercício",
  intervalo = 650,
  comMetronomo = false,
}: {
  titulo: string;
  instrucao: string;
  notas: NotaExercicio[];
  sequencia: number[][];
  rotuloSequencia?: string;
  intervalo?: number;
  comMetronomo?: boolean;
}) {
  const [bpm, setBpm] = useState(80);
  const [pulso, setPulso] = useState(false);
  const [ativas, setAtivas] = useState<number[]>([]);
  const [mensagem, setMensagem] = useState(instrucao);
  const brancas = notas.filter((n) => !n.preta);
  const pretas = notas.map((n, i) => ({ ...n, indice: i })).filter((n) => n.preta);

  const tocarIndices = (indices: number[]) => {
    setAtivas(indices);
    indices.forEach((i) => tocarFrequencia(notas[i].freq, 0.65));
    window.setTimeout(() => setAtivas([]), 420);
  };

  const tocarSequencia = () => {
    const passoMs = comMetronomo ? Math.round(60000 / bpm) : intervalo;
    sequencia.forEach((indices, passo) => {
      window.setTimeout(() => {
        if (comMetronomo) {
          tocarFrequencia(1568, 0.07);
          setPulso(true);
          window.setTimeout(() => setPulso(false), 130);
        }
        tocarIndices(indices);
        setMensagem(indices.map((i) => notas[i].nome).join(" + "));
      }, passo * passoMs);
    });
    window.setTimeout(() => setMensagem(instrucao), sequencia.length * passoMs + 500);
  };

  return (
    <div className="bg-slate-900 text-white p-4 sm:p-6 rounded-2xl shadow-md my-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div>
          <h4 className="font-bold text-sm sm:text-base">{titulo}</h4>
          <p className="text-xs sm:text-sm text-slate-300 mt-1">{mensagem}</p>
        </div>
        <button
          type="button"
          onClick={tocarSequencia}
          className="cursor-pointer touch-manipulation shrink-0 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-sm min-h-[44px]"
        >
          ▶ {rotuloSequencia}
        </button>
      </div>
      <div className="relative h-44 sm:h-52 select-none bg-slate-800 p-1.5 sm:p-2 rounded-xl overflow-hidden">
        <div className="flex gap-1 h-full">
          {brancas.map((nota) => {
            const indice = notas.indexOf(nota);
            return (
              <button
                key={`${nota.nome}-${indice}`}
                type="button"
                onClick={() => { tocarIndices([indice]); setMensagem(nota.nome); }}
                className={`cursor-pointer touch-manipulation flex-1 rounded-b-xl flex flex-col justify-end items-center pb-2.5 font-extrabold text-[11px] sm:text-sm transition-colors ${ativas.includes(indice) ? "bg-amber-300 text-slate-950" : "bg-white text-slate-800 active:bg-amber-100"}`}
              >
                <span>{nota.nome}</span>
                {nota.dedo && <span className="text-[10px] font-bold opacity-70">{nota.dedo}</span>}
              </button>
            );
          })}
        </div>
        {pretas.map((nota) => {
          const posicaoBranca = notas.slice(0, nota.indice).filter((n) => !n.preta).length;
          return (
            <button
              key={`${nota.nome}-${nota.indice}`}
              type="button"
              onClick={() => { tocarIndices([nota.indice]); setMensagem(nota.nome); }}
              style={{ left: `${(posicaoBranca / brancas.length) * 100}%` }}
              className={`cursor-pointer touch-manipulation absolute top-1.5 sm:top-2 w-[8%] min-w-8 h-[58%] -translate-x-1/2 rounded-b-lg flex flex-col justify-end items-center pb-2 font-bold text-[9px] sm:text-[11px] shadow-md z-10 ${ativas.includes(nota.indice) ? "bg-amber-500 text-slate-950" : "bg-slate-950 text-slate-200 active:bg-amber-600"}`}
            >
              <span>{nota.nome}</span>
            </button>
          );
        })}
      </div>
      {comMetronomo && (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <span className={`h-3.5 w-3.5 rounded-full transition-all ${pulso ? "bg-amber-400 scale-150" : "bg-slate-600"}`} />
          <span className="text-xs sm:text-sm font-bold text-slate-200">Metrônomo junto com o exercício: uma nota por clique</span>
          <label className="flex flex-1 min-w-52 items-center gap-2 text-xs sm:text-sm font-bold">
            Andamento
            <input type="range" min={60} max={120} step={1} value={bpm} onChange={(e) => setBpm(Number(e.target.value))} className="flex-1 accent-amber-500" />
            <span className="min-w-14 text-right">{bpm} bpm</span>
          </label>
        </div>
      )}
    </div>
  );
}


function MetronomoInterativo() {
  const [bpm, setBpm] = useState(80);
  const [ligado, setLigado] = useState(false);
  const [pulso, setPulso] = useState(false);
  useEffect(() => {
    if (!ligado) { setPulso(false); return; }
    const clicar = () => { tocarFrequencia(880, 0.08); setPulso(true); window.setTimeout(() => setPulso(false), 120); };
    clicar();
    const id = window.setInterval(clicar, Math.round(60000 / bpm));
    return () => window.clearInterval(id);
  }, [ligado, bpm]);
  return (
    <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 sm:p-5 my-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className={`h-4 w-4 rounded-full transition-all ${pulso ? "bg-amber-500 scale-125" : "bg-amber-200"}`} />
          <div>
            <h4 className="font-black text-amber-950 text-sm sm:text-base">Metrônomo interativo</h4>
            <p className="text-xs sm:text-sm text-amber-800">Uma nota por clique. Comece em 80 bpm.</p>
          </div>
        </div>
        <button type="button" onClick={() => setLigado((v) => !v)} className={`cursor-pointer px-4 py-2.5 rounded-xl font-black text-sm min-h-[44px] ${ligado ? "bg-red-600 text-white" : "bg-amber-500 text-slate-950"}`}>
          {ligado ? "Desligar metrônomo" : "Ligar metrônomo"}
        </button>
      </div>
      <label className="mt-4 flex items-center gap-3 text-sm font-bold text-amber-950">
        Andamento
        <input type="range" min={60} max={120} step={1} value={bpm} onChange={(e) => setBpm(Number(e.target.value))} className="flex-1 accent-amber-600" />
        <span className="min-w-16 text-right">{bpm} bpm</span>
      </label>
    </div>
  );
}

function EscalasMaioresInterativas() {
  const escalas: Record<string, { notas: string[]; raiz: number }> = {
    "Dó": { notas: ["Dó", "Ré", "Mi", "Fá", "Sol", "Lá", "Si", "Dó"], raiz: 261.63 },
    "Ré": { notas: ["Ré", "Mi", "Fá#", "Sol", "Lá", "Si", "Dó#", "Ré"], raiz: 293.66 },
    "Mi": { notas: ["Mi", "Fá#", "Sol#", "Lá", "Si", "Dó#", "Ré#", "Mi"], raiz: 329.63 },
    "Fá": { notas: ["Fá", "Sol", "Lá", "Si♭", "Dó", "Ré", "Mi", "Fá"], raiz: 349.23 },
    "Sol": { notas: ["Sol", "Lá", "Si", "Dó", "Ré", "Mi", "Fá#", "Sol"], raiz: 392 },
    "Lá": { notas: ["Lá", "Si", "Dó#", "Ré", "Mi", "Fá#", "Sol#", "Lá"], raiz: 440 },
    "Si": { notas: ["Si", "Dó#", "Ré#", "Mi", "Fá#", "Sol#", "Lá#", "Si"], raiz: 493.88 },
    "Ré♭": { notas: ["Ré♭", "Mi♭", "Fá", "Sol♭", "Lá♭", "Si♭", "Dó", "Ré♭"], raiz: 277.18 },
    "Mi♭": { notas: ["Mi♭", "Fá", "Sol", "Lá♭", "Si♭", "Dó", "Ré", "Mi♭"], raiz: 311.13 },
    "Fá#": { notas: ["Fá#", "Sol#", "Lá#", "Si", "Dó#", "Ré#", "Mi#", "Fá#"], raiz: 369.99 },
    "Sol♭": { notas: ["Sol♭", "Lá♭", "Si♭", "Dó♭", "Ré♭", "Mi♭", "Fá", "Sol♭"], raiz: 369.99 },
    "Lá♭": { notas: ["Lá♭", "Si♭", "Dó", "Ré♭", "Mi♭", "Fá", "Sol", "Lá♭"], raiz: 415.3 },
    "Si♭": { notas: ["Si♭", "Dó", "Ré", "Mi♭", "Fá", "Sol", "Lá", "Si♭"], raiz: 466.16 },
  };
  const [tom, setTom] = useState("Dó");
  const [escondida, setEscondida] = useState(false);
  const [ativa, setAtiva] = useState(-1);
  const atual = escalas[tom];
  const passos = [0, 2, 4, 5, 7, 9, 11, 12];
  return (
    <div className="bg-indigo-50 border border-indigo-200 rounded-2xl p-4 sm:p-6 my-6">
      <h4 className="font-bold text-indigo-950 text-sm sm:text-base mb-3">Escolha a tonalidade e ouça a escala</h4>
      <select value={tom} onChange={(e) => setTom(e.target.value)} className="w-full rounded-xl border border-indigo-300 bg-white px-3 py-3 font-bold text-slate-800">
        {Object.keys(escalas).map((nome) => <option key={nome} value={nome}>{nome} maior</option>)}
      </select>
      <div className="flex flex-wrap justify-center gap-1.5 my-4">
        {atual.notas.map((nota, i) => (
          <span key={`${nota}-${i}`} className={`rounded-lg px-2.5 py-2 font-black ${ativa === i ? "bg-amber-300 text-slate-950" : "bg-white text-indigo-950"}`}>{escondida ? "?" : nota}</span>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => passos.forEach((passo, i) => window.setTimeout(() => { setAtiva(i); tocarFrequencia(atual.raiz * Math.pow(2, passo / 12), 0.65); }, i * 480))} className="cursor-pointer px-4 py-2.5 rounded-xl bg-indigo-700 text-white font-black text-sm min-h-[44px]">▶ Ouvir escala</button>
        <button type="button" onClick={() => setEscondida((v) => !v)} className="cursor-pointer px-4 py-2.5 rounded-xl bg-white border border-indigo-300 text-indigo-800 font-black text-sm min-h-[44px]">Esconder / mostrar</button>
      </div>
    </div>
  );
}

function SecaoObjetiva({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="font-bold text-lg sm:text-xl text-slate-900 mb-3">{titulo}</h2>
      {children}
    </section>
  );
}

function ListaObjetiva({ itens }: { itens: React.ReactNode[] }) {
  return (
    <ul className="space-y-2.5 bg-slate-50 p-4 sm:p-5 rounded-2xl border border-slate-200 text-sm sm:text-base">
      {itens.map((item, i) => <li key={i}>• {item}</li>)}
    </ul>
  );
}

function MetaAula({ children }: { children: React.ReactNode }) {
  return <div className="bg-emerald-50 border-l-4 border-emerald-500 p-4 rounded-r-2xl text-emerald-950 text-sm sm:text-base"><strong>Meta:</strong> {children}</div>;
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


export const MODULOS_FUNDAMENTOS: { numero: number; nome: string }[] = [
  { numero: 1, nome: "Fundamentos" },
  { numero: 2, nome: "Tipos de Acordes" },
  { numero: 3, nome: "Aprenda 10 Músicas" },
  { numero: 4, nome: "Noções Básicas de Teoria Musical" },
  { numero: 5, nome: "Dedilhado, Arpejos e Acompanhamento" },
  { numero: 6, nome: "Exercícios de Mecânica" },
  { numero: 7, nome: "Tocando em Todos os Tons" },
  { numero: 8, nome: "Tirando Músicas de Ouvido" },
  { numero: 9, nome: "Colocando Sentimento" },
];

export function moduloDaAula(id: string): number | null {
  if (id === "teclado-01" || id.startsWith("fundamentos-")) return 1;
  const match = id.match(/^m(\d{2})-a\d{2}$/);
  if (!match) return null;
  const interno = Number(match[1]);
  // IDs internos m08/m09/m10 exibem como Módulos 7/8/9 (o 7 original foi pulado).
  return interno >= 8 ? interno - 1 : interno;
}

// ===== Componentes interativos das aulas dos Módulos 2 a 9 =====
// Cada interação tem o objetivo da aula: tocar, ouvir, comparar e ver a figura.
const freqSemi = (semi: number) => 261.63 * Math.pow(2, semi / 12);
const NOMES_SEMI = ["Dó", "Dó#", "Ré", "Ré#", "Mi", "Fá", "Fá#", "Sol", "Sol#", "Lá", "Lá#", "Si"];
const nomeSemi = (semi: number) => NOMES_SEMI[((semi % 12) + 12) % 12];
function tocarSemi(semi: number, dur = 0.8) { tocarFrequencia(freqSemi(semi), dur); }
function tocarAcordesSemi(semis: number[], dur = 1.2) { semis.forEach((s) => tocarSemi(s, dur)); }

function TecladoVisual({ titulo, instrucao, destaques = [], rotulos = {}, oitavas = 2, onTocar }: {
  titulo: string; instrucao: string; destaques?: number[]; rotulos?: Record<number, string>; oitavas?: number; onTocar?: (semi: number) => void;
}) {
  const [ativa, setAtiva] = useState<number | null>(null);
  const brancas: number[] = []; const pretas: number[] = [];
  for (let s = 0; s <= oitavas * 12; s++) ([1, 3, 6, 8, 10].includes(s % 12) ? pretas : brancas).push(s);
  const tocar = (s: number) => { setAtiva(s); tocarSemi(s); onTocar?.(s); window.setTimeout(() => setAtiva(null), 450); };
  return (
    <div className="bg-slate-900 text-white p-4 sm:p-6 rounded-2xl shadow-md my-6">
      <h4 className="font-bold text-sm sm:text-base">{titulo}</h4>
      <p className="text-xs sm:text-sm text-slate-300 mt-1 mb-4">{instrucao}</p>
      <div className="relative h-40 sm:h-48 select-none bg-slate-800 p-1.5 rounded-xl overflow-hidden">
        <div className="flex gap-1 h-full">
          {brancas.map((s) => (
            <button key={s} type="button" onClick={() => tocar(s)} className={`cursor-pointer touch-manipulation flex-1 rounded-b-xl flex flex-col justify-end items-center pb-2 font-extrabold text-[10px] sm:text-xs ${ativa === s ? "bg-amber-300 text-slate-950" : destaques.includes(s) ? "bg-indigo-300 text-indigo-950" : "bg-white text-slate-800"}`}>
              <span>{rotulos[s] ?? nomeSemi(s)}</span>
            </button>
          ))}
        </div>
        {pretas.map((s) => {
          const pos = brancas.filter((b) => b < s).length;
          return (
            <button key={s} type="button" onClick={() => tocar(s)} style={{ left: `${(pos / brancas.length) * 100}%` }} className={`cursor-pointer touch-manipulation absolute top-1.5 w-[7%] min-w-7 h-[58%] -translate-x-1/2 rounded-b-lg flex flex-col justify-end items-center pb-1.5 font-bold text-[9px] shadow-md z-10 ${ativa === s ? "bg-amber-500 text-slate-950" : destaques.includes(s) ? "bg-indigo-600 text-white" : "bg-slate-950 text-slate-200"}`}>
              <span>{rotulos[s] ?? nomeSemi(s)}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function BlocosNotas({ titulo, blocos }: { titulo: string; blocos: { rotulo: string; notas: string[]; semis: number[]; legenda?: string }[] }) {
  const [ativo, setAtivo] = useState(-1);
  return (
    <div className="bg-indigo-50 border border-indigo-200 rounded-2xl p-4 sm:p-6 my-6">
      <h4 className="font-bold text-indigo-950 text-sm sm:text-base mb-3">{titulo}</h4>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {blocos.map((b, i) => (
          <button key={i} type="button" onClick={() => { setAtivo(i); tocarAcordesSemi(b.semis, 1.4); }} className={`cursor-pointer touch-manipulation text-left rounded-2xl border-2 p-4 transition-all ${ativo === i ? "bg-indigo-700 border-indigo-700 text-white shadow-lg" : "bg-white border-indigo-200 text-slate-800 hover:border-indigo-400"}`}>
            <span className={`text-xs font-black uppercase tracking-wide ${ativo === i ? "text-amber-300" : "text-indigo-600"}`}>{b.rotulo}</span>
            <span className="flex flex-wrap gap-1.5 mt-2">
              {b.notas.map((n, j) => <span key={j} className={`rounded-lg px-2.5 py-1.5 font-black text-sm ${ativo === i ? "bg-white/20" : "bg-indigo-100 text-indigo-950"}`}>{n}</span>)}
            </span>
            {b.legenda && <span className={`block text-xs sm:text-sm mt-2 ${ativo === i ? "text-indigo-100" : "text-slate-600"}`}>{b.legenda}</span>}
            <span className="block text-xs font-black mt-2">▶ tocar e ouvir</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function ComparacaoNotas() {
  const pares = [
    { a: "Dó#", b: "Ré♭", semi: 1 }, { a: "Ré#", b: "Mi♭", semi: 3 }, { a: "Fá#", b: "Sol♭", semi: 6 },
    { a: "Sol#", b: "Lá♭", semi: 8 }, { a: "Lá#", b: "Si♭", semi: 10 },
  ];
  const [sel, setSel] = useState(0);
  return (
    <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 sm:p-6 my-6">
      <h4 className="font-bold text-amber-950 text-sm sm:text-base mb-1">Mesma tecla, dois nomes</h4>
      <p className="text-xs sm:text-sm text-amber-900 mb-4">Toque num par: os dois nomes apontam para a <strong>mesma tecla preta</strong>. Isso se chama enarmonia.</p>
      <div className="flex flex-wrap gap-2">
        {pares.map((p, i) => (
          <button key={i} type="button" onClick={() => { setSel(i); tocarSemi(p.semi, 1); }} className={`cursor-pointer touch-manipulation rounded-xl px-4 py-3 font-black text-base sm:text-lg min-h-[48px] ${sel === i ? "bg-amber-500 text-slate-950 shadow" : "bg-white text-slate-800 border border-amber-300"}`}>
            {p.a} <span className="mx-1.5 font-black">=</span> {p.b}
          </button>
        ))}
      </div>
      <p className="mt-4 text-center text-xl sm:text-2xl font-black text-amber-950">{pares[sel].a} <span className="mx-2">=</span> {pares[sel].b}</p>
      <p className="text-center text-sm text-amber-900">Subiu meio tom do nome de baixo, ou desceu meio tom do nome de cima: cai na mesma tecla.</p>
    </div>
  );
}

function TabelaCifrasInterativa() {
  const linhas = [
    { cifra: "A", nota: "Lá", semi: 9 }, { cifra: "B", nota: "Si", semi: 11 }, { cifra: "C", nota: "Dó", semi: 12 },
    { cifra: "D", nota: "Ré", semi: 14 }, { cifra: "E", nota: "Mi", semi: 16 }, { cifra: "F", nota: "Fá", semi: 17 }, { cifra: "G", nota: "Sol", semi: 19 },
  ];
  const [sel, setSel] = useState(2);
  const atual = linhas[sel];
  return (
    <div className="my-6">
      <div className="overflow-hidden rounded-2xl border border-indigo-200">
        <table className="w-full text-center border-collapse text-base sm:text-lg">
          <thead><tr className="bg-indigo-700 text-white"><th className="p-3">Cifra</th><th className="p-3">É a nota</th><th className="p-3">Ouvir</th></tr></thead>
          <tbody>
            {linhas.map((l, i) => (
              <tr key={l.cifra} onClick={() => { setSel(i); tocarSemi(l.semi, 1); }} className={`cursor-pointer ${sel === i ? "bg-amber-200 font-black" : i % 2 ? "bg-indigo-50" : "bg-white"}`}>
                <td className="p-3 text-xl font-black text-indigo-950">{l.cifra}</td>
                <td className="p-3 font-bold">{l.nota}</td>
                <td className="p-3">▶</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-4 text-center text-xl sm:text-2xl font-black text-indigo-950">Toquei a cifra {atual.cifra} <span className="mx-2">=</span> nota {atual.nota}</p>
      <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-2 text-sm sm:text-base"><p className="bg-indigo-700 text-white rounded-xl p-3"><strong>m = menor.</strong> É o primeiro sinal para aprender: C é Dó maior, Cm é Dó menor.</p><p className="bg-indigo-50 rounded-xl p-3"><strong>Sem letra depois = maior.</strong> C, D, G são acordes maiores.</p><p className="bg-amber-50 rounded-xl p-3"><strong>Enfeites vêm depois:</strong> # sustenido e ♭ bemol mudam a nota meio tom.</p></div>
      <TecladoVisual titulo={`A cifra ${atual.cifra} no teclado`} instrucao={`A tecla acesa é o ${atual.nota}. Toque nas linhas da tabela e veja a tecla mudar.`} destaques={[atual.semi]} />
    </div>
  );
}

function InversoesInterativas() {
  const [tipo, setTipo] = useState<"triade" | "tetrade">("triade");
  const tetrade = [
    { rotulo: "Posição fundamental", notas: ["Dó (fundamental)", "Mi (terça)", "Sol (quinta)", "Si (sétima)"], semis: [0, 4, 7, 11], legenda: "Começa pela fundamental, a nota que dá nome ao acorde: Dó7M." },
    { rotulo: "1ª inversão", notas: ["Mi (terça)", "Sol (quinta)", "Si (sétima)", "Dó (fundamental)"], semis: [4, 7, 11, 12], legenda: "A fundamental subiu uma oitava. Começa pela terça." },
    { rotulo: "2ª inversão", notas: ["Sol (quinta)", "Si (sétima)", "Dó (fundamental)", "Mi (terça)"], semis: [7, 11, 12, 16], legenda: "Agora começa pela quinta." },
    { rotulo: "3ª inversão", notas: ["Si (sétima)", "Dó (fundamental)", "Mi (terça)", "Sol (quinta)"], semis: [11, 12, 16, 19], legenda: "Começa pela sétima. É o mesmo acorde, só mudou a ordem." },
  ];
  const triade = [
    { rotulo: "Posição fundamental", notas: ["Dó (fundamental)", "Mi (terça)", "Sol (quinta)"], semis: [0, 4, 7], legenda: "Acorde de Dó maior: Dó – Mi – Sol." },
    { rotulo: "1ª inversão", notas: ["Mi (terça)", "Sol (quinta)", "Dó (fundamental)"], semis: [4, 7, 12], legenda: "Começa pela terça." },
    { rotulo: "2ª inversão", notas: ["Sol (quinta)", "Dó (fundamental)", "Mi (terça)"], semis: [7, 12, 16], legenda: "Começa pela quinta." },
  ];
  return (
    <div>
      <div className="flex flex-wrap gap-2 my-4">
        <button type="button" onClick={() => setTipo("triade")} className={`cursor-pointer px-4 py-2.5 rounded-xl font-black text-sm min-h-[44px] ${tipo === "triade" ? "bg-indigo-700 text-white" : "bg-white border border-indigo-300 text-indigo-800"}`}>Tríade (3 notas)</button>
        <button type="button" onClick={() => setTipo("tetrade")} className={`cursor-pointer px-4 py-2.5 rounded-xl font-black text-sm min-h-[44px] ${tipo === "tetrade" ? "bg-indigo-700 text-white" : "bg-white border border-indigo-300 text-indigo-800"}`}>Tétrade (4 notas, com sétima)</button>
      </div>
      <BlocosNotas titulo="Toque cada bloquinho e ouça a inversão" blocos={tipo === "triade" ? triade : tetrade} />
      <p className="text-sm sm:text-base bg-emerald-50 border-l-4 border-emerald-500 p-4 rounded-r-2xl text-emerald-950"><strong>Para que serve?</strong> Ligar um acorde no outro sem pular longe com a mão. O som fica mais juntinho e profissional.</p>
    </div>
  );
}

// Parser simples de cifra para tocar o acorde (aproximação didática)
const RAIZ_SEMI: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
function semisDoAcorde(cifra: string): number[] {
  const m = cifra.trim().match(/^([A-G])(#|b)?(.*)$/);
  if (!m) return [0, 4, 7];
  let raiz = RAIZ_SEMI[m[1]] + (m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0);
  const resto = m[3] || "";
  const menor = /^m(?!aj)/.test(resto);
  const sus4 = /sus4/.test(resto);
  let intervalos = sus4 ? [0, 5, 7] : menor ? [0, 3, 7] : [0, 4, 7];
  if (/7M|maj7/.test(resto)) intervalos = [...intervalos, 11];
  else if (/7/.test(resto)) intervalos = [...intervalos, 10];
  if (/9/.test(resto)) intervalos = [0, ...(menor ? [3] : []), 7, 14]; // nona sem terça, como na aula
  const baixo = cifra.split("/")[1];
  const semis = intervalos.map((i) => raiz + i);
  if (baixo) {
    const bm = baixo.match(/^([A-G])(#|b)?/);
    if (bm) semis.unshift(RAIZ_SEMI[bm[1]] + (bm[2] === "#" ? 1 : bm[2] === "b" ? -1 : 0) - 12);
  } else semis.unshift(raiz - 12);
  return semis;
}

function AcordesMusicaInterativo({ secoes }: { secoes: { nome: string; acordes: string[] }[] }) {
  const [ativo, setAtivo] = useState<string | null>(null);
  const tocarProgressao = (acordes: string[]) => acordes.forEach((a, i) => window.setTimeout(() => { setAtivo(a + i); tocarAcordesSemi(semisDoAcorde(a), 1.6); }, i * 1100));
  return (
    <div className="bg-white border border-indigo-200 rounded-2xl p-4 sm:p-6 my-6">
      <h4 className="font-bold text-indigo-950 text-sm sm:text-base mb-1">A música dentro dos compassos</h4>
      <p className="text-xs sm:text-sm text-slate-600 mb-4">Cada caixinha é um compasso. Toque num acorde para ouvir, ou toque ▶ para ouvir a parte inteira.</p>
      {secoes.map((secao) => (
        <div key={secao.nome} className="mb-5">
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="font-black text-indigo-950">{secao.nome}</span>
            <button type="button" onClick={() => tocarProgressao(secao.acordes)} className="cursor-pointer px-3 py-2 rounded-xl bg-amber-500 text-slate-950 font-black text-xs sm:text-sm min-h-[40px]">▶ ouvir esta parte</button>
          </div>
          <div className="relative">
            {[0, 1, 2, 3, 4].map((l) => <div key={l} className="absolute left-0 right-0 border-t border-slate-300" style={{ top: `${12 + l * 14}px` }} />)}
            <div className="relative flex flex-wrap">
              {secao.acordes.map((acorde, i) => (
                <button key={i} type="button" onClick={() => { setAtivo(acorde + i); tocarAcordesSemi(semisDoAcorde(acorde), 1.6); }} className={`cursor-pointer touch-manipulation flex-1 min-w-20 border-l-2 border-slate-500 px-2 py-5 text-center font-black text-base sm:text-xl ${ativo === acorde + i ? "bg-amber-200 text-slate-950" : "text-indigo-950 hover:bg-indigo-50"}`}>
                  {acorde}
                </button>
              ))}
              <div className="border-l-4 border-slate-700 w-1" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function PautaInterativa({ modo }: { modo: "claves" | "figuras" | "simbolos" | "armadura" }) {
  const [msg, setMsg] = useState("Toque nas notas e símbolos da pauta.");
  const notasPauta = [
    { nome: "Mi", y: 64, semi: 4 }, { nome: "Fá", y: 57, semi: 5 }, { nome: "Sol", y: 50, semi: 7 },
    { nome: "Lá", y: 43, semi: 9 }, { nome: "Si", y: 36, semi: 11 }, { nome: "Dó", y: 29, semi: 12 },
    { nome: "Ré", y: 22, semi: 14 }, { nome: "Mi", y: 15, semi: 16 }, { nome: "Fá", y: 8, semi: 17 },
  ];
  const figuras = [
    { nome: "Semibreve", tempos: "4 tempos", simbolo: "𝅝", dur: 4 }, { nome: "Mínima", tempos: "2 tempos", simbolo: "𝅗𝅥", dur: 2 },
    { nome: "Semínima", tempos: "1 tempo", simbolo: "𝅘𝅥", dur: 1 }, { nome: "Colcheia", tempos: "½ tempo", simbolo: "𝅘𝅥𝅮", dur: 0.5 },
    { nome: "Semicolcheia", tempos: "¼ de tempo", simbolo: "𝅘𝅥𝅯", dur: 0.25 },
  ];
  if (modo === "figuras") return (
    <div className="bg-white border border-indigo-200 rounded-2xl p-4 sm:p-6 my-6">
      <h4 className="font-bold text-indigo-950 mb-1">Figuras: cada uma vale metade da anterior</h4>
      <p className="text-xs sm:text-sm text-slate-600 mb-4">Toque numa figura e ouça quanto tempo ela dura. As pausas têm os mesmos valores, só que em silêncio.</p>
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
        {figuras.map((f) => (
          <button key={f.nome} type="button" onClick={() => { tocarSemi(12, f.dur * 0.9); setMsg(`${f.nome}: vale ${f.tempos}.`); }} className="cursor-pointer touch-manipulation rounded-2xl border-2 border-indigo-200 bg-indigo-50 p-3 text-center hover:border-indigo-500 min-h-[96px]">
            <span className="block text-4xl leading-none">{f.simbolo}</span>
            <span className="block font-black text-sm mt-2">{f.nome}</span>
            <span className="block text-xs font-bold text-indigo-700">{f.tempos}</span>
          </button>
        ))}
      </div>
      <p className="mt-4 text-center font-black text-indigo-950">{msg}</p>
    </div>
  );
  return (
    <div className="bg-white border border-indigo-200 rounded-2xl p-4 sm:p-6 my-6">
      <h4 className="font-bold text-indigo-950 mb-1">{modo === "armadura" ? "Armadura de clave: os # e ♭ logo no começo" : modo === "simbolos" ? "Símbolos na pauta" : "A pauta: 5 linhas e 4 espaços"}</h4>
      <p className="text-xs sm:text-sm text-slate-600 mb-3">{modo === "armadura" ? "Eles avisam o tom da música. Ex.: 1 sustenido (Fá#) = Sol maior. Toque para ouvir o Fá#." : "Toque nas bolinhas: cada altura na pauta é uma nota. Subiu na pauta, subiu o som."}</p>
      <svg viewBox={modo === "claves" ? "0 0 640 205" : "0 0 640 110"} className="w-full" role="img" aria-label="Pauta musical interativa">
        {[8, 22, 36, 50, 64].map((y) => <line key={y} x1="10" y1={y} x2="630" y2={y} stroke="#64748b" strokeWidth="1.5" />)}
        <text x="8" y="78" fontSize="92" fill="#312e81">𝄞</text>
        {modo === "claves" && <>{[118, 132, 146, 160, 174].map((y) => <line key={y} x1="10" y1={y} x2="630" y2={y} stroke="#64748b" strokeWidth="1.5" />)}<text x="14" y="168" fontSize="72" fill="#312e81">𝄢</text><text x="120" y="200" fontSize="16" fontWeight="bold" fill="#312e81">Clave de Fá: mão esquerda, notas graves</text></>}
        {modo === "armadura" && <text x="72" y="28" fontSize="34" fontWeight="bold" fill="#b45309" onClick={() => { tocarSemi(6, 1); setMsg("Fá# na pauta: armadura de Sol maior (1 sustenido)."); }} style={{ cursor: "pointer" }}>#</text>}
        {modo === "simbolos" && <>
          <text x="430" y="30" fontSize="30" fill="#312e81">𝄽</text>
          <text x="480" y="30" fontSize="30" fill="#312e81">♮</text>
          <text x="530" y="30" fontSize="34" fill="#312e81">𝄐</text>
        </>}
        {notasPauta.map((n, i) => (
          <g key={i} onClick={() => { tocarSemi(n.semi, 0.9); setMsg(`Esta bolinha é o ${n.nome}.`); }} style={{ cursor: "pointer" }}>
            <ellipse cx={120 + i * 56} cy={n.y} rx="13" ry="9" fill="#4338ca" transform={`rotate(-15 ${120 + i * 56} ${n.y})`} />
            <line x1={132 + i * 56} y1={n.y} x2={132 + i * 56} y2={n.y - 34} stroke="#4338ca" strokeWidth="2.5" />
            <text x={120 + i * 56} y="98" textAnchor="middle" fontSize="15" fontWeight="bold" fill="#312e81">{n.nome}</text>
          </g>
        ))}
      </svg>
      <p className="mt-2 text-center font-black text-indigo-950">{msg}</p>
      {modo === "claves" && <p className="text-sm text-slate-700 mt-2"><strong>Clave de Sol (𝄞)</strong> fica na pauta da mão direita. <strong>Clave de Fá (𝄢)</strong> fica na pauta da mão esquerda, para as notas graves.</p>}
      {modo === "simbolos" && <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mt-3 text-sm">
        <p className="bg-indigo-50 rounded-xl p-3"><strong>Ligadura:</strong> junta duas notas somando o tempo.</p>
        <p className="bg-indigo-50 rounded-xl p-3"><strong>Ponto de aumento:</strong> nota ganha metade do seu valor.</p>
        <p className="bg-indigo-50 rounded-xl p-3"><strong>Bequadro ♮:</strong> cancela um # ou ♭. <strong>Fermata 𝄐:</strong> segura a nota.</p>
      </div>}
    </div>
  );
}

function CompassoFigura({ inicial = "4/4" }: { inicial?: string }) {
  const opcoes: Record<string, { tempos: number; figura: string; descricao: string; acentos: number[] }> = {
    "4/4": { tempos: 4, figura: "semínima (𝅘𝅥)", descricao: "4 tempos por compasso, cada tempo vale uma semínima. É o mais usado nas músicas.", acentos: [0] },
    "3/4": { tempos: 3, figura: "semínima (𝅘𝅥)", descricao: "3 tempos por compasso: o ritmo da valsa. Forte, fraco, fraco.", acentos: [0] },
    "6/8": { tempos: 6, figura: "colcheia (𝅘𝅥𝅮)", descricao: "6 tempos de colcheia por compasso, sentidos em 2 grupos de 3: 1-2-3, 4-5-6.", acentos: [0, 3] },
    "2/4": { tempos: 2, figura: "semínima (𝅘𝅥)", descricao: "2 tempos por compasso, como uma marcha: esquerda, direita.", acentos: [0] },
  };
  const [formula, setFormula] = useState(inicial);
  const [ativo, setAtivo] = useState(-1);
  const [tocando, setTocando] = useState(false);
  const [volta, setVolta] = useState(0);
  const timers = React.useRef<number[]>([]);
  const atual = opcoes[formula];
  const parar = () => { timers.current.forEach((t) => window.clearTimeout(t)); timers.current = []; setAtivo(-1); setTocando(false); setVolta(0); };
  useEffect(() => () => { timers.current.forEach((t) => window.clearTimeout(t)); }, []);
  const tocar = () => { parar(); setTocando(true); const VOLTAS = 5; for (let v = 0; v < VOLTAS; v++) for (let i = 0; i < atual.tempos; i++) timers.current.push(window.setTimeout(() => { setVolta(v + 1); setAtivo(i); tocarFrequencia(atual.acentos.includes(i) ? 1046 : 784, 0.12); }, (v * atual.tempos + i) * 550)); timers.current.push(window.setTimeout(() => { setAtivo(-1); setTocando(false); setVolta(0); }, VOLTAS * atual.tempos * 550 + 300)); };
  const [cima, baixo] = formula.split("/");
  return (
    <div className="bg-white border border-indigo-200 rounded-2xl p-4 sm:p-6 my-6">
      <h4 className="font-bold text-indigo-950 mb-3">Fórmula de compasso, desenhada</h4>
      <div className="flex flex-wrap gap-2 mb-4">
        {Object.keys(opcoes).map((f) => <button key={f} type="button" onClick={() => { parar(); setFormula(f); }} className={`cursor-pointer px-4 py-2.5 rounded-xl font-black min-h-[44px] ${formula === f ? "bg-indigo-700 text-white" : "bg-indigo-50 text-indigo-900 border border-indigo-200"}`}>{f}</button>)}
      </div>
      <div className="flex items-center gap-4 sm:gap-6">
        <div className="text-center shrink-0">
          <div className="text-5xl sm:text-6xl font-black leading-none text-indigo-950">{cima}</div>
          <div className="border-t-4 border-indigo-950 my-1" />
          <div className="text-5xl sm:text-6xl font-black leading-none text-indigo-950">{baixo}</div>
        </div>
        <div className="text-sm sm:text-base space-y-2">
          <p><strong>Número de cima ({cima}):</strong> quantos tempos cabem em cada compasso.</p>
          <p><strong>Número de baixo ({baixo}):</strong> qual figura vale 1 tempo. Aqui é a {atual.figura}.</p>
          <p className="text-slate-600">{atual.descricao}</p>
        </div>
      </div>
      <div className="flex gap-1.5 mt-5">
        {Array.from({ length: atual.tempos }).map((_, i) => (
          <div key={i} className={`flex-1 rounded-xl py-4 text-center font-black text-lg transition-all ${ativo === i ? "bg-amber-400 text-slate-950 scale-105" : atual.acentos.includes(i) ? "bg-indigo-700 text-white" : "bg-indigo-100 text-indigo-950"}`}>{i + 1}</div>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-3 mt-4">
        <button type="button" onClick={tocar} className="cursor-pointer px-4 py-2.5 rounded-xl bg-amber-500 text-slate-950 font-black text-sm min-h-[44px]">▶ Ouvir e contar os tempos (repete 5 vezes)</button>
        {tocando && <button type="button" onClick={parar} className="cursor-pointer px-4 py-2.5 rounded-xl bg-slate-900 text-white font-black text-sm min-h-[44px]">■ Parar</button>}
        {tocando && volta > 0 && <span className="text-sm font-black text-indigo-900">Compasso {volta} de 5</span>}
      </div>
    </div>
  );
}

function PadraoInterativo({ titulo, instrucao, passos, rotulo = "Ouvir o padrão" }: {
  titulo: string; instrucao: string; passos: { rotulo: string; semis: number[] }[]; rotulo?: string;
}) {
  const [ativo, setAtivo] = useState(-1);
  const tocarTudo = () => { passos.forEach((p, i) => window.setTimeout(() => { setAtivo(i); tocarAcordesSemi(p.semis, 0.9); }, i * 620)); window.setTimeout(() => setAtivo(-1), passos.length * 620 + 300); };
  return (
    <div className="bg-indigo-50 border border-indigo-200 rounded-2xl p-4 sm:p-6 my-6">
      <h4 className="font-bold text-indigo-950 text-sm sm:text-base">{titulo}</h4>
      <p className="text-xs sm:text-sm text-slate-600 mt-1 mb-4">{instrucao}</p>
      <div className="flex flex-wrap gap-1.5">
        {passos.map((p, i) => (
          <button key={i} type="button" onClick={() => { setAtivo(i); tocarAcordesSemi(p.semis, 1); }} className={`cursor-pointer touch-manipulation rounded-xl px-3 py-3 font-black text-sm min-w-14 min-h-[48px] transition-all ${ativo === i ? "bg-amber-400 text-slate-950 scale-105 shadow" : "bg-white text-indigo-950 border border-indigo-200"}`}>{p.rotulo}</button>
        ))}
      </div>
      <button type="button" onClick={tocarTudo} className="cursor-pointer mt-4 px-4 py-2.5 rounded-xl bg-indigo-700 text-white font-black text-sm min-h-[44px]">▶ {rotulo}</button>
    </div>
  );
}

function CampoHarmonicoInterativo({ tomSemi = 0, tomNome = "Dó" }: { tomSemi?: number; tomNome?: string }) {
  const graus = [
    { grau: "I", tipo: "7M", intervalos: [0, 4, 7, 11], funcao: "descanso" }, { grau: "II", tipo: "m7", intervalos: [2, 5, 9, 12], funcao: "caminho" },
    { grau: "III", tipo: "m7", intervalos: [4, 7, 11, 14], funcao: "caminho" }, { grau: "IV", tipo: "7M", intervalos: [5, 9, 12, 16], funcao: "ponte" },
    { grau: "V", tipo: "7 dominante", intervalos: [7, 11, 14, 17], funcao: "pede para resolver" }, { grau: "VI", tipo: "m7", intervalos: [9, 12, 16, 19], funcao: "caminho" },
    { grau: "VII", tipo: "meio diminuto", intervalos: [11, 14, 17, 21], funcao: "tensão" },
  ];
  const [ativo, setAtivo] = useState(-1);
  return (
    <div className="bg-white border border-indigo-200 rounded-2xl p-4 sm:p-6 my-6">
      <h4 className="font-bold text-indigo-950 mb-1">Campo harmônico de {tomNome} maior</h4>
      <p className="text-xs sm:text-sm text-slate-600 mb-4">Toque cada grau e ouça. A receita é sempre a mesma em qualquer tom.</p>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {graus.map((g, i) => (
          <button key={g.grau} type="button" onClick={() => { setAtivo(i); tocarAcordesSemi(g.intervalos.map((x) => x + tomSemi), 1.5); }} className={`cursor-pointer touch-manipulation rounded-2xl border-2 p-3 text-center min-h-[88px] ${ativo === i ? "bg-indigo-700 border-indigo-700 text-white shadow-lg" : "bg-indigo-50 border-indigo-200 text-indigo-950"}`}>
            <span className="block text-2xl font-black">{g.grau}</span>
            <span className="block text-xs font-black">{g.tipo}</span>
            <span className={`block text-[11px] mt-1 ${ativo === i ? "text-indigo-100" : "text-slate-600"}`}>{g.funcao}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function QuizOuvido({ titulo, instrucao, opcoes }: { titulo: string; instrucao: string; opcoes: { rotulo: string; semis: number[] }[] }) {
  const [resposta, setResposta] = useState<number | null>(null);
  const [escolha, setEscolha] = useState<number | null>(null);
  const [acertos, setAcertos] = useState(0); const [tentativas, setTentativas] = useState(0);
  const sortear = () => { const i = Math.floor(Math.random() * opcoes.length); setResposta(i); setEscolha(null); tocarAcordesSemi(opcoes[i].semis, 1.6); };
  const responder = (i: number) => { if (resposta === null || escolha !== null) return; setEscolha(i); setTentativas((t) => t + 1); if (i === resposta) setAcertos((a) => a + 1); };
  return (
    <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 sm:p-6 my-6">
      <h4 className="font-bold text-amber-950 text-sm sm:text-base">{titulo}</h4>
      <p className="text-xs sm:text-sm text-amber-900 mt-1 mb-4">{instrucao}</p>
      <button type="button" onClick={sortear} className="cursor-pointer px-4 py-2.5 rounded-xl bg-amber-500 text-slate-950 font-black text-sm min-h-[44px]">▶ Tocar um som misterioso</button>
      <div className="flex flex-wrap gap-2 mt-4">
        {opcoes.map((o, i) => (
          <button key={i} type="button" onClick={() => responder(i)} className={`cursor-pointer px-4 py-3 rounded-xl font-black text-sm min-h-[48px] ${escolha !== null && i === resposta ? "bg-emerald-600 text-white" : escolha === i ? "bg-red-500 text-white" : "bg-white border border-amber-300 text-slate-800"}`}>{o.rotulo}</button>
        ))}
      </div>
      {escolha !== null && <p className="mt-3 font-black">{escolha === resposta ? "✅ Acertou!" : `❌ Era ${opcoes[resposta ?? 0].rotulo}. Toque outro som e tente de novo.`}</p>}
      {tentativas > 0 && <p className="mt-1 text-sm font-bold text-amber-900">Placar: {acertos} de {tentativas}</p>}
    </div>
  );
}

function ComparadorRegioes({ grave, agudo, rotuloGrave = "Região grave", rotuloAgudo = "Região aguda" }: { grave: number[]; agudo: number[]; rotuloGrave?: string; rotuloAgudo?: string }) {
  const tocarFrase = (semis: number[]) => semis.forEach((s, i) => window.setTimeout(() => tocarSemi(s, 0.9), i * 500));
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 my-6">
      <button type="button" onClick={() => tocarFrase(grave)} className="cursor-pointer touch-manipulation rounded-2xl bg-slate-900 text-white p-5 text-left min-h-[96px]"><span className="block text-2xl">⬇</span><span className="font-black">{rotuloGrave}</span><span className="block text-xs text-slate-300 mt-1">▶ ouvir a mesma frase aqui</span></button>
      <button type="button" onClick={() => tocarFrase(agudo)} className="cursor-pointer touch-manipulation rounded-2xl bg-sky-500 text-white p-5 text-left min-h-[96px]"><span className="block text-2xl">⬆</span><span className="font-black">{rotuloAgudo}</span><span className="block text-xs text-sky-100 mt-1">▶ ouvir a mesma frase aqui</span></button>
    </div>
  );
}

// Conteúdo específico por módulo/aula: figura + interação com o objetivo da aula.
const SECOES_MUSICAS: Record<number, { nome: string; acordes: string[] }[]> = {
  1: [{ nome: "Intro e estrofe", acordes: ["F7M", "Am", "Gsus4", "Gsus4"] }, { nome: "Refrão", acordes: ["F9", "Dm7", "Am7", "Gsus4"] }],
  2: [{ nome: "Estrofe", acordes: ["Bm", "G9", "D", "D"] }, { nome: "Refrão", acordes: ["Bm", "G", "D", "A"] }],
  3: [{ nome: "Estrofe", acordes: ["D7M", "E", "F#m7", "E"] }, { nome: "Refrão", acordes: ["D9", "Bm", "A", "A"] }],
  4: [{ nome: "Estrofe", acordes: ["G9", "Em7", "C9", "G9"] }, { nome: "Refrão", acordes: ["C9", "Am7", "C9", "D"] }],
  5: [{ nome: "Progressão da música", acordes: ["F9", "C", "Em7", "Dm7"] }],
  6: [{ nome: "Intro e estrofe", acordes: ["E9", "B", "F#", "G#m7"] }],
  7: [{ nome: "Progressão da música", acordes: ["G9", "Em7", "C9", "D"] }],
  8: [{ nome: "Estrofe", acordes: ["Am", "F", "C", "G"] }, { nome: "Refrão", acordes: ["F", "C", "G", "Dm7"] }, { nome: "Ponte", acordes: ["F", "Am", "G", "G"] }],
  9: [{ nome: "Estrofe", acordes: ["A", "D", "A", "D"] }, { nome: "Refrão", acordes: ["D", "Bm", "A", "F#m7"] }],
  10: [{ nome: "Progressão em 6/8", acordes: ["G#m", "F#sus4", "B9", "E"] }],
};

function InteracaoAulaModulo({ modulo, numero }: { modulo: number; numero: number }) {
  if (modulo === 2) {
    if (numero === 1) return (<>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 my-6 text-center">
        <div className="rounded-2xl bg-indigo-700 text-white p-4"><span className="block text-3xl font-black">Dó + Mi + Sol</span><span className="font-black">1 acorde</span><span className="block text-xs text-indigo-100 mt-1">conjunto de notas juntas</span></div>
        <div className="rounded-2xl bg-indigo-50 border border-indigo-200 p-4"><span className="block text-2xl font-black text-indigo-950">C → F → G → C</span><span className="font-black">harmonia</span><span className="block text-xs text-slate-600 mt-1">sequência de acordes</span></div>
        <div className="rounded-2xl bg-amber-100 border border-amber-200 p-4"><span className="block text-2xl font-black text-amber-950">🎤 melodia</span><span className="font-black">a voz</span><span className="block text-xs text-amber-900 mt-1">anda por cima da harmonia</span></div>
      </div>
      <PadraoInterativo titulo="Ouça: acordes em sequência formam a harmonia" instrucao="Toque ▶ e ouça C, F, G, C. Cada bloquinho é um acorde; juntos, eles são a harmonia." passos={[{ rotulo: "C", semis: [0, 4, 7] }, { rotulo: "F", semis: [5, 9, 12] }, { rotulo: "G", semis: [7, 11, 14] }, { rotulo: "C", semis: [0, 4, 7] }]} />
    </>);
    if (numero === 2) return <BlocosNotas titulo="Tríade maior: fundamental + 4 semitons + 3 semitons" blocos={[
      { rotulo: "Dó maior (C)", notas: ["Dó", "Mi", "Sol"], semis: [0, 4, 7], legenda: "Dó até Mi = 4 semitons. Mi até Sol = 3 semitons." },
      { rotulo: "Fá maior (F)", notas: ["Fá", "Lá", "Dó"], semis: [5, 9, 12], legenda: "Mesma receita, outra nota de partida." },
      { rotulo: "Sol maior (G)", notas: ["Sol", "Si", "Ré"], semis: [7, 11, 14], legenda: "Sol – Si – Ré. Confira contando as teclas." },
      { rotulo: "Ré maior (D)", notas: ["Ré", "Fá#", "Lá"], semis: [2, 6, 9], legenda: "Aqui aparece tecla preta: Fá#." }]} />;
    if (numero === 3) return <BlocosNotas titulo="Maior x menor: só muda a nota do meio" blocos={[
      { rotulo: "Dó maior (C)", notas: ["Dó", "Mi", "Sol"], semis: [0, 4, 7], legenda: "Som alegre, brilhante." },
      { rotulo: "Dó menor (Cm)", notas: ["Dó", "Mi♭", "Sol"], semis: [0, 3, 7], legenda: "A nota do meio desceu meio tom. Som mais triste." },
      { rotulo: "Lá maior (A)", notas: ["Lá", "Dó#", "Mi"], semis: [9, 13, 16], legenda: "Receita maior: 4 + 3 semitons." },
      { rotulo: "Lá menor (Am)", notas: ["Lá", "Dó", "Mi"], semis: [9, 12, 16], legenda: "Receita menor: 3 + 4 semitons. Só teclas brancas!" }]} />;
    if (numero === 4) return <InversoesInterativas />;
    if (numero === 5) return (<><TabelaCifrasInterativa /><ComparacaoNotas /></>);
    if (numero === 6) return <PadraoInterativo titulo="Intervalos a partir do Dó: toque e ouça a distância" instrucao="Intervalo é a distância entre duas notas. Toque cada grau e ouça como o som se afasta do Dó." passos={[
      { rotulo: "2ª Ré", semis: [0, 2] }, { rotulo: "3ª Mi", semis: [0, 4] }, { rotulo: "4ª Fá", semis: [0, 5] }, { rotulo: "5ª Sol", semis: [0, 7] },
      { rotulo: "6ª Lá", semis: [0, 9] }, { rotulo: "7ª Si", semis: [0, 11] }, { rotulo: "8ª Dó", semis: [0, 12] }, { rotulo: "9ª Ré", semis: [0, 14] }]} />;
    if (numero === 7) return <BlocosNotas titulo="Acordes com sétima: a tríade ganha uma quarta nota" blocos={[
      { rotulo: "Dó7M", notas: ["Dó", "Mi", "Sol", "Si"], semis: [0, 4, 7, 11], legenda: "7M = sétima maior, um semitom abaixo do Dó de cima." },
      { rotulo: "Dó7 (dominante)", notas: ["Dó", "Mi", "Sol", "Si♭"], semis: [0, 4, 7, 10], legenda: "7 sozinho = sétima menor. Som de tensão, pede o próximo acorde." },
      { rotulo: "Rém7 (Dm7)", notas: ["Ré", "Fá", "Lá", "Dó"], semis: [2, 5, 9, 12], legenda: "m7 = acorde menor com sétima menor." },
      { rotulo: "Sol7 (G7)", notas: ["Sol", "Si", "Ré", "Fá"], semis: [7, 11, 14, 17], legenda: "O dominante clássico que resolve no Dó." }]} />;
    if (numero === 8) return <BlocosNotas titulo="Nona sem terça: o segredo da aula" blocos={[
      { rotulo: "Dó com nona", notas: ["Dó", "Ré (9ª)", "Sol"], semis: [0, 14, 7], legenda: "Sem o Mi (terça). Som aberto e moderno." },
      { rotulo: "Comparando: tríade", notas: ["Dó", "Mi", "Sol"], semis: [0, 4, 7], legenda: "Com terça, som fechado e comum." },
      { rotulo: "Fá com nona", notas: ["Fá", "Sol (9ª)", "Dó"], semis: [5, 19, 12], legenda: "Mesma forma em outro tom." },
      { rotulo: "Sol com nona", notas: ["Sol", "Lá (9ª)", "Ré"], semis: [7, 21, 14], legenda: "Deslize a forma pelo teclado." }]} />;
    if (numero === 9) return <BlocosNotas titulo="Baixo invertido: acorde de um, baixo de outro" blocos={[
      { rotulo: "G/B", notas: ["Baixo: Si", "Sol", "Si", "Ré"], semis: [-1, 7, 11, 14], legenda: "Acorde de Sol, mas o baixo é Si. Lê-se Sol com baixo em Si." },
      { rotulo: "C/E", notas: ["Baixo: Mi", "Dó", "Mi", "Sol"], semis: [-8, 0, 4, 7], legenda: "Dó com baixo em Mi: o baixo anda Dó → Mi → Fá." },
      { rotulo: "Am/G", notas: ["Baixo: Sol", "Lá", "Dó", "Mi"], semis: [-5, 9, 12, 16], legenda: "Lá menor com baixo em Sol, descendo." },
      { rotulo: "D/F#", notas: ["Baixo: Fá#", "Ré", "Fá#", "Lá"], semis: [-6, 2, 6, 9], legenda: "Ré com baixo em Fá#, muito usado para subir o baixo." }]} />;
    return <AcordesMusicaInterativo secoes={[{ nome: "Cifra real para analisar", acordes: ["C9", "Am7", "F7M", "G/B"] }, { nome: "Outra linha", acordes: ["Dm7", "G7", "C7M", "C7M"] }]} />;
  }
  if (modulo === 3) return (<>
    <AcordesMusicaInterativo secoes={SECOES_MUSICAS[numero] ?? []} />
    {numero === 10 && <CompassoFigura inicial="6/8" />}
    <p className="text-sm sm:text-base bg-indigo-50 border border-indigo-200 rounded-2xl p-4"><strong>Jeito de tocar:</strong> mão esquerda no baixo oitavado, mão direita com o acorde desmembrado, mudando só o baixo na troca. Toque os compassos acima até decorar a ordem.</p>
  </>);
  if (modulo === 4) {
    if (numero === 1) return <PautaInterativa modo="claves" />;
    if (numero === 2) return <PautaInterativa modo="claves" />;
    if (numero === 3) return <PautaInterativa modo="figuras" />;
    if (numero === 4) return <CompassoFigura />;
    if (numero === 5) return (<><PautaInterativa modo="figuras" /><CompassoFigura inicial="4/4" /></>);
    if (numero === 6) return (<><PautaInterativa modo="armadura" /><BlocosNotas titulo="Armaduras mais usadas" blocos={[
      { rotulo: "0 #/♭ = Dó maior", notas: ["Dó", "Mi", "Sol"], semis: [0, 4, 7] },
      { rotulo: "1 # = Sol maior", notas: ["Sol", "Si", "Ré"], semis: [7, 11, 14], legenda: "Fá# na armadura." },
      { rotulo: "2 # = Ré maior", notas: ["Ré", "Fá#", "Lá"], semis: [2, 6, 9], legenda: "Fá# e Dó#." },
      { rotulo: "1 ♭ = Fá maior", notas: ["Fá", "Lá", "Dó"], semis: [5, 9, 12], legenda: "Si♭ na armadura." }]} /></>);
    if (numero === 7) return <PautaInterativa modo="simbolos" />;
    if (numero === 8) return <PadraoInterativo titulo="Escalas menores a partir do Lá" instrucao="Toque cada escala e ouça o que muda na 6ª e na 7ª nota." passos={[
      { rotulo: "Natural", semis: [9] }, { rotulo: "Si", semis: [11] }, { rotulo: "Dó", semis: [12] }, { rotulo: "Ré", semis: [14] },
      { rotulo: "Mi", semis: [16] }, { rotulo: "Fá", semis: [17] }, { rotulo: "Sol", semis: [19] }, { rotulo: "Lá", semis: [21] }]} rotulo="Ouvir Lá menor natural" />;
    if (numero === 9) return <CampoHarmonicoInterativo />;
    return <BlocosNotas titulo="Tom relativo: mesmas notas, outra casa" blocos={[
      { rotulo: "Dó maior", notas: ["Dó", "Ré", "Mi", "Fá", "Sol", "Lá", "Si"], semis: [0, 4, 7], legenda: "Só teclas brancas, descanso no Dó." },
      { rotulo: "Lá menor (relativo)", notas: ["Lá", "Si", "Dó", "Ré", "Mi", "Fá", "Sol"], semis: [9, 12, 16], legenda: "As mesmas teclas brancas, descanso no Lá. É o VI grau." },
      { rotulo: "Sol maior", notas: ["Sol", "Lá", "Si", "Dó", "Ré", "Mi", "Fá#"], semis: [7, 11, 14], legenda: "Um sustenido." },
      { rotulo: "Mi menor (relativo)", notas: ["Mi", "Fá#", "Sol", "Lá", "Si", "Dó", "Ré"], semis: [4, 7, 11], legenda: "Mesmas notas do Sol maior." }]} />;
  }
  if (modulo === 5) {
    const padroes: Record<number, { titulo: string; instrucao: string; passos: { rotulo: string; semis: number[] }[] }> = {
      1: { titulo: "Arpejo: notas do acorde uma por uma", instrucao: "Arpejar é tocar Dó, Mi, Sol separados, como uma escadinha. Dedilhado é o desenho que acompanha a música.", passos: [{ rotulo: "Dó", semis: [0] }, { rotulo: "Mi", semis: [4] }, { rotulo: "Sol", semis: [7] }, { rotulo: "Dó", semis: [12] }, { rotulo: "Sol", semis: [7] }, { rotulo: "Mi", semis: [4] }] },
      2: { titulo: "Dedilhado 1 sobre Am – F – C – G", instrucao: "Um desenho nota por nota, com dinâmica: forte no começo do compasso, fraco no meio.", passos: [{ rotulo: "Am", semis: [9, 12, 16] }, { rotulo: "F", semis: [5, 9, 12] }, { rotulo: "C", semis: [0, 4, 7] }, { rotulo: "G", semis: [7, 11, 14] }] },
      3: { titulo: "Mão esquerda: tônica, quinta e nona", instrucao: "Esquerda sustenta embaixo enquanto a direita preenche. Ouça a base sozinha.", passos: [{ rotulo: "Dó", semis: [-12] }, { rotulo: "Sol", semis: [-5] }, { rotulo: "Ré (9ª)", semis: [2] }, { rotulo: "Sol", semis: [-5] }] },
      4: { titulo: "Desenho em 6/8 (worship)", instrucao: "Seis colcheias por compasso, em dois grupos de três. Pedal troca a cada acorde.", passos: [{ rotulo: "1", semis: [0] }, { rotulo: "2", semis: [4] }, { rotulo: "3", semis: [7] }, { rotulo: "4", semis: [12] }, { rotulo: "5", semis: [7] }, { rotulo: "6", semis: [4] }] },
      5: { titulo: "Arpejo de três notas repetido", instrucao: "Dó, Mi, Sol, Dó, Mi, Sol... digitação 1-2-5 ou 1-2-4 conforme o tom.", passos: [{ rotulo: "Dó", semis: [0] }, { rotulo: "Mi", semis: [4] }, { rotulo: "Sol", semis: [7] }, { rotulo: "Dó", semis: [12] }, { rotulo: "Mi", semis: [16] }, { rotulo: "Sol", semis: [19] }] },
      6: { titulo: "Melodia na ponta do arpejo", instrucao: "A nota mais aguda vira melodia. Termine a frase no IV grau.", passos: [{ rotulo: "Sol", semis: [7] }, { rotulo: "Dó", semis: [12] }, { rotulo: "Mi", semis: [16] }, { rotulo: "Ré", semis: [14] }, { rotulo: "Dó", semis: [12] }, { rotulo: "Fá (IV)", semis: [5, 9, 12] }] },
      7: { titulo: "Groove com espaço", instrucao: "Nem toda hora cheia: tocar, deixar respirar, voltar. Ouça os espaços.", passos: [{ rotulo: "C", semis: [0, 4, 7] }, { rotulo: "—", semis: [] }, { rotulo: "C", semis: [0, 4, 7] }, { rotulo: "G", semis: [7, 11, 14] }, { rotulo: "—", semis: [] }, { rotulo: "Am", semis: [9, 12, 16] }] },
      8: { titulo: "Mão esquerda completa", instrucao: "Tônica, quinta, nona e, para colorir, terça menor ou sétima menor.", passos: [{ rotulo: "Dó", semis: [-12] }, { rotulo: "Sol", semis: [-5] }, { rotulo: "Ré", semis: [2] }, { rotulo: "Si♭", semis: [10] }] },
      9: { titulo: "Progressão 6 – 4 – 1 – 5", instrucao: "A progressão mais usada do pop. Esquerda sustenta, direita arpeja agudo.", passos: [{ rotulo: "Am (6)", semis: [9, 12, 16] }, { rotulo: "F (4)", semis: [5, 9, 12] }, { rotulo: "C (1)", semis: [0, 4, 7] }, { rotulo: "G (5)", semis: [7, 11, 14] }] },
      10: { titulo: "Apogiatura: notinha antes da principal", instrucao: "Sol + Dó e logo depois Lá: a notinha empurra para a nota de verdade.", passos: [{ rotulo: "Sol+Dó", semis: [7, 12] }, { rotulo: "Lá", semis: [9] }, { rotulo: "Sol+Dó", semis: [7, 12] }, { rotulo: "Si", semis: [11] }] },
    };
    const p = padroes[numero];
    return <PadraoInterativo titulo={p.titulo} instrucao={p.instrucao} passos={p.passos} />;
  }
  if (modulo === 6) {
    const padroes: Record<number, { titulo: string; instrucao: string; passos: { rotulo: string; semis: number[] }[] }> = {
      1: { titulo: "Cinco dedos, duas mãos espelhadas", instrucao: "Dedos 1-2-3-4-5 subindo e voltando, staccato: curto e soltando a tecla.", passos: [0, 2, 4, 5, 7, 5, 4, 2, 0].map((s, i) => ({ rotulo: String([1, 2, 3, 4, 5, 4, 3, 2, 1][i]), semis: [s] })) },
      2: { titulo: "Padrões de cinco dedos", instrucao: "Troque a ordem dos dedos sem tirar a mão da posição.", passos: [0, 4, 2, 5, 4, 7, 5, 4, 2, 0].map((s) => ({ rotulo: nomeSemi(s), semis: [s] })) },
      3: { titulo: "Hanon 1: pula uma nota e volta", instrucao: "Dó Mi Ré Fá Mi Sol... sempre devagar, com metrônomo.", passos: [0, 4, 2, 5, 4, 7, 5, 9, 7, 11, 9, 12].map((s) => ({ rotulo: nomeSemi(s), semis: [s] })) },
      4: { titulo: "Terças: duas notas juntas", instrucao: "Dedos 1 e 3 juntos, andando pelas teclas. Se doer, pare e alongue.", passos: [[0, 4], [2, 5], [4, 7], [5, 9], [7, 11], [9, 12]].map((s) => ({ rotulo: s.map(nomeSemi).join("+"), semis: s })) },
      5: { titulo: "Hanon 3: decorar a fórmula", instrucao: "O padrão se repete subindo. A volta é a parte difícil: treine só ela.", passos: [0, 2, 4, 5, 7, 5, 4, 2, 4, 5, 7, 9].map((s) => ({ rotulo: nomeSemi(s), semis: [s] })) },
      6: { titulo: "Tercinas: 3 notas por tempo", instrucao: "Conte 1-2-3, 1-2-3 dentro de cada clique do metrônomo.", passos: [0, 4, 7, 12, 7, 4, 0, 4, 7, 12, 7, 4].map((s) => ({ rotulo: nomeSemi(s), semis: [s] })) },
      7: { titulo: "Notas presas: segurar e levantar uma", instrucao: "Segure as cinco teclas e levante um dedo de cada vez, sem soltar os outros.", passos: [0, 2, 4, 5, 7].map((s, i) => ({ rotulo: `dedo ${i + 1}`, semis: [s] })) },
      8: { titulo: "Tríades cromáticas", instrucao: "Suba de meio em meio tom: C, C#, D, D#... falando o nome de cada uma.", passos: [0, 1, 2, 3, 4, 5].map((s) => ({ rotulo: nomeSemi(s), semis: [s, s + 4, s + 7] })) },
      9: { titulo: "Campo harmônico com arpejo", instrucao: "Esquerda no baixo, direita arpejando cada grau.", passos: [[0, 4, 7], [2, 5, 9], [4, 7, 11], [5, 9, 12], [7, 11, 14], [9, 12, 16]].map((s, i) => ({ rotulo: ["I", "II", "III", "IV", "V", "VI"][i], semis: s })) },
      10: { titulo: "Diminuto: só 3 formações", instrucao: "Intervalos de 3 semitons. Por isso só existem 3 acordes diminutos diferentes.", passos: [[0, 3, 6, 9], [1, 4, 7, 10], [2, 5, 8, 11]].map((s, i) => ({ rotulo: `Forma ${i + 1}`, semis: s })) },
    };
    const p = padroes[numero];
    return (<><PadraoInterativo titulo={p.titulo} instrucao={p.instrucao} passos={p.passos} /><MetronomoInterativo /></>);
  }
  if (modulo === 8) {
    const tons: Record<number, { semi: number; nome: string }> = { 4: { semi: 1, nome: "Ré♭" }, 5: { semi: 3, nome: "Mi♭" }, 6: { semi: 6, nome: "Fá#" }, 7: { semi: 8, nome: "Lá♭" }, 8: { semi: 10, nome: "Si♭" }, 9: { semi: 11, nome: "Si" } };
    if (numero === 1) return <CampoHarmonicoInterativo />;
    if (numero === 2) return (<><PadraoInterativo titulo="Mesmos graus, outro tom" instrucao="1 – 5 – 2 – 4 em Dó, depois a mesma receita em Sol. Os graus não mudam, só a casa." passos={[{ rotulo: "C (1)", semis: [0, 4, 7] }, { rotulo: "G (5)", semis: [7, 11, 14] }, { rotulo: "Dm (2)", semis: [2, 5, 9] }, { rotulo: "F (4)", semis: [5, 9, 12] }, { rotulo: "G (1)", semis: [7, 11, 14] }, { rotulo: "D (5)", semis: [2, 6, 9] }, { rotulo: "Am (2)", semis: [9, 12, 16] }, { rotulo: "C (4)", semis: [0, 4, 7] }]} /></>);
    if (numero === 3 || numero === 10) return <PadraoInterativo titulo="Sequência de graus subindo de meio tom" instrucao="5 – 6 – 1 – 3 – 4 em Dó, depois em Ré♭. Sem botão transpose: a mão aprende o caminho." passos={[{ rotulo: "G", semis: [7, 11, 14] }, { rotulo: "Am", semis: [9, 12, 16] }, { rotulo: "C", semis: [0, 4, 7] }, { rotulo: "Em", semis: [4, 7, 11] }, { rotulo: "F", semis: [5, 9, 12] }, { rotulo: "A♭", semis: [8, 12, 15] }, { rotulo: "B♭m", semis: [10, 13, 17] }, { rotulo: "D♭", semis: [1, 5, 8] }]} />;
    const tom = tons[numero] ?? { semi: 0, nome: "Dó" };
    return <CampoHarmonicoInterativo tomSemi={tom.semi} tomNome={tom.nome} />;
  }
  if (modulo === 9) {
    if (numero === 1) return <QuizOuvido titulo="Jogo de ouvido: qual função é essa?" instrucao="Toque o som misterioso e adivinhe: descanso (I), ponte (IV) ou preparação (V)?" opcoes={[{ rotulo: "I descanso", semis: [0, 4, 7] }, { rotulo: "IV ponte", semis: [5, 9, 12] }, { rotulo: "V preparação", semis: [7, 11, 14] }]} />;
    if (numero === 2) return <QuizOuvido titulo="Jogo de ouvido: maior ou menor?" instrucao="Maior soa alegre, menor soa triste. Ouça e responda." opcoes={[{ rotulo: "Maior 😀", semis: [0, 4, 7] }, { rotulo: "Menor 😢", semis: [0, 3, 7] }]} />;
    if (numero === 3) return <TecladoVisual titulo="Cante e ache a nota" instrucao="Toque uma tecla, cante o som dela, depois feche os olhos e tente achar a mesma tecla só pelo ouvido." destaques={[0]} />;
    if (numero === 4) return <PadraoInterativo titulo="Achar o tom: onde a música descansa?" instrucao="Ouça a progressão: o acorde final, onde tudo descansa, é a tônica, o tom." passos={[{ rotulo: "F", semis: [5, 9, 12] }, { rotulo: "G", semis: [7, 11, 14] }, { rotulo: "C 🏠", semis: [0, 4, 7] }]} />;
    if (numero === 5) return <QuizOuvido titulo="Jogo de ouvido: graus 6, 4, 1 e 5" instrucao="A progressão mais famosa do pop. Adivinhe qual grau tocou." opcoes={[{ rotulo: "6 (Am)", semis: [9, 12, 16] }, { rotulo: "4 (F)", semis: [5, 9, 12] }, { rotulo: "1 (C)", semis: [0, 4, 7] }, { rotulo: "5 (G)", semis: [7, 11, 14] }]} />;
    if (numero === 6) return <PadraoInterativo titulo="2 – 5 – 1: o caminho de volta para casa" instrucao="Dm prepara, G tensiona, C resolve. Ouça a sensação de chegada." passos={[{ rotulo: "Dm (2)", semis: [2, 5, 9] }, { rotulo: "G (5)", semis: [7, 11, 14] }, { rotulo: "C (1) 🏠", semis: [0, 4, 7] }]} />;
    if (numero === 7) return <QuizOuvido titulo="Jogo de ouvido: todos os graus" instrucao="Agora vale tudo: 1, 2, 3, 4, 5 e 6. Lembre: III soa como I com baixo na terça." opcoes={[{ rotulo: "1", semis: [0, 4, 7] }, { rotulo: "2", semis: [2, 5, 9] }, { rotulo: "3", semis: [4, 7, 11] }, { rotulo: "4", semis: [5, 9, 12] }, { rotulo: "5", semis: [7, 11, 14] }, { rotulo: "6", semis: [9, 12, 16] }]} />;
    return <PadraoInterativo titulo="Tirando de ouvido, passo a passo" instrucao="1) Ache a tônica. 2) Ouça os baixos. 3) Anote os graus. Ouça esta progressão e tente nomear os graus antes de olhar." passos={[{ rotulo: "?", semis: [9, 12, 16] }, { rotulo: "?", semis: [5, 9, 12] }, { rotulo: "?", semis: [0, 4, 7] }, { rotulo: "?", semis: [7, 11, 14] }]} rotulo="Ouvir sem olhar (6-4-1-5)" />;
  }
  // Módulo 10 (interno) = exibido Módulo 9, Colocando Sentimento
  if (numero === 1) return <ComparadorRegioes grave={[-12, -8, -5, -1]} agudo={[12, 16, 19, 23]} rotuloGrave="Frase no grave: peso e condução" rotuloAgudo="Mesma frase no agudo" />;
  if (numero === 2) return <ComparadorRegioes grave={[0, 4, 7, 12]} agudo={[24, 28, 31, 36]} rotuloGrave="Frase na região média" rotuloAgudo="Frase no agudo: brilho e leveza" />;
  if (numero === 3) return <PadraoInterativo titulo="Frase oitavada: melodia dobrada" instrucao="A mesma melodia tocada junto com a oitava acima ganha peso. Compare os passos." passos={[{ rotulo: "Mi", semis: [4] }, { rotulo: "Mi+Mi", semis: [4, 16] }, { rotulo: "Sol", semis: [7] }, { rotulo: "Sol+Sol", semis: [7, 19] }, { rotulo: "Dó+Dó", semis: [12, 24] }]} />;
  if (numero === 4) return <PadraoInterativo titulo="Arpejo com sentimento" instrucao="Desenho rápido repetindo a nota de cima, sem a nota do meio. Suave, sem bater." passos={[{ rotulo: "Dó", semis: [12] }, { rotulo: "Sol", semis: [19] }, { rotulo: "Dó", semis: [24] }, { rotulo: "Sol", semis: [19] }, { rotulo: "Dó", semis: [24] }, { rotulo: "Mi", semis: [28] }]} />;
  if (numero === 5) return <BlocosNotas titulo="Junto x arpejado: ouça a diferença" blocos={[
    { rotulo: "Acorde todo junto", notas: ["Dó", "Mi", "Sol"], semis: [0, 4, 7], legenda: "Todas as notas ao mesmo tempo." },
    { rotulo: "Levemente arpejado", notas: ["Dó →", "Mi →", "Sol"], semis: [0, 4, 7], legenda: "No teclado, ataque uma nota coladinha na outra, como uma onda." }]} />;
  if (numero === 6) return <PadraoInterativo titulo="Passagem no tempo 4" instrucao="C, Am, F, G ligados por um mini-arpejo no último tempo de cada compasso." passos={[{ rotulo: "C", semis: [0, 4, 7] }, { rotulo: "passagem", semis: [11, 12, 14] }, { rotulo: "Am", semis: [9, 12, 16] }, { rotulo: "passagem", semis: [7, 9, 11] }, { rotulo: "F", semis: [5, 9, 12] }, { rotulo: "G", semis: [7, 11, 14] }]} />;
  return <PadraoInterativo titulo="Tapa no grave: só na entrada forte" instrucao="Ataque percussivo bem grave no clímax. Usar toda hora perde o efeito." passos={[{ rotulo: "C suave", semis: [0, 4, 7] }, { rotulo: "F suave", semis: [5, 9, 12] }, { rotulo: "💥 TAPA", semis: [-24, -12, 0, 4, 7] }, { rotulo: "C", semis: [0, 4, 7] }]} />;
}

const DADOS_AULAS_MODULOS: { modulo: number; numero: number; titulo: string; resumo: string; exercicio: string }[] = [
  { modulo: 2, numero: 1, titulo: "O que são acordes", resumo: "Acorde é um conjunto de notas tocadas juntas. Harmonia é a sequência de acordes, e a melodia anda por cima dela.", exercicio: "Toque uma sequência simples de tríades e depois a mesma com acordes mais elaborados." },
  { modulo: 2, numero: 2, titulo: "Acordes maiores", resumo: "Tríade maior = fundamental + 4 semitons + 3 semitons. Ex.: Dó-Mi-Sol; Sol-Si-Ré.", exercicio: "Suba e desça cromaticamente todas as tríades maiores com metrônomo." },
  { modulo: 2, numero: 3, titulo: "Acordes menores", resumo: "Tríade menor = fundamental + 3 semitons + 4 semitons. Nota do meio desce meio tom.", exercicio: "Alterne maior e menor no mesmo tom, subindo e descendo." },
  { modulo: 2, numero: 4, titulo: "Inversão de tríades", resumo: "Inverter é mudar a ordem das notas do acorde: a nota mais grave sobe uma oitava. Continua sendo o mesmo acorde.", exercicio: "Inverta em todos os tons, mão esquerda na fundamental." },
  { modulo: 2, numero: 5, titulo: "Cifras", resumo: "Cifra é o nome do acorde em letra: A = Lá, B = Si, C = Dó, D = Ré, E = Mi, F = Fá, G = Sol. Primeiro o essencial: m = menor (Cm = Dó menor). Só depois os enfeites: # = sustenido, ♭ = bemol.", exercicio: "Fale a nota ao ver a letra e escreva variações C, Cm, C#, C#m." },
  { modulo: 2, numero: 6, titulo: "Intervalos básicos", resumo: "Intervalo é a distância entre duas notas. Na escala maior: 2ª, 3ª, 6ª e 7ª são maiores; 4ª e 5ª são justas. 9ª = 2ª uma oitava acima.", exercicio: "Pergunte intervalos em todos os tons contando pela escala maior." },
  { modulo: 2, numero: 7, titulo: "Acordes com sétima", resumo: "Tétrade: tríade + sétima. Maior 7M: tônica oitavada desce meio tom. Menor 7: desce um tom.", exercicio: "Monte 7M e m7 em todos os tons com inversões." },
  { modulo: 2, numero: 8, titulo: "Acordes com nona", resumo: "Nona = um tom acima da tônica. Segredo: omitir a terça. Ex.: Dó-Ré-Sol.", exercicio: "Acordes com nona sem terça, cromaticamente, com inversões." },
  { modulo: 2, numero: 9, titulo: "Baixo invertido", resumo: "Mudar nota do baixo: G/B = Sol com baixo em Si. Diferente de inversão do acorde.", exercicio: "Nona sem terça com baixo na terça, subindo cromaticamente." },
  { modulo: 2, numero: 10, titulo: "Analisando cifras", resumo: "Ler cifra real: 9, m7, 7M, 11, barra de baixo, sus4. Simplificar exageros.", exercicio: "Pegue uma cifra e identifique cada acorde antes de tocar." },
  { modulo: 3, numero: 1, titulo: "Lugar Secreto", resumo: "Dó maior. Intro/estrofe F7M-Am-Gsus4; refrão F9-Dm7-Am7-Gsus4. Acordes desmembrados.", exercicio: "Anote por seções, mude só o baixo." },
  { modulo: 3, numero: 2, titulo: "Algo Novo", resumo: "Ré maior. Bm-G9-D; refrão Bm-G-D-A. Dinâmica crescente.", exercicio: "Toque suave e cresça." },
  { modulo: 3, numero: 3, titulo: "Yeshua", resumo: "Lá maior. D7M-E, F#m7-D-E, D9-Bm-A.", exercicio: "Formas desmembradas em Lá." },
  { modulo: 3, numero: 4, titulo: "A Casa É Sua", resumo: "Sol maior. G9-Em7-C9-G9; refrão C9-Am7-C9-D-Em-Bm.", exercicio: "Baixo oitavado." },
  { modulo: 3, numero: 5, titulo: "Tens Liberdade Aqui", resumo: "Dó maior. F9-C-Em7-Dm7.", exercicio: "Mesma progressão, várias músicas." },
  { modulo: 3, numero: 6, titulo: "Caminho no Deserto", resumo: "Si maior. E9-B-F#-G#m7. Intro por partes.", exercicio: "Intro devagar." },
  { modulo: 3, numero: 7, titulo: "Quão Grande é o Meu Deus", resumo: "Sol maior. G9-Em7-C9-D-G.", exercicio: "Etapa por etapa." },
  { modulo: 3, numero: 8, titulo: "Teu Amor Não Falha", resumo: "Am-F-C-G; refrão F-C-G-Dm7; ponte F-Am-G.", exercicio: "Mude os baixos." },
  { modulo: 3, numero: 9, titulo: "Eu Vou Construir", resumo: "Ré maior. A-D; D-Bm-A-F#m7. Simplificar cifra.", exercicio: "Sem prender em adicionais." },
  { modulo: 3, numero: 10, titulo: "Ousado Amor", resumo: "Si maior 6/8. G#m-F#sus4-B9-E.", exercicio: "Conte até 6." },
  { modulo: 4, numero: 1, titulo: "O que é partitura", resumo: "Partitura é a música escrita na pauta: dá para guardar, ler e tocar de novo igualzinho.", exercicio: "Escreva intro de uma música." },
  { modulo: 4, numero: 2, titulo: "Pauta e claves", resumo: "A pauta tem 5 linhas e 4 espaços. Clave de Sol para a mão direita, clave de Fá para a esquerda.", exercicio: "Identifique notas numa partitura." },
  { modulo: 4, numero: 3, titulo: "Figuras musicais", resumo: "Semibreve, mínima, semínima, colcheia: cada figura vale metade da anterior. As pausas valem o mesmo, em silêncio.", exercicio: "Identifique figuras e pausas." },
  { modulo: 4, numero: 4, titulo: "Fórmula de compasso", resumo: "Número de cima: quantos tempos cabem no compasso. Número de baixo: qual figura vale 1 tempo. Ex.: 4/4, 3/4 (valsa) e 6/8.", exercicio: "Conte compassos." },
  { modulo: 4, numero: 5, titulo: "Exemplos de partitura", resumo: "Leitura rítmica 4/4, regência, somar valores.", exercicio: "Leia cantando tá-tá com metrônomo." },
  { modulo: 4, numero: 6, titulo: "Armadura de clave", resumo: "Sustenidos/bemóis indicam tom. Ciclo de quintas.", exercicio: "Perguntas: qual tom tem 5 sustenidos?" },
  { modulo: 4, numero: 7, titulo: "Ligadura e ponto de aumento", resumo: "Ligadura soma, ponto +metade, bequadro, fermata, linhas suplementares, repetições.", exercicio: "Identifique símbolos." },
  { modulo: 4, numero: 8, titulo: "Escalas menores", resumo: "Natural, melódica, harmônica, dórico: muda 6ª e 7ª.", exercicio: "Quatro escalas em todos tons." },
  { modulo: 4, numero: 9, titulo: "Campo harmônico", resumo: "I 7M, II m7, III m7, IV 7M, V 7 dominante, VI m7, VII meio diminuto.", exercicio: "Campo em todos tons." },
  { modulo: 4, numero: 10, titulo: "Tom relativo", resumo: "Menor natural = mesmas notas do maior relativo, VI grau.", exercicio: "Ache relativos maior/menor." },
  { modulo: 5, numero: 1, titulo: "Dedilhado e arpejo", resumo: "Dedilhado=acompanhamento, arpejo=notas do acorde uma por uma/floreio.", exercicio: "Arpeje tríades." },
  { modulo: 5, numero: 2, titulo: "Dedilhado 1", resumo: "Padrões nota por nota, dinâmica forte/fraco, duas mãos.", exercicio: "Am-F-C-G com dinâmica." },
  { modulo: 5, numero: 3, titulo: "Dedilhado 2", resumo: "Alongar dedos, não estalar. Esquerda tônica/quinta/nona, direita terça.", exercicio: "Preencha livre no ritmo." },
  { modulo: 5, numero: 4, titulo: "Dedilhado 3", resumo: "Worship, 6/8, pedal troca a cada acorde.", exercicio: "Crie desenho na rítmica." },
  { modulo: 5, numero: 5, titulo: "Arpejos 1", resumo: "Três notas repetidas, digitação 1-2-5 ou 1-2-4 por tom.", exercicio: "Cromático todos tons." },
  { modulo: 5, numero: 6, titulo: "Arpejos 2", resumo: "Melodia na ponta, terminar no IV, escala sem 4ª.", exercicio: "Todos tons." },
  { modulo: 5, numero: 7, titulo: "Arpejos 3", resumo: "Músicas rápidas, levadas, groove com espaço, sem transpose.", exercicio: "Arpejo descendo devagar." },
  { modulo: 5, numero: 8, titulo: "Mão esquerda", resumo: "Tônica/quinta/nona + terça menor/sétima menor.", exercicio: "Todos tons." },
  { modulo: 5, numero: 9, titulo: "Acordes mão esquerda para arpejar", resumo: "Sustentar arpejo agudo, progressão 6-4-1-5, inversões esquerda.", exercicio: "6-4-1-5 todas tonalidades." },
  { modulo: 5, numero: 10, titulo: "Apogiatura e ornamentos", resumo: "Ornamento: nota pequena antes da principal, desenho Sol+Dó depois Lá.", exercicio: "Suba meio tom repetindo." },
  { modulo: 6, numero: 1, titulo: "Exercícios básicos", resumo: "Cinco dedos duas mãos, staccato, alongamento, espelhado.", exercicio: "Metrônomo, aumente andamento." },
  { modulo: 6, numero: 2, titulo: "Exercícios básicos 2", resumo: "Padrões cinco dedos, espelhado, limite cada mão.", exercicio: "Academia dos dedos." },
  { modulo: 6, numero: 3, titulo: "Hanon 1,2", resumo: "Pular nota e voltar; Hanon2 digitação 1-2-5-4-3-4-3-2-1.", exercicio: "Devagar com metrônomo." },
  { modulo: 6, numero: 4, titulo: "Exercícios em terças", resumo: "Duas notas terça, dedos 1 e3, maior/menor cromatico.", exercicio: "Cuidado dor, alongar." },
  { modulo: 6, numero: 5, titulo: "Hanon 3", resumo: "Padrão próprio, volta difícil 5-2-1-2-3-4-3-2.", exercicio: "Decorar fórmula lento." },
  { modulo: 6, numero: 6, titulo: "Hanon 5,6", resumo: "Emendar ciclos, tercinas 3 por tempo.", exercicio: "Lento até máximo." },
  { modulo: 6, numero: 7, titulo: "Notas presas", resumo: "Segurar cinco, levantar uma/combinações.", exercicio: "Postura, pausar dor." },
  { modulo: 6, numero: 8, titulo: "Tríades todos tons", resumo: "Cromático subindo/descendo, nomes em inglês.", exercicio: "90bpm depois lento." },
  { modulo: 6, numero: 9, titulo: "Campo harmônico", resumo: "Esquerda baixo oitavado+acorde, direita arpejo, graus.", exercicio: "Todos tons devagar." },
  { modulo: 6, numero: 10, titulo: "Abertura e independência", resumo: "Diminuto intervalos 3 semitons, só 3 formações, abertura cinco dedos.", exercicio: "Postura 90 graus." },
  { modulo: 8, numero: 1, titulo: "Pensando em graus", resumo: "Campo pop: I, IIm, I/3, IV7M, V9, VIm, V/3.", exercicio: "Graus aleatórios todos tons." },
  { modulo: 8, numero: 2, titulo: "Transpondo", resumo: "Graus harmonia e melodia remontados no tom novo.", exercicio: "Transponha 1-5-2-4." },
  { modulo: 8, numero: 3, titulo: "Exercícios todos tons", resumo: "Sequências graus meio tom.", exercicio: "5-6-1-3-4." },
  { modulo: 8, numero: 4, titulo: "Tocando em Db", resumo: "Caída, esconder acordes, campo harmônico.", exercicio: "Campo subindo/descendo." },
  { modulo: 8, numero: 5, titulo: "Tocando em Eb", resumo: "Voicings prontos, loop VI-IV criar melodias.", exercicio: "Frases escala maior." },
  { modulo: 8, numero: 6, titulo: "Tocando em F#", resumo: "Fluência tocando no tom, dinâmica regiões.", exercicio: "Explorar F#." },
  { modulo: 8, numero: 7, titulo: "Tocando em Ab", resumo: "Voicings, frases transição, terminar IV.", exercicio: "Aplicar Ab." },
  { modulo: 8, numero: 8, titulo: "Tocando em Bb", resumo: "Arpejos campo harmônico devagar.", exercicio: "Arpejos Bb." },
  { modulo: 8, numero: 9, titulo: "Tocando em B", resumo: "Apogiaturas, voicings, tônica/nona/quinta.", exercicio: "Aplicar B." },
  { modulo: 8, numero: 10, titulo: "Demais tons", resumo: "VI-IV cada tom, espaço na banda, transpor tudo.", exercicio: "Tom difícil teclas pretas." },
  { modulo: 9, numero: 1, titulo: "Funções harmônicas", resumo: "I descanso, IV ponte, V preparação pede resolver.", exercicio: "Olhos fechados identificar I IV V." },
  { modulo: 9, numero: 2, titulo: "Memorizar tríades", resumo: "Maior alegre, menor triste.", exercicio: "Maior ou menor olhos fechados." },
  { modulo: 9, numero: 3, titulo: "Cantando notas", resumo: "Tocar cantar, cantar achar teclado glissando.", exercicio: "Notas aleatórias." },
  { modulo: 9, numero: 4, titulo: "Como achar o tom", resumo: "Tônica sensação descanso, final música tônica ou IV.", exercicio: "Achar tônica músicas." },
  { modulo: 9, numero: 5, titulo: "Treinando graus 1", resumo: "Adiciona VI, sequências 4 acordes.", exercicio: "6-4-1-5 e variações." },
  { modulo: 9, numero: 6, titulo: "Treinando graus 2", resumo: "Adiciona II, 2-5-1.", exercicio: "Sequências com II e VI." },
  { modulo: 9, numero: 7, titulo: "Treinando graus 3", resumo: "III=I/3, VII=V/3, todos graus.", exercicio: "Sequências completas." },
  { modulo: 9, numero: 8, titulo: "Tirando músicas de ouvido 1", resumo: "Achar tom, graus, escutar baixos de fone.", exercicio: "Tirar música real." },
  { modulo: 10, numero: 1, titulo: "Região grave", resumo: "Poucas notas no grave, conduzir vozes campo harmônico.", exercicio: "Linha melódica nos graves." },
  { modulo: 10, numero: 2, titulo: "Região aguda", resumo: "Arpejos agudos suaves, melodias, riff.", exercicio: "Música inteira no agudo." },
  { modulo: 10, numero: 3, titulo: "Frases oitavadas", resumo: "Melodia dobrada oitava acima dá peso.", exercicio: "Melodias oitavadas campo harmônico." },
  { modulo: 10, numero: 4, titulo: "Arpejos com sentimento", resumo: "Desenhos rápidos repetindo nota, tirar nota do meio.", exercicio: "Transpor tons." },
  { modulo: 10, numero: 5, titulo: "Arpejando acordes", resumo: "Atacar as notas do acorde uma coladinha na outra, como uma onda, em vez de todas juntas.", exercicio: "Comparar acorde junto x arpejado." },
  { modulo: 10, numero: 6, titulo: "Passagens", resumo: "Mini-arpejo/melodia no tempo 4 ligando acordes.", exercicio: "C-Am-F-G com passagens." },
  { modulo: 10, numero: 7, titulo: "Tapa no grave", resumo: "Ataque percussivo grave no clímax, octave shift em teclado pequeno.", exercicio: "Usar só entrada forte." },
];

const AULAS_MODULOS_2_A_9: MaterialAula[] = DADOS_AULAS_MODULOS.map((aula) => ({
  id: `m${String(aula.modulo).padStart(2, "0")}-a${String(aula.numero).padStart(2, "0")}`,
  titulo: aula.titulo,
  materia: "Iniciante • Fundamentos",
  corTag: "bg-indigo-100 text-indigo-700",
  data: `Módulo ${aula.modulo >= 8 ? aula.modulo - 1 : aula.modulo} • Aula ${String(aula.numero).padStart(2, "0")}`,
  resumo: aula.resumo,
  renderConteudo: () => (
    <div className="space-y-7 text-slate-700 text-base sm:text-lg leading-relaxed">
      <SecaoObjetiva titulo="A ideia da aula">
        <p>{aula.resumo}</p>
      </SecaoObjetiva>
      <InteracaoAulaModulo modulo={aula.modulo} numero={aula.numero} />
      <SecaoObjetiva titulo="Agora é sua vez">
        <ListaObjetiva itens={[<>{aula.exercicio}</>]} />
      </SecaoObjetiva>
      <MetaAula>conseguir fazer o exercício devagar, entendendo o que está tocando, antes de acelerar.</MetaAula>
    </div>
  ),
  perguntas: [
    { pergunta: "1. Qual é o ponto principal desta aula?", resposta: aula.resumo },
    { pergunta: "2. Como praticar?", resposta: aula.exercicio },
  ],
}));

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
    id: "fundamentos-02",
    titulo: "Postura e Primeiros Exercícios",
    materia: "Iniciante • Fundamentos",
    corTag: "bg-indigo-100 text-indigo-700",
    data: "Aula 02",
    resumo: "Postura correta, mão arredondada e primeiro exercício de dedos com metrônomo.",
    renderConteudo: () => (
      <div className="space-y-7 text-slate-700 text-base sm:text-lg leading-relaxed">
        <SecaoObjetiva titulo="1. Postura">
          <ListaObjetiva itens={[
            <>Teclado reto, sentado ou em pé.</>,
            <>Ajuste a altura até o cotovelo ficar perto de <strong>90°</strong>.</>,
            <>Tronco organizado, sem se curvar sobre o teclado.</>,
            <>Antes de tocar, alongue dedos, mãos e braços por cerca de 10 segundos em cada posição.</>,
          ]} />
        </SecaoObjetiva>
        <SecaoObjetiva titulo="2. Posição da mão">
          <ListaObjetiva itens={[
            <>Mão arredondada, como se segurasse uma bola de tênis.</>,
            <>Toque com as pontas dos dedos; o polegar toca pela lateral.</>,
            <>Mantenha os dedos perto das teclas, sem levantá-los demais.</>,
          ]} />
        </SecaoObjetiva>
        <SecaoObjetiva titulo="3. Encontre o Dó e posicione os dedos">
          <p>O Dó fica imediatamente antes do grupo de duas teclas pretas. Mão direita: <strong>1 = Dó, 2 = Ré, 3 = Mi, 4 = Fá, 5 = Sol</strong>.</p>
        </SecaoObjetiva>
        <TecladinhoExercicio
          titulo="Exercício: ida e volta 1–2–3–4–5–4–3–2–1"
          instrucao="Comece devagar. Com metrônomo, comece em 80 bpm, uma nota por clique."
          notas={[
            { nome: "Dó", freq: 261.63, dedo: "dedo 1" },
            { nome: "Ré", freq: 293.66, dedo: "dedo 2" },
            { nome: "Mi", freq: 329.63, dedo: "dedo 3" },
            { nome: "Fá", freq: 349.23, dedo: "dedo 4" },
            { nome: "Sol", freq: 392, dedo: "dedo 5" },
          ]}
          sequencia={[[0], [1], [2], [3], [4], [3], [2], [1], [0]]}
          rotuloSequencia="Ouvir ida e volta"
          comMetronomo
          intervalo={750}
        />
        <SecaoObjetiva titulo="4. Como praticar">
          <ListaObjetiva itens={[
            <>Sem metrônomo: devagar, uma tecla de cada vez.</>,
            <>Com metrônomo: 80 bpm; só aumente quando estiver regular, depois 90 e, com domínio, até 120 bpm.</>,
            <>Variação: troque a ordem dos dedos para soltar a mão.</>,
          ]} />
        </SecaoObjetiva>
        <MetaAula>fazer a ida e volta sem errar, com os dedos perto das teclas e cada nota junto ao clique.</MetaAula>
        <SecaoObjetiva titulo="Evite">
          <ListaObjetiva itens={[<>Teclado alto ou baixo demais.</>, <>Dedo inteiro apoiado na tecla ou tocar com a unha.</>, <>Acelerar antes de dominar o andamento.</>]} />
        </SecaoObjetiva>
      </div>
    ),
    perguntas: [
      { pergunta: "1. Como deve ficar a mão sobre o teclado?", resposta: "Arredondada, como se segurasse uma bola de tênis, tocando com as pontas dos dedos." },
      { pergunta: "2. Qual é a sequência do primeiro exercício?", resposta: "1–2–3–4–5 e volta 4–3–2–1, começando com metrônomo em 80 bpm." },
    ],
  },
  {
    id: "fundamentos-03",
    titulo: "Notas Musicais",
    materia: "Iniciante • Fundamentos",
    corTag: "bg-indigo-100 text-indigo-700",
    data: "Aula 03",
    resumo: "Encontrar e nomear qualquer tecla branca a partir do Dó.",
    renderConteudo: () => (
      <div className="space-y-7 text-slate-700 text-base sm:text-lg leading-relaxed">
        <SecaoObjetiva titulo="1. As sete notas"><p className="text-center text-xl sm:text-2xl font-black text-indigo-950">Dó – Ré – Mi – Fá – Sol – Lá – Si</p><p className="mt-3">Depois do Si, a sequência recomeça no Dó.</p></SecaoObjetiva>
        <SecaoObjetiva titulo="2. A referência é o Dó"><p>O Dó é a tecla branca imediatamente <strong>antes do grupo de duas teclas pretas</strong>. As pretas se repetem em grupos de <strong>2 e 3</strong>.</p></SecaoObjetiva>
        <SecaoObjetiva titulo="3. Direção e regiões"><ListaObjetiva itens={[<>Para a <strong>direita</strong>, mais agudo; para a <strong>esquerda</strong>, mais grave.</>, <><strong>Grave:</strong> baixos. <strong>Média:</strong> região mais usada. <strong>Aguda:</strong> frases e detalhes.</>]} /></SecaoObjetiva>
        <SecaoObjetiva titulo="4. Oitava"><p>Do Dó até o próximo Dó são oito notas. Essa repetição da mesma nota, mais aguda ou mais grave, é uma <strong>oitava</strong>.</p></SecaoObjetiva>
        <TecladinhoExercicio
          titulo="Exercício: conte a partir do Dó"
          instrucao="Toque uma tecla branca e descubra o nome contando a partir do Dó mais próximo."
          notas={[
            { nome: "Dó", freq: 261.63 }, { nome: "Dó#", freq: 277.18, preta: true },
            { nome: "Ré", freq: 293.66 }, { nome: "Ré#", freq: 311.13, preta: true },
            { nome: "Mi", freq: 329.63 }, { nome: "Fá", freq: 349.23 },
            { nome: "Fá#", freq: 369.99, preta: true }, { nome: "Sol", freq: 392 },
            { nome: "Sol#", freq: 415.3, preta: true }, { nome: "Lá", freq: 440 },
            { nome: "Lá#", freq: 466.16, preta: true }, { nome: "Si", freq: 493.88 },
            { nome: "Dó", freq: 523.25 },
          ]}
          sequencia={[[0], [2], [4], [5], [7], [9], [11], [12]]}
          rotuloSequencia="Ouvir Dó até Dó"
          intervalo={480}
        />
        <SecaoObjetiva titulo="Como praticar"><ListaObjetiva itens={[<>Conte pelas brancas para a direita: Dó, Ré, Mi, Fá, Sol, Lá, Si.</>, <>À esquerda do Dó, conte ao contrário: Dó, Si, Lá, Sol...</>, <>Faça o inverso: fale um nome, por exemplo Sol, e encontre a tecla.</>]} /></SecaoObjetiva>
        <MetaAula>reconhecer as teclas brancas sem precisar contar devagar.</MetaAula>
        <SecaoObjetiva titulo="Evite"><ListaObjetiva itens={[<>Usar o grupo de três pretas como referência do Dó.</>, <>Contar na direção errada ou avançar sem praticar.</>]} /></SecaoObjetiva>
      </div>
    ),
    perguntas: [
      { pergunta: "1. Onde fica o Dó?", resposta: "Na tecla branca imediatamente antes do grupo de duas teclas pretas." },
      { pergunta: "2. O que é uma oitava?", resposta: "A repetição da mesma nota mais aguda ou mais grave, como de um Dó até o próximo Dó." },
    ],
  },
  {
    id: "fundamentos-04",
    titulo: "As três partes da música",
    materia: "Iniciante • Fundamentos",
    corTag: "bg-indigo-100 text-indigo-700",
    data: "Aula 04",
    resumo: "Acompanhar músicas em Dó maior com um padrão simples das duas mãos.",
    renderConteudo: () => (
      <div className="space-y-7 text-slate-700 text-base sm:text-lg leading-relaxed">
        <SecaoObjetiva titulo="1. As três partes da música"><ListaObjetiva itens={[<><strong>Rítmica:</strong> batida e pulsação.</>, <><strong>Melódica:</strong> uma nota de cada vez, como a voz.</>, <><strong>Harmônica:</strong> notas juntas, formando acordes.</>]} /><p className="mt-3">No teclado, a função principal é conduzir a harmonia, ajudando também no ritmo.</p></SecaoObjetiva>
        <SecaoObjetiva titulo="2. Mão direita: sempre igual"><p>Encontre o Dó central. Descendo Dó–Si–Lá–Sol, ache o Sol logo abaixo. Toque <strong>Sol + Dó juntos</strong> nos quatro tempos: <strong>1–2–3–4</strong>. Dedo 1 no Sol e dedo 2 ou 3 no Dó.</p></SecaoObjetiva>
        <SecaoObjetiva titulo="3. Mão esquerda: uma nota por compasso"><p className="text-center text-xl font-black text-indigo-950">Lá → Fá → Dó → Sol → repete</p><p className="mt-3">Toque somente no <strong>primeiro tempo</strong> de cada compasso. A mão direita continua sem parar. Algumas músicas usam só <strong>Fá e Dó</strong> na esquerda.</p></SecaoObjetiva>
        <TecladinhoExercicio
          titulo="Exercício: padrão das duas mãos"
          instrucao="Mão direita Sol + Dó nos 4 tempos. Grave no tempo 1: Lá, Fá, Dó e Sol."
          notas={[
            { nome: "Lá grave", freq: 110 }, { nome: "Fá grave", freq: 87.31 },
            { nome: "Dó grave", freq: 130.81 }, { nome: "Sol grave", freq: 98 },
            { nome: "Sol", freq: 392, dedo: "dedo 1" }, { nome: "Lá", freq: 440 },
            { nome: "Si", freq: 493.88 }, { nome: "Dó", freq: 523.25, dedo: "dedo 2 ou 3" },
          ]}
          sequencia={[[0,4,7],[4,7],[4,7],[4,7],[1,4,7],[4,7],[4,7],[4,7],[2,4,7],[4,7],[4,7],[4,7],[3,4,7],[4,7],[4,7],[4,7]]}
          rotuloSequencia="Ouvir o padrão"
          intervalo={650}
        />
        <MetaAula>trocar a mão esquerda automaticamente, mantendo a direita regular.</MetaAula>
        <SecaoObjetiva titulo="Evite"><ListaObjetiva itens={[<>Repetir a esquerda nos quatro tempos ou parar a direita na troca.</>, <>Cruzar os dedos ou usar pedal de sustain nesta etapa.</>]} /></SecaoObjetiva>
      </div>
    ),
    perguntas: [
      { pergunta: "1. O que a mão direita toca?", resposta: "Sol + Dó juntos, repetindo nos quatro tempos do compasso." },
      { pergunta: "2. Qual é a sequência principal da mão esquerda?", resposta: "Lá, Fá, Dó e Sol, uma nota por compasso, somente no primeiro tempo." },
    ],
  },
  {
    id: "fundamentos-05",
    titulo: "Sustenidos e Bemóis, Tom e Semitom",
    materia: "Iniciante • Fundamentos",
    corTag: "bg-indigo-100 text-indigo-700",
    data: "Aula 05",
    resumo: "Dar nome às teclas pretas e medir distâncias entre notas.",
    renderConteudo: () => (
      <div className="space-y-7 text-slate-700 text-base sm:text-lg leading-relaxed">
        <SecaoObjetiva titulo="Sustenido e bemol"><ListaObjetiva itens={[
          <><strong>Sustenido (#):</strong> sobe um semitom, para a direita. Dó → Dó#.</>,
          <><strong>Bemol (♭):</strong> desce um semitom, para a esquerda. Si → Si♭.</>,
          <>Cada tecla preta tem dois nomes: Dó# = Ré♭; Ré# = Mi♭; Fá# = Sol♭; Sol# = Lá♭; Lá# = Si♭.</>,
          <>Não há tecla preta entre Mi–Fá nem Si–Dó.</>,
          <>Brancas + pretas = <strong>12 notas</strong>, repetidas pelo teclado.</>,
        ]} /></SecaoObjetiva>
        <SecaoObjetiva titulo="Tom e semitom"><ListaObjetiva itens={[
          <><strong>Semitom:</strong> nota até a vizinha imediata. Ex.: Dó → Dó#.</>,
          <><strong>Tom:</strong> dois semitons. Ex.: Dó → Ré.</>,
          <><strong>Um tom e meio:</strong> três semitons. Ex.: Dó → Mi♭.</>,
        ]} /></SecaoObjetiva>
        <TecladinhoExercicio
          titulo="Exercício: os dois nomes de cada tecla preta"
          instrucao="Toque uma tecla preta e diga os dois nomes dela."
          notas={[
            { nome: "Dó", freq: 261.63 }, { nome: "Dó# = Ré♭", freq: 277.18, preta: true },
            { nome: "Ré", freq: 293.66 }, { nome: "Ré# = Mi♭", freq: 311.13, preta: true },
            { nome: "Mi", freq: 329.63 }, { nome: "Fá", freq: 349.23 },
            { nome: "Fá# = Sol♭", freq: 369.99, preta: true }, { nome: "Sol", freq: 392 },
            { nome: "Sol# = Lá♭", freq: 415.3, preta: true }, { nome: "Lá", freq: 440 },
            { nome: "Lá# = Si♭", freq: 466.16, preta: true }, { nome: "Si", freq: 493.88 },
            { nome: "Dó", freq: 523.25 },
          ]}
          sequencia={[[1], [3], [6], [8], [10]]}
          rotuloSequencia="Ouvir as teclas pretas"
          intervalo={650}
        />
        <MetaAula>saber onde fica qualquer nota, branca ou preta.</MetaAula>
        <SecaoObjetiva titulo="Evite"><ListaObjetiva itens={[<>Confundir a direção: subiu = sustenido; desceu = bemol.</>, <>Procurar tecla preta para Mi# ou Si#.</>]} /></SecaoObjetiva>
      </div>
    ),
    perguntas: [
      { pergunta: "1. Qual é a diferença entre sustenido e bemol?", resposta: "Sustenido sobe um semitom; bemol desce um semitom." },
      { pergunta: "2. Quantos semitons tem um tom?", resposta: "Dois semitons." },
    ],
  },
  {
    id: "fundamentos-06",
    titulo: "Como montar a Escala Maior",
    materia: "Iniciante • Fundamentos",
    corTag: "bg-indigo-100 text-indigo-700",
    data: "Aula 06",
    resumo: "Montar a escala maior em qualquer tonalidade com uma fórmula fixa.",
    renderConteudo: () => (
      <div className="space-y-7 text-slate-700 text-base sm:text-lg leading-relaxed">
        <SecaoObjetiva titulo="A fórmula"><p className="text-center text-lg sm:text-2xl font-black text-indigo-950">Tom – Tom – Semitom – Tom – Tom – Tom – Semitom</p><p className="mt-3">Atalho: só há semitom da <strong>3ª para a 4ª</strong> nota e da <strong>7ª para a 8ª</strong>. O resto é tom.</p><p className="mt-2">Dó maior usa só teclas brancas: Dó, Ré, Mi, Fá, Sol, Lá, Si, Dó.</p></SecaoObjetiva>
        <SecaoObjetiva titulo="Regra dos nomes"><p>Use cada nome uma única vez, sem repetir. Primeiro escreva os nomes em sequência a partir da tônica; depois ajuste com # ou ♭ para caber na fórmula.</p></SecaoObjetiva>
        <SecaoObjetiva titulo="Exemplo: Ré maior"><p className="text-center text-lg sm:text-xl font-black text-indigo-950">Ré → Mi → Fá# → Sol → Lá → Si → Dó# → Ré</p></SecaoObjetiva>
        <TecladinhoExercicio
          titulo="Exercício: ouça Ré maior"
          instrucao="Confira os semitons entre Fá#–Sol e Dó#–Ré."
          notas={[
            { nome: "Ré", freq: 293.66 }, { nome: "Mi", freq: 329.63 },
            { nome: "Fá#", freq: 369.99 }, { nome: "Sol", freq: 392 },
            { nome: "Lá", freq: 440 }, { nome: "Si", freq: 493.88 },
            { nome: "Dó#", freq: 554.37 }, { nome: "Ré", freq: 587.33 },
          ]}
          sequencia={[[0], [1], [2], [3], [4], [5], [6], [7]]}
          rotuloSequencia="Ouvir Ré maior"
          intervalo={480}
        />
        <SecaoObjetiva titulo="Como praticar"><ListaObjetiva itens={[<>Monte primeiro Dó, Ré, Mi, Fá, Sol, Lá e Si maiores.</>, <>Depois tente as tonalidades com sustenido e bemol.</>, <>Escreva todas para conferir na Aula 07.</>]} /></SecaoObjetiva>
        <MetaAula>aplicar a fórmula sem repetir nome de nota.</MetaAula>
        <SecaoObjetiva titulo="Evite"><ListaObjetiva itens={[<>Escrever Fá e Fá# na mesma escala.</>, <>Esquecer os semitons entre 3–4 e 7–8.</>]} /></SecaoObjetiva>
      </div>
    ),
    perguntas: [
      { pergunta: "1. Qual é a fórmula da escala maior?", resposta: "Tom, tom, semitom, tom, tom, tom, semitom." },
      { pergunta: "2. Quais são as notas de Ré maior?", resposta: "Ré, Mi, Fá#, Sol, Lá, Si, Dó# e Ré." },
    ],
  },
  {
    id: "fundamentos-07",
    titulo: "Escala Maior em todos os tons",
    materia: "Iniciante • Fundamentos",
    corTag: "bg-indigo-100 text-indigo-700",
    data: "Aula 07",
    resumo: "As 12 escalas maiores, sempre com a grafia de menos alterações.",
    renderConteudo: () => (
      <div className="space-y-7 text-slate-700 text-base sm:text-lg leading-relaxed">
        <SecaoObjetiva titulo="Regras"><ListaObjetiva itens={[
          <>Fórmula: <strong>tom–tom–semitom–tom–tom–tom–semitom</strong>; cada nome aparece uma única vez.</>,
          <>Escolha a grafia com menos alterações: Ré♭, Mi♭, Lá♭ e Si♭; Fá# e Sol♭ empatam e as duas valem.</>,
        ]} /></SecaoObjetiva>
        <EscalasMaioresInterativas />
        <SecaoObjetiva titulo="Exercício"><p>Sorteie uma tonalidade, escreva a escala de memória e confira pela fórmula. Use “Esconder / mostrar” para testar sem consultar. Repita até memorizar as 12.</p></SecaoObjetiva>
        <MetaAula>escrever qualquer escala maior sem consultar a tabela.</MetaAula>
        <SecaoObjetiva titulo="Evite"><ListaObjetiva itens={[<>Enarmonia errada: Mi maior usa Fá#/Sol#; Fá maior usa Si♭, não Lá#.</>]} /></SecaoObjetiva>
      </div>
    ),
    perguntas: [
      { pergunta: "1. Quais são as notas de Mi maior?", resposta: "Mi, Fá#, Sol#, Lá, Si, Dó#, Ré# e Mi." },
      { pergunta: "2. Por que usar Ré♭ maior em vez de Dó# maior?", resposta: "Porque Ré♭ maior tem menos alterações: 5 bemóis contra 7 sustenidos." },
    ],
  },
  {
    id: "fundamentos-08",
    titulo: "Digitação da Escala Maior em todos os tons",
    materia: "Iniciante • Fundamentos",
    corTag: "bg-indigo-100 text-indigo-700",
    data: "Aula 08",
    resumo: "Tocar as escalas maiores com a mão direita, em blocos de 3 e 4 notas.",
    renderConteudo: () => (
      <div className="space-y-7 text-slate-700 text-base sm:text-lg leading-relaxed">
        <SecaoObjetiva titulo="O padrão"><p className="text-center text-xl sm:text-2xl font-black text-indigo-950">Subindo: 1-2-3 | 1-2-3-4</p><p className="mt-3">Repita os blocos pelo teclado; o polegar passa por baixo na troca. Na nota mais aguda, vire com o dedo 5 e desça em blocos <strong>4-3-2-1</strong>.</p><p className="mt-2">Pense em blocos, não nota a nota. Comece devagar, com metrônomo — referência inicial de 80 bpm — e aumente aos poucos.</p></SecaoObjetiva>
        <SecaoObjetiva titulo="Por onde começar"><ListaObjetiva itens={[
          <><strong>Dó, Ré, Mi, Sol, Lá e Si maiores:</strong> dedo 1 na tônica.</>,
          <><strong>Ré♭, Mi♭, Fá, Lá♭ e Si♭ maiores:</strong> comece pelo Dó da escala, dedo 1 no Dó, seguindo as notas em ciclo.</>,
          <><strong>Fá# maior:</strong> comece pelo Si. <strong>Sol♭ maior:</strong> comece pelo Dó♭.</>,
          <>Alternativa em bemóis: dedo 3 na tônica, como em Mi♭, e depois seguir os blocos.</>,
        ]} /></SecaoObjetiva>
        <TecladinhoExercicio
          titulo="Exercício: Dó maior ida e volta"
          instrucao="Blocos 1-2-3 | 1-2-3-4, vira com o dedo 5 e desce 4-3-2-1."
          notas={[
            { nome: "Dó", freq: 261.63, dedo: "1" }, { nome: "Ré", freq: 293.66, dedo: "2" },
            { nome: "Mi", freq: 329.63, dedo: "3" }, { nome: "Fá", freq: 349.23, dedo: "1" },
            { nome: "Sol", freq: 392, dedo: "2" }, { nome: "Lá", freq: 440, dedo: "3" },
            { nome: "Si", freq: 493.88, dedo: "4" }, { nome: "Dó", freq: 523.25, dedo: "5" },
          ]}
          sequencia={[[0], [1], [2], [3], [4], [5], [6], [7], [6], [5], [4], [3], [2], [1], [0]]}
          rotuloSequencia="Ouvir ida e volta"
          comMetronomo
        />
        <SecaoObjetiva titulo="Como praticar"><ListaObjetiva itens={[<>Toque subindo e descendo pelo teclado.</>, <>Mantenha os blocos 3/4 e o metrônomo regular.</>, <>Repita nas 12 tonalidades, sempre começando devagar.</>]} /></SecaoObjetiva>
        <MetaAula>trocar de bloco automaticamente, sem pensar nota a nota.</MetaAula>
        <SecaoObjetiva titulo="Evite"><ListaObjetiva itens={[<>Começar rápido ou sem metrônomo.</>, <>Insistir no dedo 1 na tônica nas tonalidades de bemóis.</>]} /></SecaoObjetiva>
      </div>
    ),
    perguntas: [
      { pergunta: "1. Qual é o padrão de digitação subindo?", resposta: "Blocos 1-2-3 e 1-2-3-4, repetidos pelo teclado." },
      { pergunta: "2. Por onde começar nas tonalidades de bemóis?", resposta: "Pelo Dó da escala, com o dedo 1 no Dó, seguindo as notas em ciclo nos mesmos blocos." },
    ],
  },
  ...AULAS_MODULOS_2_A_9,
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