"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import { MarcaDagua } from "@/components/MarcaDagua";
import { LogoPortal } from "@/components/LogoPortal";
import { formatarNota, formatarDataHoraBR } from "@/lib/formatadores";
import {
  LogOut,
  Check,
  X,
  Save,
  Users,
  Eye,
  UserPlus,
  BookOpen,
  Clock,
  CheckCircle2,
} from "lucide-react";

interface PerfilAluno {
  id: string;
  email: string;
  nome: string;
  role: string;
  teste_liberado: boolean;
  ultimo_acesso: string | null;
}

interface QuestaoAdmin {
  id: number;
  ordem: number;
  aula_ref: string;
  enunciado: string;
  opcoes: Record<string, string>;
  correta: string;
  peso: number;
}

interface TentativaAdmin {
  id: string;
  aluno_id: string;
  numero_tentativa: number;
  respostas: Record<string, string>;
  nota_final: number;
  aprovado: boolean;
  created_at: string;
}

export default function AdminPage() {
  const router = useRouter();
  const [carregando, setCarregando] = useState(true);
  const [alunos, setAlunos] = useState<PerfilAluno[]>([]);
  const [questoes, setQuestoes] = useState<QuestaoAdmin[]>([]);
  const [alunoSelecionado, setAlunoSelecionado] = useState<string>("");
  const [questoesMarcadas, setQuestoesMarcadas] = useState<number[]>([]);
  const [tentativasAluno, setTentativasAluno] = useState<TentativaAdmin[]>([]);
  const [tentativaInspecionada, setTentativaInspecionada] =
    useState<TentativaAdmin | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [feedbackSucesso, setFeedbackSucesso] = useState("");

  const [novoNome, setNovoNome] = useState("");
  const [novoEmail, setNovoEmail] = useState("");
  const [novaSenha, setNovaSenha] = useState("");
  const [criandoAluno, setCriandoAluno] = useState(false);

  const mostrarMensagem = (msg: string) => {
    setFeedbackSucesso(msg);
    setTimeout(() => setFeedbackSucesso(""), 4000);
  };

  const carregarTudo = async (idPreferencial?: string) => {
    setCarregando(true);
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      router.push("/");
      return;
    }

    const { data: meuPerfil } = await supabase
      .from("perfis")
      .select("role")
      .eq("id", user.id)
      .single();

    if (meuPerfil?.role !== "admin") {
      router.push("/teste");
      return;
    }

    const { data: listaPerfis } = await supabase
      .from("perfis")
      .select("id, email, nome, role, teste_liberado, ultimo_acesso")
      .eq("role", "aluno")
      .order("created_at", { ascending: false });

    const { data: listaQuestoes } = await supabase
      .from("questoes")
      .select("*")
      .order("ordem", { ascending: true });

    const alunosData = (listaPerfis as PerfilAluno[]) || [];
    setAlunos(alunosData);
    setQuestoes((listaQuestoes as QuestaoAdmin[]) || []);

    const alvo = idPreferencial || alunoSelecionado || alunosData[0]?.id;
    if (alvo) {
      await selecionarAluno(alvo);
    }

    setCarregando(false);
  };

  const selecionarAluno = async (id: string) => {
    setAlunoSelecionado(id);
    setTentativaInspecionada(null);

    const { data: prova } = await supabase
      .from("provas_alunos")
      .select("questoes_ids")
      .eq("aluno_id", id)
      .maybeSingle();

    setQuestoesMarcadas(prova?.questoes_ids || []);

    const { data: tents } = await supabase
      .from("tentativas")
      .select("*")
      .eq("aluno_id", id)
      .order("numero_tentativa", { ascending: true });

    setTentativasAluno((tents as TentativaAdmin[]) || []);
  };

  useEffect(() => {
    carregarTudo();
  }, []);

  const handleCriarAluno = async (e: React.FormEvent) => {
    e.preventDefault();
    setCriandoAluno(true);

    try {
      const supabaseTemp = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        { auth: { persistSession: false, autoRefreshToken: false } }
      );

      const { data, error } = await supabaseTemp.auth.signUp({
        email: novoEmail.trim(),
        password: novaSenha,
        options: { data: { nome: novoNome.trim() } },
      });

      if (error) throw error;

      setNovoNome("");
      setNovoEmail("");
      setNovaSenha("");
      mostrarMensagem("Conta do aluno criada com sucesso!");

      await carregarTudo(data.user?.id);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Erro ao criar conta.";
      alert("Não foi possível criar: " + msg);
    } finally {
      setCriandoAluno(false);
    }
  };

  const alternarLiberacao = async (aluno: PerfilAluno) => {
    const novoStatus = !aluno.teste_liberado;
    await supabase
      .from("perfis")
      .update({ teste_liberado: novoStatus })
      .eq("id", aluno.id);

    setAlunos((prev) =>
      prev.map((a) =>
        a.id === aluno.id ? { ...a, teste_liberado: novoStatus } : a
      )
    );
    mostrarMensagem(
      novoStatus
        ? `Teste liberado para ${aluno.nome}!`
        : `Teste bloqueado para ${aluno.nome}.`
    );
  };

  const toggleQuestao = (qId: number) => {
    setQuestoesMarcadas((prev) =>
      prev.includes(qId) ? prev.filter((id) => id !== qId) : [...prev, qId]
    );
  };

  const salvarProvaAluno = async () => {
    if (!alunoSelecionado) return;
    setSalvando(true);
    const { error } = await supabase.from("provas_alunos").upsert({
      aluno_id: alunoSelecionado,
      questoes_ids: questoesMarcadas,
      updated_at: new Date().toISOString(),
    });
    setSalvando(false);

    if (error) {
      alert("Erro ao salvar: " + error.message);
    } else {
      mostrarMensagem("Questões da prova salvas com sucesso!");
    }
  };

  const sair = async () => {
    await supabase.auth.signOut();
    router.push("/");
  };

  if (carregando) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center font-bold">
        Carregando Painel do Professor...
      </div>
    );
  }

  const alunoAtual = alunos.find((a) => a.id === alunoSelecionado);
  const somaPesos = questoes
    .filter((q) => questoesMarcadas.includes(q.id))
    .reduce((acc, q) => acc + Number(q.peso), 0);

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 pb-10 relative">
      <header className="bg-slate-950 text-white px-4 py-3.5 shadow relative z-20">
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <LogoPortal tamanho="sm" escuro />
            <div>
              <span className="text-[11px] uppercase font-bold text-amber-400">
                Área Exclusiva • Prof. Ricardo Fontes
              </span>
              <h1 className="font-black text-lg leading-tight">
                Painel Admin • Teste 2026
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="flex items-center gap-1.5 text-xs bg-indigo-600 hover:bg-indigo-500 text-white font-bold px-3.5 py-2 rounded-xl"
            >
              <BookOpen className="w-4 h-4" /> Ver Aulas
            </Link>

            <button
              type="button"
              onClick={sair}
              className="flex items-center gap-1.5 text-xs bg-slate-800 hover:bg-slate-700 px-3 py-2 rounded-xl cursor-pointer"
            >
              <LogOut className="w-4 h-4" /> Sair
            </button>
          </div>
        </div>
      </header>

      {feedbackSucesso && (
        <div className="max-w-5xl mx-auto px-4 pt-4">
          <div className="bg-emerald-600 text-white text-xs sm:text-sm font-bold px-4 py-3 rounded-2xl shadow flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{feedbackSucesso}</span>
          </div>
        </div>
      )}

      <main className="relative z-10 max-w-5xl mx-auto px-4 pt-6 grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="space-y-4">
          <form
            onSubmit={handleCriarAluno}
            className="bg-white/95 rounded-2xl border border-slate-200 p-4 shadow-sm space-y-3"
          >
            <div className="flex items-center gap-2 font-black text-slate-800 text-sm">
              <UserPlus className="w-4 h-4 text-emerald-600" /> Cadastrar Novo
              Aluno
            </div>
            <input
              type="text"
              required
              value={novoNome}
              onChange={(e) => setNovoNome(e.target.value)}
              placeholder="Nome (ex: Lucas - Conta 1)"
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs outline-none focus:border-sky-500"
            />
            <input
              type="email"
              required
              value={novoEmail}
              onChange={(e) => setNovoEmail(e.target.value)}
              placeholder="Login (ex: aluno1@portal.com)"
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs outline-none focus:border-sky-500"
            />
            <input
              type="text"
              required
              minLength={6}
              value={novaSenha}
              onChange={(e) => setNovaSenha(e.target.value)}
              placeholder="Senha (mín. 6 caracteres)"
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs outline-none focus:border-sky-500"
            />
            <button
              type="submit"
              disabled={criandoAluno}
              className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold py-2.5 rounded-xl text-xs cursor-pointer"
            >
              {criandoAluno ? "Criando..." : "Criar Conta do Aluno"}
            </button>
          </form>

          <div className="bg-white/95 rounded-2xl border border-slate-200 p-4 shadow-sm h-fit">
            <div className="flex items-center gap-2 font-black text-slate-800 mb-3 text-sm">
              <Users className="w-4 h-4 text-sky-600" /> Alunos Cadastrados (
              {alunos.length})
            </div>

            {alunos.length === 0 ? (
              <p className="text-xs text-slate-500">
                Use o formulário acima para criar a primeira conta de aluno.
              </p>
            ) : (
              <div className="space-y-2">
                {alunos.map((aluno) => (
                  <div
                    key={aluno.id}
                    onClick={() => selecionarAluno(aluno.id)}
                    className={`p-3 rounded-xl border cursor-pointer transition-all ${
                      alunoSelecionado === aluno.id
                        ? "bg-sky-50 border-sky-500"
                        : "bg-slate-50 border-slate-200 hover:border-slate-300"
                    }`}
                  >
                    <div className="font-bold text-sm text-slate-900">
                      {aluno.nome || "Sem nome"}
                    </div>
                    <div className="text-xs text-slate-500 truncate">
                      {aluno.email}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-1 flex items-center gap-1">
                      <Clock className="w-3 h-3 text-slate-400 shrink-0" />
                      <span>
                        Último acesso: {formatarDataHoraBR(aluno.ultimo_acesso)}
                      </span>
                    </div>
                    <div className="mt-2 flex items-center justify-between">
                      <span
                        className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                          aluno.teste_liberado
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-slate-200 text-slate-600"
                        }`}
                      >
                        {aluno.teste_liberado ? "Teste Liberado" : "Bloqueado"}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          alternarLiberacao(aluno);
                        }}
                        className="text-xs underline font-bold text-sky-700 cursor-pointer"
                      >
                        {aluno.teste_liberado ? "Bloquear" : "Liberar"}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="md:col-span-2 space-y-6">
          {alunoAtual ? (
            <>
              <div className="bg-white/95 rounded-2xl border border-slate-200 p-5 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <h2 className="font-black text-base text-slate-900">
                    Notas & Gabarito Detalhado: {alunoAtual.nome}
                  </h2>
                  <span className="text-xs text-slate-500">
                    Último acesso:{" "}
                    <strong>
                      {formatarDataHoraBR(alunoAtual.ultimo_acesso)}
                    </strong>
                  </span>
                </div>

                {tentativasAluno.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    Este aluno ainda não enviou nenhuma tentativa.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {tentativasAluno.map((t) => (
                      <div
                        key={t.id}
                        className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 p-3 rounded-xl border border-slate-200"
                      >
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold text-sm">
                              Tentativa #{t.numero_tentativa}
                            </span>
                            <span
                              className={`text-xs font-black px-2 py-0.5 rounded-full ${
                                t.aprovado
                                  ? "bg-emerald-100 text-emerald-800"
                                  : "bg-amber-100 text-amber-800"
                              }`}
                            >
                              Nota: {formatarNota(t.nota_final)} / 20,0
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-500 mt-1 flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            <span>
                              Enviada em {formatarDataHoraBR(t.created_at)}
                            </span>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            setTentativaInspecionada(
                              tentativaInspecionada?.id === t.id ? null : t
                            )
                          }
                          className="inline-flex items-center gap-1 text-xs font-bold text-sky-700 hover:underline cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          {tentativaInspecionada?.id === t.id
                            ? "Ocultar Erros/Acertos"
                            : "Ver Erros/Acertos"}
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {tentativaInspecionada && (
                  <div className="mt-4 border-t border-slate-200 pt-4 space-y-2 max-h-96 overflow-y-auto">
                    <h3 className="text-xs font-black uppercase text-slate-500">
                      Correção da Tentativa #{tentativaInspecionada.numero_tentativa}
                    </h3>
                    {questoes
                      .filter((q) =>
                        Object.keys(tentativaInspecionada.respostas).includes(
                          String(q.id)
                        )
                      )
                      .map((q) => {
                        const respAluno =
                          tentativaInspecionada.respostas[String(q.id)];
                        const acertou = respAluno === q.correta;
                        return (
                          <div
                            key={q.id}
                            className={`p-3 rounded-xl border text-xs ${
                              acertou
                                ? "bg-emerald-50/70 border-emerald-200"
                                : "bg-red-50/70 border-red-200"
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2 font-bold">
                              <span>
                                #{q.ordem} - {q.enunciado}
                              </span>
                              {acertou ? (
                                <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                              ) : (
                                <X className="w-4 h-4 text-red-600 shrink-0" />
                              )}
                            </div>
                            <div className="mt-1 text-slate-700">
                              Aluno marcou: <strong>{respAluno}</strong> •
                              Gabarito: <strong>{q.correta}</strong> (Peso:{" "}
                              {formatarNota(q.peso)} pt)
                            </div>
                          </div>
                        );
                      })}
                  </div>
                )}
              </div>

              <div className="bg-white/95 rounded-2xl border border-slate-200 p-5 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                  <div>
                    <h2 className="font-black text-base text-slate-900">
                      Selecionar Questões do Teste 2026
                    </h2>
                    <p className="text-xs text-slate-500">
                      Marcadas: <strong>{questoesMarcadas.length}</strong>{" "}
                      questões (Soma bruta: {formatarNota(somaPesos)} pts →
                      convertido automaticamente para escala de 0 a 20,0)
                    </p>
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setQuestoesMarcadas(questoes.map((q) => q.id))
                      }
                      className="text-xs bg-slate-100 hover:bg-slate-200 px-3 py-2 rounded-xl font-bold cursor-pointer"
                    >
                      Marcar Todas (25)
                    </button>
                    <button
                      type="button"
                      disabled={salvando}
                      onClick={salvarProvaAluno}
                      className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-4 py-2 rounded-xl shadow cursor-pointer"
                    >
                      <Save className="w-4 h-4" />
                      {salvando ? "Salvando..." : "Salvar Prova"}
                    </button>
                  </div>
                </div>

                <div className="space-y-2 max-h-[520px] overflow-y-auto pr-1">
                  {questoes.map((q) => {
                    const marcada = questoesMarcadas.includes(q.id);
                    return (
                      <label
                        key={q.id}
                        className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-colors ${
                          marcada
                            ? "bg-indigo-50/70 border-indigo-300"
                            : "bg-slate-50 border-slate-200"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={marcada}
                          onChange={() => toggleQuestao(q.id)}
                          className="mt-1 w-4 h-4 accent-indigo-600"
                        />
                        <div className="flex-1 text-xs sm:text-sm">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-indigo-700 text-xs">
                              #{q.ordem} • {q.aula_ref}
                            </span>
                            <span className="text-[11px] font-bold bg-white px-2 py-0.5 rounded border border-slate-200">
                              {formatarNota(q.peso)} pt • Gabarito: {q.correta}
                            </span>
                          </div>
                          <p className="font-semibold text-slate-800 mt-1">
                            {q.enunciado}
                          </p>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>
            </>
          ) : (
            <div className="bg-white/95 rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
              Cadastre ou selecione um aluno à esquerda para liberar o teste e
              escolher as questões.
            </div>
          )}
        </div>
      </main>

      <MarcaDagua />
    </div>
  );
}