"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { TecladoTeste } from "@/components/TecladoTeste";
import { MarcaDagua } from "@/components/MarcaDagua";
import { LogoPortal } from "@/components/LogoPortal";
import { formatarNota, formatarDataHoraBR } from "@/lib/formatadores";
import {
  CheckCircle2,
  AlertTriangle,
  Send,
  LogOut,
  RotateCcw,
  Lock,
  ArrowLeft,
  Save,
  Clock,
} from "lucide-react";

interface QuestaoPublica {
  id: number;
  ordem: number;
  aula_ref: string;
  enunciado: string;
  opcoes: Record<string, string>;
  peso: number;
  notas_teclado: number[];
}

interface Tentativa {
  id: string;
  numero_tentativa: number;
  nota_final: number;
  aprovado: boolean;
  created_at: string;
}

export default function TesteAlunoPage() {
  const router = useRouter();
  const [carregando, setCarregando] = useState(true);
  const [userId, setUserId] = useState<string>("");
  const [nomeAluno, setNomeAluno] = useState("");
  const [liberado, setLiberado] = useState(false);
  const [questoes, setQuestoes] = useState<QuestaoPublica[]>([]);
  const [tentativas, setTentativas] = useState<Tentativa[]>([]);
  const [respostas, setRespostas] = useState<Record<number, string>>({});
  const [rascunhoRestaurado, setRascunhoRestaurado] = useState(false);
  const [modalConfirmarAberto, setModalConfirmarAberto] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [erroEnvio, setErroEnvio] = useState("");
  const [modoRefazer, setModoRefazer] = useState(false);

  const chaveRascunho = useCallback(
    (uid: string) => `caderno_digital_rascunho_teste2026_${uid}`,
    []
  );

  const carregarDados = async () => {
    setCarregando(true);
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      router.push("/");
      return;
    }

    setUserId(user.id);

    const { data: perfil } = await supabase
      .from("perfis")
      .select("nome, role, teste_liberado")
      .eq("id", user.id)
      .single();

    if (perfil?.role === "admin") {
      router.push("/admin");
      return;
    }

    setNomeAluno(perfil?.nome || user.email || "Aluno");
    setLiberado(!!perfil?.teste_liberado);

    const { data: qs } = await supabase.rpc("buscar_minhas_questoes");
    const listaQs = (qs as QuestaoPublica[]) || [];
    setQuestoes(listaQs);

    // Restaura rascunho salvo automaticamente se existir
    try {
      const salvo = localStorage.getItem(chaveRascunho(user.id));
      if (salvo) {
        const parsed = JSON.parse(salvo) as Record<number, string>;
        if (parsed && Object.keys(parsed).length > 0) {
          setRespostas(parsed);
          setRascunhoRestaurado(true);
        }
      }
    } catch {
      // ignora erro de leitura do storage
    }

    const { data: tents } = await supabase
      .from("tentativas")
      .select("id, numero_tentativa, nota_final, aprovado, created_at")
      .eq("aluno_id", user.id)
      .order("numero_tentativa", { ascending: true });

    setTentativas((tents as Tentativa[]) || []);
    setCarregando(false);
  };

  useEffect(() => {
    carregarDados();
  }, []);

  // Avisa se o aluno tentar fechar a aba com respostas não enviadas
  useEffect(() => {
    const jaAprovado = tentativas.some((t) => t.aprovado);
    const exibindoProva =
      liberado &&
      questoes.length > 0 &&
      !jaAprovado &&
      tentativas.length < 4 &&
      (tentativas.length === 0 || modoRefazer);

    const temRespostas = Object.keys(respostas).length > 0;

    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (exibindoProva && temRespostas && !enviando) {
        e.preventDefault();
        e.returnValue = "";
      }
    };

    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [liberado, questoes.length, tentativas, modoRefazer, respostas, enviando]);

  const selecionarOpcao = (questaoId: number, letra: string) => {
    setRespostas((prev) => {
      const atualizado = { ...prev, [questaoId]: letra };
      if (userId) {
        try {
          localStorage.setItem(chaveRascunho(userId), JSON.stringify(atualizado));
        } catch {
          // ignora erro de cota
        }
      }
      return atualizado;
    });
  };

  const abrirModalConfirmacao = () => {
    if (Object.keys(respostas).length < questoes.length) {
      alert(
        `Por favor, responda todas as ${questoes.length} questões antes de enviar (faltam ${
          questoes.length - Object.keys(respostas).length
        }).`
      );
      return;
    }
    setErroEnvio("");
    setModalConfirmarAberto(true);
  };

  const confirmarEnvioProva = async () => {
    if (enviando) return;
    setEnviando(true);
    setErroEnvio("");

    const { error } = await supabase.rpc("submeter_teste", {
      p_respostas: respostas,
    });

    if (error) {
      setErroEnvio("Erro ao enviar respostas: " + error.message);
      setEnviando(false);
      return;
    }

    // Limpa o rascunho local após envio confirmado
    if (userId) {
      try {
        localStorage.removeItem(chaveRascunho(userId));
      } catch {
        // ignora
      }
    }

    setEnviando(false);
    setModalConfirmarAberto(false);
    setRascunhoRestaurado(false);
    setModoRefazer(false);
    setRespostas({});
    await carregarDados();
  };

  const sair = async () => {
    await supabase.auth.signOut();
    router.push("/");
  };

  if (carregando) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center font-bold">
        Carregando Teste 2026...
      </div>
    );
  }

  const jaAprovado = tentativas.some((t) => t.aprovado);
  const ultimaTentativa = tentativas[tentativas.length - 1];
  const tentativasRestantes = Math.max(0, 4 - tentativas.length);
  const podeFazerAgora =
    liberado &&
    questoes.length > 0 &&
    !jaAprovado &&
    tentativasRestantes > 0 &&
    (tentativas.length === 0 || modoRefazer);

  return (
    <div className="min-h-screen bg-[#FAFAF9] text-slate-900 pb-16 relative">
      <header className="bg-slate-950 text-white px-4 py-3.5 sticky top-0 z-20 shadow">
        <div className="max-w-3xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <LogoPortal tamanho="sm" escuro />
            <div>
              <span className="text-[11px] uppercase tracking-wider text-sky-400 font-bold">
                Prof. Ricardo Fontes • Teste 2026
              </span>
              <h1 className="font-black text-base leading-tight">{nomeAluno}</h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="flex items-center gap-1.5 text-xs bg-indigo-600 hover:bg-indigo-500 text-white font-bold px-3 py-2 rounded-xl"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Aulas
            </Link>

            <button
              type="button"
              onClick={sair}
              className="flex items-center gap-1.5 text-xs bg-slate-800 hover:bg-slate-700 px-3 py-2 rounded-xl cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" /> Sair
            </button>
          </div>
        </div>
      </header>

      <main className="relative z-10 max-w-3xl mx-auto px-4 pt-6 space-y-6">
        {(!liberado || questoes.length === 0) && (
          <div className="bg-white/95 border border-slate-200 rounded-2xl p-8 text-center shadow-sm">
            <Lock className="w-10 h-10 text-amber-500 mx-auto mb-3" />
            <h2 className="font-black text-lg text-slate-900 mb-1">
              Teste 2026 Aguardando Liberação
            </h2>
            <p className="text-sm text-slate-600">
              O Prof. Ricardo Fontes ainda não liberou as questões para o seu usuário. Avise o professor na próxima aula!
            </p>
          </div>
        )}

        {liberado && questoes.length > 0 && !podeFazerAgora && ultimaTentativa && (
          <div
            className={`rounded-2xl p-6 border-2 shadow-sm ${
              jaAprovado
                ? "bg-emerald-50/95 border-emerald-400"
                : "bg-amber-50/95 border-amber-400"
            }`}
          >
            <div className="flex items-center gap-3 mb-3">
              {jaAprovado ? (
                <CheckCircle2 className="w-8 h-8 text-emerald-600 shrink-0" />
              ) : (
                <AlertTriangle className="w-8 h-8 text-amber-600 shrink-0" />
              )}
              <div>
                <h2 className="font-black text-xl text-slate-900">
                  {jaAprovado
                    ? "Parabéns! Você foi Aprovado no Teste 2026!"
                    : "Nota abaixo da média de aprovação"}
                </h2>
                <p className="text-xs text-slate-600">
                  Meta de aprovação: <strong>17,0 / 20,0</strong> • Tentativas usadas:{" "}
                  {tentativas.length} de 4
                </p>
              </div>
            </div>

            <div className="bg-white rounded-xl p-4 border border-slate-200 flex items-center justify-between mb-4">
              <span className="text-sm font-bold text-slate-600">Sua Nota Final:</span>
              <span className="text-3xl font-black text-slate-900">
                {formatarNota(ultimaTentativa.nota_final)}{" "}
                <span className="text-base font-bold text-slate-400">/ 20,0</span>
              </span>
            </div>

            {!jaAprovado && tentativasRestantes > 0 && (
              <button
                type="button"
                onClick={() => setModoRefazer(true)}
                className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3.5 rounded-xl text-sm shadow cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Refazer Teste ({tentativasRestantes}{" "}
                {tentativasRestantes === 1 ? "tentativa restante" : "tentativas restantes"})
              </button>
            )}

            {!jaAprovado && tentativasRestantes === 0 && (
              <p className="text-xs font-bold text-red-700 text-center">
                Você atingiu o limite máximo de 4 tentativas. Converse com o Prof. Ricardo Fontes.
              </p>
            )}
          </div>
        )}

        {podeFazerAgora && (
          <>
            <div className="bg-indigo-50/95 border border-indigo-200 rounded-2xl p-4 text-xs sm:text-sm text-indigo-950 flex flex-wrap items-center justify-between gap-2">
              <div>
                <strong>Instruções:</strong> Esta prova possui{" "}
                <strong>{questoes.length} questões</strong> (valor total:{" "}
                <strong>20,0 pontos</strong> | nota mínima: <strong>17,0</strong>). Você
                tem <strong>{tentativasRestantes}</strong>{" "}
                {tentativasRestantes === 1 ? "tentativa disponível" : "tentativas disponíveis"}.
              </div>
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-700 bg-white px-2.5 py-1 rounded-full border border-indigo-200">
                <Save className="w-3 h-3" /> Salvamento automático ativo
              </span>
            </div>

            {rascunhoRestaurado && (
              <div className="bg-emerald-50 border border-emerald-300 text-emerald-900 rounded-xl px-4 py-2.5 text-xs font-bold flex items-center justify-between">
                <span>
                  Respostas restauradas automaticamente de onde você parou.
                </span>
                <button
                  type="button"
                  onClick={() => setRascunhoRestaurado(false)}
                  className="underline ml-2 cursor-pointer"
                >
                  Ok
                </button>
              </div>
            )}

            <div className="space-y-6">
              {questoes.map((q, idx) => (
                <div
                  key={q.id}
                  className="bg-white/95 rounded-2xl border border-slate-200 p-5 shadow-sm"
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-indigo-600">
                      Questão {idx + 1} de {questoes.length} • {q.aula_ref}
                    </span>
                    <span className="text-xs font-bold bg-slate-100 text-slate-700 px-2.5 py-0.5 rounded-full">
                      Peso: {formatarNota(q.peso)} pt
                    </span>
                  </div>

                  <p className="font-bold text-slate-900 text-base mb-4 leading-snug">
                    {q.enunciado}
                  </p>

                  {q.notas_teclado && q.notas_teclado.length > 0 && (
                    <div className="mb-4">
                      <TecladoTeste notasDestacadas={q.notas_teclado} />
                    </div>
                  )}

                  <div className="space-y-2.5">
                    {(["A", "B", "C", "D"] as const).map((letra) => {
                      const marcada = respostas[q.id] === letra;
                      return (
                        <button
                          key={letra}
                          type="button"
                          onClick={() => selecionarOpcao(q.id, letra)}
                          className={`w-full text-left p-3.5 rounded-xl border-2 transition-all flex items-start gap-3 cursor-pointer ${
                            marcada
                              ? "bg-indigo-600 border-indigo-600 text-white font-semibold shadow-sm"
                              : "bg-slate-50 border-slate-200 hover:border-indigo-400 text-slate-800"
                          }`}
                        >
                          <span
                            className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-black shrink-0 ${
                              marcada
                                ? "bg-white text-indigo-600"
                                : "bg-slate-200 text-slate-700"
                            }`}
                          >
                            {letra}
                          </span>
                          <span className="text-sm leading-snug">{q.opcoes[letra]}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            <button
              type="button"
              disabled={enviando}
              onClick={abrirModalConfirmacao}
              className="w-full flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-black py-4 rounded-2xl text-base shadow-lg cursor-pointer"
            >
              <Send className="w-5 h-5" />
              Confirmar Todas as Respostas ({Object.keys(respostas).length}/{questoes.length})
            </button>
          </>
        )}

        {tentativas.length > 0 && (
          <div className="bg-white/95 rounded-2xl border border-slate-200 p-4">
            <h3 className="text-xs font-black uppercase text-slate-500 mb-3">
              Histórico das suas tentativas
            </h3>
            <div className="space-y-2">
              {tentativas.map((t) => (
                <div
                  key={t.id}
                  className="flex flex-wrap items-center justify-between gap-2 text-xs bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5"
                >
                  <div>
                    <span className="font-bold text-slate-900">
                      Tentativa #{t.numero_tentativa}
                    </span>
                    <span className="text-slate-500 ml-2 inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" /> {formatarDataHoraBR(t.created_at)}
                    </span>
                  </div>
                  <span
                    className={`font-black px-2.5 py-0.5 rounded-full ${
                      t.aprovado
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    Nota: {formatarNota(t.nota_final)} / 20,0
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* Modal próprio de confirmação de envio (Item 9) */}
      {modalConfirmarAberto && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <h3 className="font-black text-lg text-slate-900">
              Enviar respostas do Teste 2026?
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Você respondeu{" "}
              <strong>
                {Object.keys(respostas).length} de {questoes.length} questões
              </strong>
              . Após confirmar, esta tentativa será corrigida imediatamente.
            </p>

            {erroEnvio && (
              <div className="bg-red-50 border border-red-200 text-red-700 text-xs p-3 rounded-xl">
                {erroEnvio}
              </div>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={enviando}
                onClick={() => setModalConfirmarAberto(false)}
                className="px-4 py-2.5 rounded-xl text-sm font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-50 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={enviando}
                onClick={confirmarEnvioProva}
                className="px-5 py-2.5 rounded-xl text-sm font-black text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
              >
                {enviando ? "Enviando..." : "Enviar Agora"}
              </button>
            </div>
          </div>
        </div>
      )}

      <MarcaDagua />
    </div>
  );
}