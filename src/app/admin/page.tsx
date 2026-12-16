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
  GitCompare,
  ArrowRight,
  Pencil,
  KeyRound,
  Trash2,
} from "lucide-react";

interface PerfilAluno {
  id: string;
  email: string;
  email_contato: string | null;
  usuario: string | null;
  nome: string;
  role: string;
  teste_liberado: boolean;
  ultimo_acesso: string | null;
  ativo: boolean;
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

function normalizarUsuario(valor: string): string {
  return valor
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9._-]/g, "");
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

  // Comparação lado a lado (Item 8)
  const [modoComparacao, setModoComparacao] = useState(false);
  const [compIdA, setCompIdA] = useState<string>("");
  const [compIdB, setCompIdB] = useState<string>("");

  const [salvando, setSalvando] = useState(false);
  const [feedbackSucesso, setFeedbackSucesso] = useState("");
  const [erroForm, setErroForm] = useState("");

  // Cadastro novo aluno (Item 2)
  const [novoNome, setNovoNome] = useState("");
  const [novoUsuario, setNovoUsuario] = useState("");
  const [novoEmailContato, setNovoEmailContato] = useState("");
  const [novaSenha, setNovaSenha] = useState("");
  const [criandoAluno, setCriandoAluno] = useState(false);

  // Modais de Gestão do Aluno (Item 10)
  const [alunoEditando, setAlunoEditando] = useState<PerfilAluno | null>(null);
  const [editNome, setEditNome] = useState("");
  const [editUsuario, setEditUsuario] = useState("");
  const [editEmailContato, setEditEmailContato] = useState("");
  const [salvandoEdicao, setSalvandoEdicao] = useState(false);

  const [alunoResetSenha, setAlunoResetSenha] = useState<PerfilAluno | null>(null);
  const [senhaResetada, setSenhaResetada] = useState("");
  const [salvandoSenha, setSalvandoSenha] = useState(false);

  const [alunoExcluindo, setAlunoExcluindo] = useState<PerfilAluno | null>(null);
  const [excluindoAluno, setExcluindoAluno] = useState(false);

  const mostrarMensagem = (msg: string) => {
    setFeedbackSucesso(msg);
    setTimeout(() => setFeedbackSucesso(""), 4500);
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
      .select(
        "id, email, email_contato, usuario, nome, role, teste_liberado, ultimo_acesso, ativo"
      )
      .eq("role", "aluno")
      .eq("ativo", true)
      .order("created_at", { ascending: false });

    const { data: listaQuestoes } = await supabase
      .from("questoes")
      .select("*")
      .order("ordem", { ascending: true });

    const alunosData = (listaPerfis as PerfilAluno[]) || [];
    setAlunos(alunosData);
    setQuestoes((listaQuestoes as QuestaoAdmin[]) || []);

    const alvo =
      idPreferencial && alunosData.some((a) => a.id === idPreferencial)
        ? idPreferencial
        : alunosData.some((a) => a.id === alunoSelecionado)
        ? alunoSelecionado
        : alunosData[0]?.id || "";

    if (alvo) {
      await selecionarAluno(alvo);
    } else {
      setAlunoSelecionado("");
      setTentativasAluno([]);
      setQuestoesMarcadas([]);
    }

    setCarregando(false);
  };

  const selecionarAluno = async (id: string) => {
    setAlunoSelecionado(id);
    setTentativaInspecionada(null);
    setModoComparacao(false);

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

    const listaTents = (tents as TentativaAdmin[]) || [];
    setTentativasAluno(listaTents);

    if (listaTents.length >= 2) {
      setCompIdA(listaTents[listaTents.length - 2].id);
      setCompIdB(listaTents[listaTents.length - 1].id);
    } else {
      setCompIdA("");
      setCompIdB("");
    }
  };

  useEffect(() => {
    carregarTudo();
  }, []);

  const handleCriarAluno = async (e: React.FormEvent) => {
    e.preventDefault();
    setErroForm("");
    const userLimpo = normalizarUsuario(novoUsuario);

    if (userLimpo.length < 3) {
      setErroForm("O nome de usuário deve ter pelo menos 3 caracteres (letras, números, ponto ou traço).");
      return;
    }

    // Valida unicidade do usuário antes de criar
    const { data: existente } = await supabase
      .from("perfis")
      .select("id")
      .ilike("usuario", userLimpo)
      .maybeSingle();

    if (existente) {
      setErroForm(`O usuário "${userLimpo}" já está em uso por outro aluno.`);
      return;
    }

    setCriandoAluno(true);

    try {
      const emailTecnico = `${userLimpo}.${Date.now().toString().slice(-4)}@portal.local`;

      const supabaseTemp = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        { auth: { persistSession: false, autoRefreshToken: false } }
      );

      const { data, error } = await supabaseTemp.auth.signUp({
        email: emailTecnico,
        password: novaSenha,
        options: { data: { nome: novoNome.trim() } },
      });

      if (error) throw error;

      if (data.user?.id) {
        await supabase
          .from("perfis")
          .update({
            nome: novoNome.trim(),
            usuario: userLimpo,
            email_contato: novoEmailContato.trim() || null,
            ativo: true,
          })
          .eq("id", data.user.id);
      }

      setNovoNome("");
      setNovoUsuario("");
      setNovoEmailContato("");
      setNovaSenha("");
      mostrarMensagem(`Aluno "${novoNome.trim()}" (usuário: ${userLimpo}) criado com sucesso!`);

      await carregarTudo(data.user?.id);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Erro ao criar conta.";
      setErroForm("Não foi possível criar: " + msg);
    } finally {
      setCriandoAluno(false);
    }
  };

  // Ações de Edição, Reset de Senha e Arquivamento (Item 10)
  const abrirModalEditar = (aluno: PerfilAluno) => {
    setAlunoEditando(aluno);
    setEditNome(aluno.nome || "");
    setEditUsuario(aluno.usuario || aluno.email.split("@")[0] || "");
    setEditEmailContato(aluno.email_contato || "");
  };

  const salvarEdicaoAluno = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!alunoEditando) return;

    const userLimpo = normalizarUsuario(editUsuario);
    if (userLimpo.length < 3) {
      alert("O nome de usuário deve ter pelo menos 3 caracteres.");
      return;
    }

    setSalvandoEdicao(true);

    const { data: duplicado } = await supabase
      .from("perfis")
      .select("id")
      .ilike("usuario", userLimpo)
      .neq("id", alunoEditando.id)
      .maybeSingle();

    if (duplicado) {
      setSalvandoEdicao(false);
      alert(`O usuário "${userLimpo}" já pertence a outro aluno.`);
      return;
    }

    const { error } = await supabase
      .from("perfis")
      .update({
        nome: editNome.trim(),
        usuario: userLimpo,
        email_contato: editEmailContato.trim() || null,
      })
      .eq("id", alunoEditando.id);

    setSalvandoEdicao(false);

    if (error) {
      alert("Erro ao editar aluno: " + error.message);
      return;
    }

    setAlunos((prev) =>
      prev.map((a) =>
        a.id === alunoEditando.id
          ? {
              ...a,
              nome: editNome.trim(),
              usuario: userLimpo,
              email_contato: editEmailContato.trim() || null,
            }
          : a
      )
    );
    setAlunoEditando(null);
    mostrarMensagem("Dados do aluno atualizados com sucesso!");
  };

  const confirmarResetSenha = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!alunoResetSenha) return;

    setSalvandoSenha(true);
    const { error } = await supabase.rpc("admin_resetar_senha", {
      p_aluno_id: alunoResetSenha.id,
      p_nova_senha: senhaResetada,
    });
    setSalvandoSenha(false);

    if (error) {
      alert("Erro ao redefinir senha: " + error.message);
      return;
    }

    const nomeAlvo = alunoResetSenha.nome;
    setAlunoResetSenha(null);
    setSenhaResetada("");
    mostrarMensagem(`Nova senha definida com sucesso para ${nomeAlvo}!`);
  };

  const confirmarArquivarAluno = async () => {
    if (!alunoExcluindo) return;
    setExcluindoAluno(true);

    const { error } = await supabase
      .from("perfis")
      .update({ ativo: false, teste_liberado: false })
      .eq("id", alunoExcluindo.id);

    setExcluindoAluno(false);

    if (error) {
      alert("Erro ao excluir/arquivar aluno: " + error.message);
      return;
    }

    const nomeRemovido = alunoExcluindo.nome;
    setAlunoExcluindo(null);
    mostrarMensagem(`Aluno "${nomeRemovido}" removido da lista ativa.`);
    await carregarTudo();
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

  const tentativaA = tentativasAluno.find((t) => t.id === compIdA);
  const tentativaB = tentativasAluno.find((t) => t.id === compIdB);

  const calcularAcertos = (t?: TentativaAdmin) => {
    if (!t) return { acertos: 0, total: 0 };
    const qs = questoes.filter((q) =>
      Object.prototype.hasOwnProperty.call(t.respostas, String(q.id))
    );
    const acertos = qs.filter(
      (q) => t.respostas[String(q.id)] === q.correta
    ).length;
    return { acertos, total: qs.length };
  };

  const statsA = calcularAcertos(tentativaA);
  const statsB = calcularAcertos(tentativaB);
  const diffNota =
    tentativaA && tentativaB
      ? Number(tentativaB.nota_final) - Number(tentativaA.nota_final)
      : 0;
  const diffAcertos = statsB.acertos - statsA.acertos;

  const questoesComparadas =
    tentativaA && tentativaB
      ? questoes.filter(
          (q) =>
            Object.prototype.hasOwnProperty.call(
              tentativaA.respostas,
              String(q.id)
            ) ||
            Object.prototype.hasOwnProperty.call(
              tentativaB.respostas,
              String(q.id)
            )
        )
      : [];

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

            {erroForm && (
              <div className="bg-red-50 border border-red-200 text-red-700 text-xs p-2.5 rounded-xl font-medium">
                {erroForm}
              </div>
            )}

            <input
              type="text"
              required
              value={novoNome}
              onChange={(e) => setNovoNome(e.target.value)}
              placeholder="Nome Completo (ex: Maria Silva)"
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs outline-none focus:border-sky-500"
            />
            <input
              type="text"
              required
              autoCapitalize="none"
              value={novoUsuario}
              onChange={(e) => setNovoUsuario(normalizarUsuario(e.target.value))}
              placeholder="Usuário de acesso (ex: maria.silva)"
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs outline-none focus:border-sky-500"
            />
            <input
              type="text"
              required
              minLength={6}
              value={novaSenha}
              onChange={(e) => setNovaSenha(e.target.value)}
              placeholder="Senha Inicial (mín. 6 caracteres)"
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs outline-none focus:border-sky-500"
            />
            <input
              type="email"
              value={novoEmailContato}
              onChange={(e) => setNovoEmailContato(e.target.value)}
              placeholder="E-mail de contato (opcional)"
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
              <div className="space-y-2.5">
                {alunos.map((aluno) => {
                  const userExibido =
                    aluno.usuario || aluno.email.split("@")[0];
                  return (
                    <div
                      key={aluno.id}
                      onClick={() => selecionarAluno(aluno.id)}
                      className={`p-3 rounded-xl border cursor-pointer transition-all ${
                        alunoSelecionado === aluno.id
                          ? "bg-sky-50 border-sky-500"
                          : "bg-slate-50 border-slate-200 hover:border-slate-300"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-bold text-sm text-slate-900">
                            {aluno.nome || "Sem nome"}
                          </div>
                          <div className="text-xs font-semibold text-indigo-700">
                            Usuário: @{userExibido}
                          </div>
                          {aluno.email_contato && (
                            <div className="text-[11px] text-slate-500 truncate">
                              {aluno.email_contato}
                            </div>
                          )}
                        </div>

                        <div
                          className="flex items-center gap-1 shrink-0"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() => abrirModalEditar(aluno)}
                            className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 hover:text-indigo-600 hover:border-indigo-300 cursor-pointer"
                            title="Editar aluno"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setAlunoResetSenha(aluno);
                              setSenhaResetada("");
                            }}
                            className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 hover:text-amber-600 hover:border-amber-300 cursor-pointer"
                            title="Resetar senha"
                          >
                            <KeyRound className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setAlunoExcluindo(aluno)}
                            className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 hover:text-red-600 hover:border-red-300 cursor-pointer"
                            title="Excluir / arquivar aluno"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="text-[11px] text-slate-500 mt-1.5 flex items-center gap-1">
                        <Clock className="w-3 h-3 text-slate-400 shrink-0" />
                        <span>
                          Último acesso: {formatarDataHoraBR(aluno.ultimo_acesso)}
                        </span>
                      </div>

                      <div className="mt-2 flex items-center justify-between pt-1.5 border-t border-slate-200/70">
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
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="md:col-span-2 space-y-6">
          {alunoAtual ? (
            <>
              <div className="bg-white/95 rounded-2xl border border-slate-200 p-5 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div>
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

                  {tentativasAluno.length >= 2 && (
                    <button
                      type="button"
                      onClick={() => {
                        setModoComparacao((prev) => !prev);
                        setTentativaInspecionada(null);
                      }}
                      className={`inline-flex items-center gap-1.5 text-xs font-bold px-3.5 py-2 rounded-xl border transition-colors cursor-pointer ${
                        modoComparacao
                          ? "bg-indigo-600 text-white border-indigo-600"
                          : "bg-indigo-50 text-indigo-700 border-indigo-200 hover:bg-indigo-100"
                      }`}
                    >
                      <GitCompare className="w-3.5 h-3.5" />
                      {modoComparacao
                        ? "Voltar para Lista"
                        : "Comparar Tentativas"}
                    </button>
                  )}
                </div>

                {tentativasAluno.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    Este aluno ainda não enviou nenhuma tentativa.
                  </p>
                ) : modoComparacao && tentativaA && tentativaB ? (
                  <div className="space-y-4 border-t border-slate-200 pt-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                        <label className="text-[11px] font-black uppercase text-slate-500 block mb-1">
                          Primeira Referência
                        </label>
                        <select
                          value={compIdA}
                          onChange={(e) => setCompIdA(e.target.value)}
                          className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-bold"
                        >
                          {tentativasAluno.map((t) => (
                            <option key={t.id} value={t.id}>
                              Tentativa #{t.numero_tentativa} — Nota{" "}
                              {formatarNota(t.nota_final)}/20,0
                            </option>
                          ))}
                        </select>
                        <div className="mt-2 text-xs text-slate-600 space-y-0.5">
                          <div>
                            Data: <strong>{formatarDataHoraBR(tentativaA.created_at)}</strong>
                          </div>
                          <div>
                            Acertos:{" "}
                            <strong>
                              {statsA.acertos} de {statsA.total}
                            </strong>{" "}
                            • Nota:{" "}
                            <strong>{formatarNota(tentativaA.nota_final)} / 20,0</strong>
                          </div>
                        </div>
                      </div>

                      <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                        <label className="text-[11px] font-black uppercase text-slate-500 block mb-1">
                          Segunda Referência
                        </label>
                        <select
                          value={compIdB}
                          onChange={(e) => setCompIdB(e.target.value)}
                          className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-bold"
                        >
                          {tentativasAluno.map((t) => (
                            <option key={t.id} value={t.id}>
                              Tentativa #{t.numero_tentativa} — Nota{" "}
                              {formatarNota(t.nota_final)}/20,0
                            </option>
                          ))}
                        </select>
                        <div className="mt-2 text-xs text-slate-600 space-y-0.5">
                          <div>
                            Data: <strong>{formatarDataHoraBR(tentativaB.created_at)}</strong>
                          </div>
                          <div>
                            Acertos:{" "}
                            <strong>
                              {statsB.acertos} de {statsB.total}
                            </strong>{" "}
                            • Nota:{" "}
                            <strong>{formatarNota(tentativaB.nota_final)} / 20,0</strong>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-indigo-950">
                        Evolução (Tentativa #{tentativaA.numero_tentativa} → #
                        {tentativaB.numero_tentativa}):
                      </span>
                      <div className="flex items-center gap-3">
                        <span
                          className={`font-black px-2.5 py-0.5 rounded-full ${
                            diffNota > 0
                              ? "bg-emerald-100 text-emerald-800"
                              : diffNota < 0
                              ? "bg-red-100 text-red-800"
                              : "bg-slate-200 text-slate-700"
                          }`}
                        >
                          Nota:{" "}
                          {diffNota > 0
                            ? `+${formatarNota(diffNota)}`
                            : diffNota < 0
                            ? `-${formatarNota(Math.abs(diffNota))}`
                            : "0,0"}
                        </span>
                        <span
                          className={`font-black px-2.5 py-0.5 rounded-full ${
                            diffAcertos > 0
                              ? "bg-emerald-100 text-emerald-800"
                              : diffAcertos < 0
                              ? "bg-red-100 text-red-800"
                              : "bg-slate-200 text-slate-700"
                          }`}
                        >
                          Acertos:{" "}
                          {diffAcertos > 0
                            ? `+${diffAcertos}`
                            : `${diffAcertos}`}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
                      {questoesComparadas.map((q) => {
                        const respA = tentativaA.respostas[String(q.id)];
                        const respB = tentativaB.respostas[String(q.id)];
                        const acertouA = respA !== undefined && respA === q.correta;
                        const acertouB = respB !== undefined && respB === q.correta;

                        let seloTexto = "";
                        let seloClasse = "";

                        if (respA === undefined) {
                          seloTexto = `Só na Tentativa #${tentativaB.numero_tentativa}`;
                          seloClasse = "bg-slate-200 text-slate-700";
                        } else if (respB === undefined) {
                          seloTexto = `Só na Tentativa #${tentativaA.numero_tentativa}`;
                          seloClasse = "bg-slate-200 text-slate-700";
                        } else if (!acertouA && acertouB) {
                          seloTexto = "Errou → Acertou";
                          seloClasse = "bg-emerald-100 text-emerald-800";
                        } else if (acertouA && !acertouB) {
                          seloTexto = "Acertou → Errou";
                          seloClasse = "bg-red-100 text-red-800";
                        } else if (acertouA && acertouB) {
                          seloTexto = "Manteve acerto";
                          seloClasse = "bg-emerald-50 text-emerald-700 border border-emerald-200";
                        } else {
                          seloTexto = "Manteve erro";
                          seloClasse = "bg-amber-100 text-amber-800";
                        }

                        return (
                          <div
                            key={q.id}
                            className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 text-xs space-y-2"
                          >
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <span className="font-bold text-slate-900">
                                #{q.ordem} - {q.enunciado}
                              </span>
                              <span
                                className={`text-[11px] font-black px-2 py-0.5 rounded-full shrink-0 ${seloClasse}`}
                              >
                                {seloTexto}
                              </span>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 border-t border-slate-200/80">
                              <div>
                                <span className="text-slate-500">
                                  Tentativa #{tentativaA.numero_tentativa}:{" "}
                                </span>
                                {respA ? (
                                  <strong
                                    className={
                                      acertouA
                                        ? "text-emerald-700"
                                        : "text-red-700"
                                    }
                                  >
                                    {respA} {acertouA ? "✓" : "✗"}
                                  </strong>
                                ) : (
                                  <span className="italic text-slate-400">
                                    Não constava
                                  </span>
                                )}
                              </div>

                              <div className="flex items-center gap-1">
                                <ArrowRight className="w-3 h-3 text-slate-400 hidden sm:inline" />
                                <span className="text-slate-500">
                                  Tentativa #{tentativaB.numero_tentativa}:{" "}
                                </span>
                                {respB ? (
                                  <strong
                                    className={
                                      acertouB
                                        ? "text-emerald-700"
                                        : "text-red-700"
                                    }
                                  >
                                    {respB} {acertouB ? "✓" : "✗"}
                                  </strong>
                                ) : (
                                  <span className="italic text-slate-400">
                                    Não constava
                                  </span>
                                )}
                              </div>

                              <div className="sm:text-right">
                                <span className="text-slate-500">Gabarito: </span>
                                <strong className="text-slate-900">
                                  {q.correta}
                                </strong>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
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

                {!modoComparacao && tentativaInspecionada && (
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

      {/* Modal Editar Aluno (Item 10) */}
      {alunoEditando && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={salvarEdicaoAluno}
            className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4"
          >
            <h3 className="font-black text-lg text-slate-900">
              Editar Dados do Aluno
            </h3>
            <div className="space-y-3">
              <div>
                <label className="text-xs font-bold text-slate-600 block mb-1">
                  Nome Completo
                </label>
                <input
                  type="text"
                  required
                  value={editNome}
                  onChange={(e) => setEditNome(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-600 block mb-1">
                  Usuário de Acesso
                </label>
                <input
                  type="text"
                  required
                  value={editUsuario}
                  onChange={(e) =>
                    setEditUsuario(normalizarUsuario(e.target.value))
                  }
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-600 block mb-1">
                  E-mail de Contato (opcional)
                </label>
                <input
                  type="email"
                  value={editEmailContato}
                  onChange={(e) => setEditEmailContato(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setAlunoEditando(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={salvandoEdicao}
                className="px-4 py-2 rounded-xl text-xs font-black bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer"
              >
                {salvandoEdicao ? "Salvando..." : "Salvar Alterações"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Resetar Senha (Item 10) */}
      {alunoResetSenha && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={confirmarResetSenha}
            className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4"
          >
            <h3 className="font-black text-lg text-slate-900">
              Resetar Senha: {alunoResetSenha.nome}
            </h3>
            <p className="text-xs text-slate-600">
              Defina uma nova senha (mínimo 6 caracteres) para o usuário{" "}
              <strong>@{alunoResetSenha.usuario || alunoResetSenha.email.split("@")[0]}</strong>.
            </p>
            <input
              type="text"
              required
              minLength={6}
              value={senhaResetada}
              onChange={(e) => setSenhaResetada(e.target.value)}
              placeholder="Nova senha (ex: aluno123)"
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2.5 text-sm"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setAlunoResetSenha(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={salvandoSenha}
                className="px-4 py-2 rounded-xl text-xs font-black bg-amber-500 hover:bg-amber-600 text-slate-950 cursor-pointer"
              >
                {salvandoSenha ? "Atualizando..." : "Salvar Nova Senha"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Arquivar / Excluir Aluno (Item 10) */}
      {alunoExcluindo && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <h3 className="font-black text-lg text-slate-900">
              Remover aluno "{alunoExcluindo.nome}"?
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              O aluno será arquivado, sairá da lista ativa e perderá imediatamente o acesso ao portal (o histórico de provas fica preservado no banco caso você precise consultar no futuro).
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setAlunoExcluindo(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={excluindoAluno}
                onClick={confirmarArquivarAluno}
                className="px-4 py-2 rounded-xl text-xs font-black bg-red-600 hover:bg-red-700 text-white cursor-pointer"
              >
                {excluindoAluno ? "Removendo..." : "Confirmar Remoção"}
              </button>
            </div>
          </div>
        </div>
      )}

      <MarcaDagua />
    </div>
  );
}