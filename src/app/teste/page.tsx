"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { NOTAS_TECLADO, tocarFrequencia } from "@/data/aulas";
import { MarcaDagua } from "@/components/MarcaDagua";
import {
  CheckCircle2,
  XCircle,
  RotateCcw,
  LogOut,
  Volume2,
  Lock,
  ArrowLeft,
} from "lucide-react";
import Link from "next/link";

interface QuestaoAluno {
  id: number;
  aula_ref: string;
  enunciado: string;
  opcoes: Record<string, string>;
  peso: number;
  tem_teclado: boolean;
  ordem: number;
}

interface Tentativa {
  id: string;
  numero_tentativa: number;
  nota_final: number;
  aprovado: boolean;
  created_at: string;
}

function MiniTecladoApoio() {
  const [notaAtiva, setNotaAtiva] = useState("");
  const brancas = NOTAS_TECLADO.filter((n) => !n.preta);
  const pretas = [
    { nota: "DÓ#", left: "10.2%" },
    { nota: "RÉ#", left: "24.5%" },
    { nota: "FÁ#", left: "53.2%" },
    { nota: "SOL#", left: "67.5%" },
    { nota: "LÁ#", left: "81.8%" },
  ];

  const tocar = (nota: string, freq: number) => {
    setNotaAtiva(nota);
    tocarFrequencia(freq, 0.6);
    setTimeout(() => setNotaAtiva(""), 300);
  };

  return (
    <div className="bg-slate-900 p-3 rounded-xl my-3 border border-slate-700">
      <div className="flex items-center gap-1.5 text-[11px] text-sky-300 font-bold mb-2">
        <Volume2 className="w-3.5 h-3.5" /> Teclado de Apoio (Toque para conferir as notas)
      </div>
      <div className="relative h-28 select-none">
        <div className="grid grid-cols-7 gap-1 h-full">
          {brancas.map((b) => (
            <button
              key={b.nota}
              type="button"
              onClick={() => tocar(b.nota, b.freq)}
              className={`rounded-b-lg flex flex-col justify-end items-center pb-1.5 font-extrabold text-[10px] cursor-pointer ${
                notaAtiva === b.nota
                  ? "bg-sky-300 text-slate-950"
                  : "bg-white text-slate-900"
              }`}
            >
              {b.nota}
            </button>
          ))}
        </div>
        {pretas.map((p) => {
          const dados = NOTAS_TECLADO.find((n) => n.nota === p.nota)!;
          return (
            <button
              key={p.nota}
              type="button"
              onClick={() => tocar(dados.nota, dados.freq)}
              style={{ left: p.left }}
              className={`absolute top-0 w-[9.8%] h-[58%] rounded-b-md flex flex-col justify-end items-center pb-1 font-bold text-[8px] z-10 cursor-pointer ${
                notaAtiva === p.nota
                  ? "bg-amber-400 text-slate-950"
                  : "bg-slate-950 text-white"
              }`}
            >
              {p.nota}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function Teste2026Page() {
  const router = useRouter();
  const [carregando, setCarregando] = useState(true);
  const [nomeAluno, setNomeAluno] = useState("");
  const [liberado, setLiberado] = useState(false);
  const [questoes, setQuestoes] = useState<QuestaoAluno[]>([]);
  const [tentativas, setTentativas] = useState<Tentativa[]>([]);
  const [respostas, setRespostas] = useState<Record<string, string>>({});
  const [enviando, setEnviando] = useState(false);
  const [modoRefazer, setModoRefazer] = useState(false);
  const [resultadoAtual, setResultadoAtual] = useState<{
    nota_final: number;
    aprovado: boolean;
    tentativa_atual: number;
    tentativas_restantes: number;
  } | null>(null);

  const carregarDados = async () => {
    setCarregando(true);
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      router.push("/login");
      return;
    }

    const { data: perfil } = await supabase
      .from("perfis")
      .select("nome, email, teste_liberado, role")
      .eq("id", user.id)
      .single();

    if (perfil?.role === "admin") {
      router.push("/admin");
      return;
    }

    setNomeAluno(perfil?.nome || user.email || "Aluno");
    setLiberado(Boolean(perfil?.teste_liberado));

    if (perfil?.teste_liberado) {
      const { data: qs } = await supabase.rpc("buscar_minhas_questoes");
      setQuestoes((qs as QuestaoAluno[]) || []);

      const { data: tents } = await supabase
        .from("tentativas")
        .select("id, numero_tentativa, nota_final, aprovado, created_at")
        .eq("aluno_id", user.id)
        .order("numero_tentativa", { ascending: true });

      setTentativas((tents as Tentativa[]) || []);
    }

    setCarregando(false);
  };

  useEffect(() => {
    carregarDados();
  }, []);

  const handleConfirmarProva = async () => {
    if (Object.keys(respostas).length < questoes.length) {
      alert(
        `Você respondeu ${Object.keys(respostas).length} de ${questoes.length} questões. Responda todas antes de confirmar!`
      );
      return;
    }

    if (
      !confirm(
        "Confirmar envio de todas as respostas? Você verá sua nota final imediatamente."
      )
    ) {
      return;
    }

    setEnviando(true);
    const { data, error } = await supabase.rpc("enviar_respostas_teste", {
      p_respostas: respostas,
    });

    setEnviando(false);

    if (error) {
      alert(error.message);
      return;
    }

    setResultadoAtual(data);
    setModoRefazer(false);
    await carregarDados();
  };

  const sair = async () => {
    await supabase.auth.signOut();
    router.push("/");
  };

  if (carregando) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center text-slate-600 font-bold">
        Carregando Teste 2026...
      </div>
    );
  }

  const jaAprovado = tentativas.some((t) => t.aprovado);
  const ultimaTentativa = tentativas[tentativas.length - 1];
  const tentativasRestantes = jaAprovado ? 0 : Math.max(0, 4 - tentativas.length);
  const mostrarResultado =
    resultadoAtual !== null || (tentativas.length > 0 && !modoRefazer);

  const notaExibida = resultadoAtual
    ? resultadoAtual.nota_final
    : ultimaTentativa?.nota_final ?? 0;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-10 relative">
      <header className="bg-slate-950 text-white px-4 py-4 sticky top-0 z-20 shadow">
        <div className="max-w-3xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/" className="text-slate-400 hover:text-white">
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div>
              <span className="text-[11px] uppercase tracking-wider text-sky-400 font-bold">
                Prof. Ricardo Fontes • Avaliação Oficial
              </span>
              <h1 className="font-black text-base sm:text-lg">
                Teste 2026 • {nomeAluno}
              </h1>
            </div>
          </div>

          <button
            type="button"
            onClick={sair}
            className="flex items-center gap-1.5 text-xs bg-slate-800 hover:bg-slate-700 px-3 py-2 rounded-xl cursor-pointer"
          >
            <LogOut className="w-4 h-4" /> Sair
          </button>
        </div>
      </header>

      <main className="relative z-10 max-w-3xl mx-auto px-4 pt-6">
        {!liberado ? (
          <div className="bg-white/95 border border-slate-200 rounded-3xl p-8 text-center shadow-sm mt-8">
            <Lock className="w-12 h-12 text-amber-500 mx-auto mb-3" />
            <h2 className="text-xl font-black text-slate-900">
              Teste 2026 ainda não liberado
            </h2>
            <p className="text-sm text-slate-600 mt-2 max-w-md mx-auto">
              Seu cadastro está ativo, mas o Prof. Ricardo Fontes ainda precisa
              liberar as questões da sua prova.
            </p>
          </div>
        ) : questoes.length === 0 ? (
          <div className="bg-white/95 border border-slate-200 rounded-3xl p-8 text-center shadow-sm mt-8">
            <h2 className="text-lg font-bold">
              Nenhuma questão selecionada para você ainda.
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Aguarde o professor montar o seu caderno de teste.
            </p>
          </div>
        ) : mostrarResultado ? (
          <div className="bg-white/95 border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm text-center space-y-5">
            {jaAprovado || notaExibida >= 17 ? (
              <>
                <CheckCircle2 className="w-16 h-16 text-emerald-500 mx-auto" />
                <div className="inline-block bg-emerald-100 text-emerald-800 text-xs font-black px-3 py-1 rounded-full">
                  APROVADO NO TESTE 2026
                </div>
                <h2 className="text-3xl font-black text-slate-900">
                  Nota Final: {notaExibida.toFixed(1)} / 20,0
                </h2>
                <p className="text-sm text-slate-600 max-w-md mx-auto">
                  Parabéns! Você atingiu a média mínima de 17,0 pontos e concluiu
                  a avaliação com sucesso.
                </p>
              </>
            ) : (
              <>
                <XCircle className="w-16 h-16 text-amber-500 mx-auto" />
                <div className="inline-block bg-amber-100 text-amber-800 text-xs font-black px-3 py-1 rounded-full">
                  NOTA ABAIXO DA MÉDIA (MÍNIMO: 17,0)
                </div>
                <h2 className="text-3xl font-black text-slate-900">
                  Sua Nota: {notaExibida.toFixed(1)} / 20,0
                </h2>
                <p className="text-sm text-slate-600 max-w-md mx-auto">
                  Revise as aulas no portal e tente novamente. Por regra da
                  avaliação, o gabarito individual fica disponível apenas com o
                  professor.
                </p>

                {tentativasRestantes > 0 ? (
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setRespostas({});
                        setResultadoAtual(null);
                        setModoRefazer(true);
                      }}
                      className="inline-flex items-center gap-2 bg-sky-600 hover:bg-sky-700 text-white font-bold px-6 py-3.5 rounded-2xl text-sm shadow cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4" /> Refazer Teste (Restam{" "}
                      {tentativasRestantes}{" "}
                      {tentativasRestantes === 1 ? "chance" : "chances"})
                    </button>
                  </div>
                ) : (
                  <div className="bg-red-50 border border-red-200 text-red-800 text-xs font-bold p-4 rounded-2xl">
                    Você utilizou todas as 3 chances de refazer o teste. Converse
                    com o Prof. Ricardo Fontes na próxima aula!
                  </div>
                )}
              </>
            )}

            <div className="border-t border-slate-100 pt-4 text-left">
              <h3 className="text-xs font-bold uppercase text-slate-400 mb-2">
                Histórico de Tentativas
              </h3>
              <div className="space-y-1.5">
                {tentativas.map((t) => (
                  <div
                    key={t.id}
                    className="flex items-center justify-between text-xs bg-slate-50 px-3 py-2 rounded-xl"
                  >
                    <span className="font-bold">
                      {t.numero_tentativa === 1
                        ? "1ª Tentativa (Original)"
                        : `${t.numero_tentativa - 1}º Refazimento`}
                    </span>
                    <span
                      className={`font-black ${
                        t.aprovado ? "text-emerald-600" : "text-amber-600"
                      }`}
                    >
                      {Number(t.nota_final).toFixed(1)} / 20,0
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="bg-sky-50 border border-sky-200 rounded-2xl p-4 text-xs sm:text-sm text-sky-950 flex flex-wrap items-center justify-between gap-2">
              <span>
                <strong>Meta de aprovação:</strong> 17,0 de 20,0 pontos •{" "}
                <strong>Questões:</strong> {questoes.length}
              </span>
              <span className="font-bold text-sky-700">
                Tentativa {tentativas.length + 1} de 4
              </span>
            </div>

            {questoes.map((q, idx) => (
              <div
                key={q.id}
                className="bg-white/95 border border-slate-200 rounded-2xl p-5 shadow-sm"
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-xs font-bold text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-lg">
                    Questão {idx + 1} • {q.aula_ref}
                  </span>
                  <span className="text-xs font-bold text-slate-400">
                    Peso: {Number(q.peso).toFixed(1)} pt
                  </span>
                </div>

                <p className="font-bold text-slate-900 text-sm sm:text-base leading-snug">
                  {q.enunciado}
                </p>

                {q.tem_teclado && <MiniTecladoApoio />}

                <div className="space-y-2 mt-4">
                  {(["A", "B", "C", "D"] as const).map((letra) => {
                    const selecionada = respostas[String(q.id)] === letra;
                    return (
                      <button
                        key={letra}
                        type="button"
                        onClick={() =>
                          setRespostas((prev) => ({
                            ...prev,
                            [String(q.id)]: letra,
                          }))
                        }
                        className={`w-full text-left p-3.5 rounded-xl border text-xs sm:text-sm transition-all flex items-start gap-3 cursor-pointer ${
                          selecionada
                            ? "bg-sky-600 border-sky-700 text-white font-semibold shadow-sm"
                            : "bg-slate-50 border-slate-200 hover:border-sky-400 text-slate-800"
                        }`}
                      >
                        <span
                          className={`w-6 h-6 rounded-lg flex items-center justify-center font-black text-xs shrink-0 ${
                            selecionada
                              ? "bg-white text-sky-700"
                              : "bg-slate-200 text-slate-700"
                          }`}
                        >
                          {letra}
                        </span>
                        <span className="pt-0.5">{q.opcoes[letra]}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}

            <div className="sticky bottom-4 bg-white/95 backdrop-blur border border-slate-200 p-4 rounded-2xl shadow-lg flex items-center justify-between gap-3">
              <span className="text-xs sm:text-sm font-bold text-slate-700">
                Respondidas: {Object.keys(respostas).length} / {questoes.length}
              </span>
              <button
                type="button"
                disabled={enviando}
                onClick={handleConfirmarProva}
                className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-black px-6 py-3 rounded-xl text-sm shadow cursor-pointer"
              >
                {enviando ? "Calculando Nota..." : "Confirmar Todas as Respostas"}
              </button>
            </div>
          </div>
        )}
      </main>

      <MarcaDagua />
    </div>
  );
}