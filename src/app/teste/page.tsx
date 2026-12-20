"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { MarcaDagua } from "@/components/MarcaDagua";
import { LogoPortal } from "@/components/LogoPortal";
import { formatarDataHoraBR } from "@/lib/formatadores";
import {
  calcularResultado,
  formatarPercentual,
  formatarResultadoTentativa,
  pontosParaAprovar,
  tentativaUsaPontosPorQuestao,
  type ResultadoAvaliacao,
} from "@/lib/pontuacao";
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
  Award,
  Trophy,
  Sparkles,
  X,
} from "lucide-react";

interface QuestaoPublica {
  id: number;
  ordem: number;
  aula_ref: string;
  enunciado: string;
  opcoes: Record<string, string>;
  peso: number;
}

interface Tentativa {
  id: string;
  avaliacao_numero: number;
  titulo_avaliacao: string;
  numero_tentativa: number;
  nota_final: number;
  aprovado: boolean;
  acertos: number | null;
  total_questoes: number | null;
  percentual: number | null;
  regra_pontuacao: string | null;
  created_at: string;
}

interface ResultadoEnvio {
  numero_tentativa: number;
  acertos: number;
  total_questoes: number;
  percentual: number;
  aprovado: boolean;
  tentativas_restantes: number;
}

export default function TesteAlunoPage() {
  const router = useRouter();
  const [carregando, setCarregando] = useState(true);
  const [userId, setUserId] = useState<string>("");
  const [nomeAluno, setNomeAluno] = useState("");
  const [liberado, setLiberado] = useState(false);
  const [avaliacaoAtual, setAvaliacaoAtual] = useState<number>(1);
  const [tituloAvaliacao, setTituloAvaliacao] = useState<string>("Avaliação 1");
  const [questoes, setQuestoes] = useState<QuestaoPublica[]>([]);
  const [tentativas, setTentativas] = useState<Tentativa[]>([]);
  const [respostas, setRespostas] = useState<Record<number, string>>({});
  const [rascunhoRestaurado, setRascunhoRestaurado] = useState(false);
  const [modalConfirmarAberto, setModalConfirmarAberto] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [erroEnvio, setErroEnvio] = useState("");
  const [modoRefazer, setModoRefazer] = useState(false);
  const [resultadoPopup, setResultadoPopup] = useState<ResultadoAvaliacao | null>(null);
  const [tentativasRestantesPopup, setTentativasRestantesPopup] = useState<number | null>(null);

  const chaveRascunho = useCallback(
    (uid: string, ciclo: number) => `caderno_digital_rascunho_v2_${uid}_av${ciclo}`,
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

    if ((perfil?.role === "admin" || perfil?.role === "professor")) {
      router.push("/admin");
      return;
    }

    setNomeAluno(perfil?.nome || user.email || "Aluno");
    setLiberado(!!perfil?.teste_liberado);

    const { data: provaInfo } = await supabase
      .from("provas_alunos")
      .select("avaliacao_atual, titulo_avaliacao")
      .eq("aluno_id", user.id)
      .maybeSingle();

    const cicloAtual = provaInfo?.avaliacao_atual ?? 1;
    const tituloAtual = provaInfo?.titulo_avaliacao || `Avaliação ${cicloAtual}`;
    setAvaliacaoAtual(cicloAtual);
    setTituloAvaliacao(tituloAtual);

    const { data: qs } = await supabase.rpc("buscar_minhas_questoes");
    const listaQs = (qs as QuestaoPublica[]) || [];
    setQuestoes(listaQs);

    try {
      const salvo = localStorage.getItem(chaveRascunho(user.id, cicloAtual));
      if (salvo) {
        const parsed = JSON.parse(salvo) as Record<number, string>;
        if (parsed && Object.keys(parsed).length > 0) {
          setRespostas(parsed);
          setRascunhoRestaurado(true);
        } else {
          setRespostas({});
          setRascunhoRestaurado(false);
        }
      } else {
        setRespostas({});
        setRascunhoRestaurado(false);
      }
    } catch {
      // ignora erro de leitura
    }

    const { data: tents } = await supabase
      .from("tentativas")
      .select("id, avaliacao_numero, titulo_avaliacao, numero_tentativa, nota_final, aprovado, acertos, total_questoes, percentual, regra_pontuacao, created_at")
      .eq("aluno_id", user.id)
      .order("avaliacao_numero", { ascending: true })
      .order("numero_tentativa", { ascending: true });

    setTentativas((tents as Tentativa[]) || []);
    setCarregando(false);
  };

  useEffect(() => {
    carregarDados();
  }, []);

  const tentativasCicloAtual = tentativas.filter(
    (t) => (t.avaliacao_numero ?? 1) === avaliacaoAtual
  );
  const tentativasAnteriores = tentativas.filter(
    (t) => (t.avaliacao_numero ?? 1) !== avaliacaoAtual
  );

  useEffect(() => {
    const jaAprovadoCiclo = tentativasCicloAtual.some((t) => t.aprovado);
    const exibindoProva =
      liberado &&
      questoes.length > 0 &&
      !jaAprovadoCiclo &&
      tentativasCicloAtual.length < 4 &&
      (tentativasCicloAtual.length === 0 || modoRefazer);

    const temRespostas = Object.keys(respostas).length > 0;

    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (exibindoProva && temRespostas && !enviando) {
        e.preventDefault();
        e.returnValue = "";
      }
    };

    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [liberado, questoes.length, tentativasCicloAtual, modoRefazer, respostas, enviando]);

  const selecionarOpcao = (questaoId: number, letra: string) => {
    setRespostas((prev) => {
      const atualizado = { ...prev, [questaoId]: letra };
      if (userId) {
        try {
          localStorage.setItem(chaveRascunho(userId, avaliacaoAtual), JSON.stringify(atualizado));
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

    const { data: resultadoEnvio, error } = await supabase.rpc("submeter_teste", {
      p_respostas: respostas,
    });

    if (error) {
      setErroEnvio("Erro ao enviar respostas: " + error.message);
      setEnviando(false);
      return;
    }

    if (userId) {
      try {
        localStorage.removeItem(chaveRascunho(userId, avaliacaoAtual));
      } catch {
        // ignora
      }
    }

    const envio = resultadoEnvio as ResultadoEnvio | null;
    if (envio) {
      setResultadoPopup(calcularResultado(envio.acertos, envio.total_questoes));
      setTentativasRestantesPopup(envio.tentativas_restantes);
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
        Carregando Avaliação...
      </div>
    );
  }

  const jaAprovado = tentativasCicloAtual.some((t) => t.aprovado);
  const ultimaTentativa = tentativasCicloAtual[tentativasCicloAtual.length - 1];
  const tentativasRestantes = Math.max(0, 4 - tentativasCicloAtual.length);
  const podeFazerAgora =
    liberado &&
    questoes.length > 0 &&
    !jaAprovado &&
    tentativasRestantes > 0 &&
    (tentativasCicloAtual.length === 0 || modoRefazer);

  return (
    <div className="min-h-screen bg-[#FAFAF9] text-slate-900 pb-16 relative">
      <header className="bg-slate-950 text-white px-4 py-3.5 sticky top-0 z-20 shadow">
        <div className="max-w-3xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <LogoPortal tamanho="sm" escuro />
            <div>
              <span className="text-[11px] uppercase tracking-wider text-sky-400 font-bold">
                by Ricardo Fontes • {tituloAvaliacao}
              </span>
              <h1 className="font-black text-base leading-tight">{nomeAluno}</h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="flex items-center gap-1.5 text-xs bg-indigo-600 hover:bg-indigo-500 text-white font-bold px-3 py-2 rounded-xl"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Ver Aulas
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
        {!liberado || questoes.length === 0 ? (
          <div className="bg-white/95 rounded-3xl border border-slate-200 p-8 text-center shadow-sm">
            <Lock className="w-12 h-12 text-amber-500 mx-auto mb-3" />
            <h2 className="text-xl font-black text-slate-900 mb-2">
              Nenhuma Avaliação Liberada no Momento
            </h2>
            <p className="text-sm text-slate-600 max-w-md mx-auto">
              Ricardo Fontes ainda não liberou uma avaliação para o seu usuário. Avise na próxima aula ou continue estudando seus materiais!
            </p>
            <Link
              href="/"
              className="inline-flex items-center gap-2 mt-5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm px-5 py-2.5 rounded-xl"
            >
              <ArrowLeft className="w-4 h-4" /> Voltar para o Caderno de Aulas
            </Link>
          </div>
        ) : jaAprovado ? (
          <div className="bg-emerald-50 border-2 border-emerald-400 rounded-3xl p-6 sm:p-8 text-center shadow-sm">
            <CheckCircle2 className="w-14 h-14 text-emerald-600 mx-auto mb-3" />
            <span className="inline-block bg-emerald-600 text-white text-xs font-black uppercase px-3 py-1 rounded-full mb-2">
              Aprovado • {tituloAvaliacao}
            </span>
            <h2 className="text-2xl font-black text-emerald-950 mb-1">
              {tentativaUsaPontosPorQuestao(ultimaTentativa)
                ? `Você fez ${formatarResultadoTentativa(ultimaTentativa)}`
                : `Nota Final: ${formatarResultadoTentativa(ultimaTentativa)}`}
            </h2>
            <p className="text-sm text-emerald-800">
              {tentativaUsaPontosPorQuestao(ultimaTentativa)
                ? "Parabéns! Você alcançou pelo menos 70% e concluiu esta avaliação."
                : "Excelente trabalho! Você concluiu esta avaliação na regra anterior."}
            </p>
          </div>
        ) : !podeFazerAgora ? (
          <div className="bg-amber-50 border-2 border-amber-300 rounded-3xl p-6 sm:p-8 text-center shadow-sm">
            <AlertTriangle className="w-12 h-12 text-amber-600 mx-auto mb-3" />
            <span className="inline-block bg-amber-200 text-amber-950 text-xs font-black uppercase px-3 py-1 rounded-full mb-2">
              {tituloAvaliacao}
            </span>
            <h2 className="text-xl font-black text-amber-950 mb-1">
              Tentativa #{ultimaTentativa?.numero_tentativa} —{" "}
              {formatarResultadoTentativa(ultimaTentativa)}
            </h2>
            <p className="text-sm text-amber-900 mb-4">
              {tentativaUsaPontosPorQuestao(ultimaTentativa) ? (
                <>
                  Para aprovar, acerte pelo menos <strong>70%</strong> das questões.{" "}
                </>
              ) : (
                <>Esta tentativa foi registrada na regra anterior. </>
              )}
              Você ainda tem <strong>{tentativasRestantes} tentativa(s)</strong> nesta
              avaliação.
            </p>

            {tentativasRestantes > 0 ? (
              <button
                type="button"
                onClick={() => setModoRefazer(true)}
                className="inline-flex items-center gap-2 bg-slate-900 hover:bg-slate-800 text-white font-bold px-6 py-3 rounded-2xl text-sm cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" /> Refazer Avaliação Agora
              </button>
            ) : (
              <p className="text-xs font-bold text-red-700">
                Você atingiu o limite máximo de 4 tentativas nesta avaliação. Converse com Ricardo Fontes.
              </p>
            )}
          </div>
        ) : (
          <>
            <div className="bg-sky-50 border border-sky-200 rounded-2xl p-4 text-xs sm:text-sm text-sky-950 flex flex-wrap items-center justify-between gap-2">
              <div>
                <strong>{tituloAvaliacao}</strong> • Tentativa{" "}
                <strong>{tentativasCicloAtual.length + 1} de 4</strong> • Vale{" "}
                <strong>{questoes.length} pontos</strong> • Aprovação com{" "}
                <strong>{pontosParaAprovar(questoes.length)} acertos (70%)</strong>
              </div>
              <div className="flex items-center gap-3">
                {Object.keys(respostas).length > 0 && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-100 px-2.5 py-0.5 rounded-full">
                    <Save className="w-3 h-3" /> Rascunho salvo
                  </span>
                )}
                <span className="font-bold text-sky-700">
                  {Object.keys(respostas).length}/{questoes.length} respondidas
                </span>
              </div>
            </div>

            {rascunhoRestaurado && Object.keys(respostas).length > 0 && (
              <div className="bg-indigo-50 border border-indigo-200 text-indigo-900 text-xs px-4 py-2.5 rounded-xl flex items-center justify-between gap-2">
                <span>
                  Restauramos automaticamente as respostas que você havia marcado anteriormente.
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setRespostas({});
                    setRascunhoRestaurado(false);
                    if (userId) localStorage.removeItem(chaveRascunho(userId, avaliacaoAtual));
                  }}
                  className="font-bold underline shrink-0 cursor-pointer"
                >
                  Limpar marcações
                </button>
              </div>
            )}

            <div className="space-y-4">
              {questoes.map((q, index) => (
                <div
                  key={q.id}
                  className="bg-white/95 rounded-2xl border border-slate-200 p-5 shadow-sm"
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-indigo-600">
                      Questão {index + 1} • {q.aula_ref}
                    </span>
                    <span className="text-xs font-semibold text-slate-400">
                      1 ponto
                    </span>
                  </div>

                  <p className="font-bold text-base text-slate-900 mb-4 leading-snug">
                    {q.enunciado}
                  </p>

                  <div className="space-y-2">
                    {(["A", "B", "C", "D"] as const).map((letra) => {
                      const selecionada = respostas[q.id] === letra;
                      return (
                        <button
                          key={letra}
                          type="button"
                          onClick={() => selecionarOpcao(q.id, letra)}
                          className={`w-full text-left p-3.5 rounded-xl border-2 text-sm transition-all flex items-start gap-3 cursor-pointer ${
                            selecionada
                              ? "bg-indigo-50 border-indigo-600 font-bold text-indigo-950"
                              : "bg-slate-50 border-slate-200 hover:border-slate-300 text-slate-800"
                          }`}
                        >
                          <span
                            className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-black shrink-0 ${
                              selecionada
                                ? "bg-indigo-600 text-white"
                                : "bg-white border border-slate-300 text-slate-600"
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
            </div>

            <button
              type="button"
              onClick={abrirModalConfirmacao}
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-black py-4 rounded-2xl text-base shadow-lg flex items-center justify-center gap-2 cursor-pointer"
            >
              <Send className="w-5 h-5" />
              Finalizar e Enviar Respostas
            </button>
          </>
        )}

        {tentativasCicloAtual.length > 0 && (
          <div id="historico-avaliacao" className="bg-white/95 rounded-2xl border border-slate-200 p-5 shadow-sm scroll-mt-24">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-500 mb-3">
              Tentativas em {tituloAvaliacao}
            </h3>
            <div className="space-y-2">
              {tentativasCicloAtual.map((t) => (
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
                    {formatarResultadoTentativa(t)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {tentativasAnteriores.length > 0 && (
          <div className="bg-white/95 rounded-2xl border border-slate-200 p-5 shadow-sm">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-500 mb-3 flex items-center gap-1.5">
              <Award className="w-4 h-4 text-indigo-600" /> Histórico de Avaliações Anteriores
            </h3>
            <div className="space-y-2">
              {tentativasAnteriores.map((t) => (
                <div
                  key={t.id}
                  className="flex flex-wrap items-center justify-between gap-2 text-xs bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5"
                >
                  <div>
                    <span className="font-black text-indigo-700 mr-2">
                      {t.titulo_avaliacao || `Avaliação ${t.avaliacao_numero}`}
                    </span>
                    <span className="font-bold text-slate-800">
                      • Tentativa #{t.numero_tentativa}
                    </span>
                    <span className="text-slate-500 ml-2 inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" /> {formatarDataHoraBR(t.created_at)}
                    </span>
                  </div>
                  <span
                    className={`font-black px-2.5 py-0.5 rounded-full ${
                      t.aprovado
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-slate-200 text-slate-700"
                    }`}
                  >
                    {formatarResultadoTentativa(t)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      {modalConfirmarAberto && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <h3 className="font-black text-lg text-slate-900">
              Enviar respostas de {tituloAvaliacao}?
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


      {resultadoPopup && (
        <div
          className="fixed inset-0 z-[60] bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="resultado-avaliacao-titulo"
        >
          <div className="relative w-full max-w-md overflow-hidden rounded-[2rem] border border-amber-200 bg-[#fffdf8] p-6 text-center shadow-2xl sm:p-8">
            <div className="absolute inset-x-0 top-0 h-2 bg-gradient-to-r from-indigo-700 via-amber-400 to-indigo-700" />
            <button
              type="button"
              aria-label="Fechar resultado"
              onClick={() => setResultadoPopup(null)}
              className="absolute right-4 top-4 rounded-full bg-white p-2 text-slate-600 shadow-sm ring-1 ring-slate-200 hover:bg-slate-50 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            <div
              className={`mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full ${
                resultadoPopup.faixa === "motivacao"
                  ? "bg-amber-100 text-amber-700"
                  : "bg-indigo-700 text-amber-300"
              }`}
            >
              {resultadoPopup.faixa === "perfeito" ? (
                <Trophy className="h-8 w-8" />
              ) : resultadoPopup.faixa === "aprovado" ? (
                <Sparkles className="h-8 w-8" />
              ) : (
                <RotateCcw className="h-8 w-8" />
              )}
            </div>

            <span
              className={`inline-block rounded-full px-3 py-1 text-[11px] font-black uppercase tracking-wider ${
                resultadoPopup.aprovado
                  ? "bg-emerald-100 text-emerald-800"
                  : "bg-amber-100 text-amber-900"
              }`}
            >
              {resultadoPopup.aprovado ? "Aprovado" : "Ainda não foi desta vez"}
            </span>
            <h2
              id="resultado-avaliacao-titulo"
              className="mt-3 text-3xl font-black text-indigo-950"
            >
              {resultadoPopup.titulo}
            </h2>
            <p className="mt-2 text-base font-semibold leading-relaxed text-slate-700">
              {resultadoPopup.mensagem}
            </p>

            <div className="mt-5 grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-white p-4 ring-1 ring-amber-200">
                <div className="text-[11px] font-black uppercase tracking-wider text-slate-500">
                  Pontos
                </div>
                <div className="mt-1 text-3xl font-black text-indigo-900">
                  {resultadoPopup.pontos}
                  <span className="text-base text-slate-500"> / {resultadoPopup.total}</span>
                </div>
              </div>
              <div className="rounded-2xl bg-white p-4 ring-1 ring-amber-200">
                <div className="text-[11px] font-black uppercase tracking-wider text-slate-500">
                  Acertos
                </div>
                <div className="mt-1 text-3xl font-black text-indigo-900">
                  {formatarPercentual(resultadoPopup.percentual)}
                </div>
              </div>
            </div>

            {tentativasRestantesPopup !== null && !resultadoPopup.aprovado && (
              <p className="mt-4 text-sm font-bold text-slate-600">
                {tentativasRestantesPopup > 0
                  ? `Você ainda tem ${tentativasRestantesPopup} tentativa(s).`
                  : "Você usou todas as tentativas desta avaliação."}
              </p>
            )}

            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
              <button
                type="button"
                onClick={() => setResultadoPopup(null)}
                className="flex-1 rounded-2xl bg-white px-5 py-3 text-sm font-black text-indigo-900 ring-1 ring-indigo-200 hover:bg-indigo-50 cursor-pointer"
              >
                Fechar
              </button>
              <button
                type="button"
                onClick={() => {
                  setResultadoPopup(null);
                  window.setTimeout(() => {
                    document
                      .getElementById("historico-avaliacao")
                      ?.scrollIntoView({ behavior: "smooth", block: "start" });
                  }, 50);
                }}
                className="flex-1 rounded-2xl bg-indigo-700 px-5 py-3 text-sm font-black text-white hover:bg-indigo-800 cursor-pointer"
              >
                Ver histórico
              </button>
            </div>
          </div>
        </div>
      )}

      <MarcaDagua />
    </div>
  );
}
