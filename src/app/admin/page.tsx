"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { MarcaDagua } from "@/components/MarcaDagua";
import { LogoPortal } from "@/components/LogoPortal";
import { formatarDataHoraBR } from "@/lib/formatadores";
import {
  formatarPercentual,
  formatarResultadoTentativa,
  pontosParaAprovar,
  tentativaUsaPontosPorQuestao,
} from "@/lib/pontuacao";
import { CifrasAdmin } from "@/components/CifrasAdmin";
import { LinhaProgresso, concluidasDoAluno, marcadorProfessor, statusDoModulo, ultimaAulaConcluida } from "@/lib/progresso";
import { LISTA_AULAS, MODULOS_FUNDAMENTOS, moduloDaAula } from "@/data/aulas";
import { MenuPortal } from "@/components/MenuPortal";
import {
  LogOut,
  Check,
  X,
  Save,
  Users,
  Eye,
  EyeOff,
  UserPlus,
  BookOpen,
  Clock,
  CheckCircle2,
  GitCompare,
  ArrowRight,
  Pencil,
  KeyRound,
  Trash2,
  PlusCircle,
  FileSpreadsheet,
  Sparkles,
  Music2,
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
  aulas_liberadas: string[] | null;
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
  avaliacao_numero: number;
  titulo_avaliacao: string;
  numero_tentativa: number;
  respostas: Record<string, string>;
  nota_final: number;
  aprovado: boolean;
  acertos: number | null;
  total_questoes: number | null;
  percentual: number | null;
  regra_pontuacao: string | null;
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

// Hierarquia de liberacao (11.08 item 3): categoria -> modulos -> aulas,
// sobre o mesmo aulas_liberadas (array de ids).
const IDS_INICIANTE = LISTA_AULAS.filter((a) => a.materia.startsWith("Iniciante")).map((a) => a.id);
const IDS_INTERMEDIARIO = LISTA_AULAS.filter((a) => !a.materia.startsWith("Iniciante")).map((a) => a.id);
const idsDoModulo = (numero: number) =>
  LISTA_AULAS.filter((a) => moduloDaAula(a.id) === numero).map((a) => a.id);
// Regra legada: quem tinha Fundamentos alem da Aula 01 acessava tudo.
// Expandir para ids explicitos permite bloquear um modulo sem tirar os outros.
function expandirLiberadas(atuais: string[]): string[] {
  const temFundamentosCompleto = atuais.some(
    (id) => /^fundamentos-0[2-8]$/.test(id) || /^m(0[2-9]|10)-a\d+$/.test(id)
  );
  return temFundamentosCompleto
    ? Array.from(new Set([...atuais, ...IDS_INICIANTE]))
    : atuais;
}

export default function AdminPage() {
  const router = useRouter();
  const [abaAtiva, setAbaAtiva] = useState<"alunos" | "questoes" | "cifras">("alunos");

  useEffect(() => {
    const aba = new URLSearchParams(window.location.search).get("aba");
    if (aba === "alunos" || aba === "questoes" || aba === "cifras") {
      setAbaAtiva(aba);
    }
  }, []);
  const [carregando, setCarregando] = useState(true);
  const [alunos, setAlunos] = useState<PerfilAluno[]>([]);
  const [questoes, setQuestoes] = useState<QuestaoAdmin[]>([]);
  const [alunoSelecionado, setAlunoSelecionado] = useState<string>("");
  // Progresso (11.08 itens 1/2); vazio se migration ainda nao aplicada.
  const [progresso, setProgresso] = useState<LinhaProgresso[]>([]);
  const [marcadorInput, setMarcadorInput] = useState<string>("");
  const [salvandoMarcador, setSalvandoMarcador] = useState(false);

  // Avaliação ativa do aluno selecionado
  const [avaliacaoAtualAluno, setAvaliacaoAtualAluno] = useState<number>(1);
  const [tituloAvaliacaoInput, setTituloAvaliacaoInput] = useState<string>("Avaliação 1");
  const [questoesMarcadas, setQuestoesMarcadas] = useState<number[]>([]);

  // Histórico e filtro por avaliação
  const [tentativasAluno, setTentativasAluno] = useState<TentativaAdmin[]>([]);
  const [filtroAvaliacao, setFiltroAvaliacao] = useState<number | "todas">("todas");
  const [tentativaInspecionada, setTentativaInspecionada] =
    useState<TentativaAdmin | null>(null);

  // Comparação lado a lado
  const [modoComparacao, setModoComparacao] = useState(false);
  const [compIdA, setCompIdA] = useState<string>("");
  const [compIdB, setCompIdB] = useState<string>("");

  const [salvando, setSalvando] = useState(false);
  const [salvandoAulas, setSalvandoAulas] = useState(false);
  const [feedbackSucesso, setFeedbackSucesso] = useState("");
  const [erroForm, setErroForm] = useState("");

  // Cadastro novo aluno (100% sem e-mail)
  const [novoNome, setNovoNome] = useState("");
  const [novoUsuario, setNovoUsuario] = useState("");
  const [novaSenha, setNovaSenha] = useState("");
  const [mostrarNovaSenha, setMostrarNovaSenha] = useState(false);
  const [criandoAluno, setCriandoAluno] = useState(false);
  const [meuRole, setMeuRole] = useState<string>("");
  const [novoTipo, setNovoTipo] = useState<"aluno" | "professor">("aluno");
  const podeExcluir = meuRole === "admin";

  // Modais de Gestão do Aluno
  const [alunoEditando, setAlunoEditando] = useState<PerfilAluno | null>(null);
  const [editNome, setEditNome] = useState("");
  const [editUsuario, setEditUsuario] = useState("");
  const [salvandoEdicao, setSalvandoEdicao] = useState(false);

  const [alunoResetSenha, setAlunoResetSenha] = useState<PerfilAluno | null>(null);
  const [senhaResetada, setSenhaResetada] = useState("");
  const [mostrarSenhaResetada, setMostrarSenhaResetada] = useState(false);
  const [salvandoSenha, setSalvandoSenha] = useState(false);

  const [alunoExcluindo, setAlunoExcluindo] = useState<PerfilAluno | null>(null);
  const [avaliacaoExcluindo, setAvaliacaoExcluindo] = useState<{ numero: number; titulo: string } | null>(null);
  const [excluindoAvaliacao, setExcluindoAvaliacao] = useState(false);
  const [excluindoAluno, setExcluindoAluno] = useState(false);

  // Banco de Questões (Item 6)
  const [questaoEditandoId, setQuestaoEditandoId] = useState<number | null>(null);
  const [qOrdem, setQOrdem] = useState<number>(1);
  const [qAulaRef, setQAulaRef] = useState<string>("Aula 01");
  const [qEnunciado, setQEnunciado] = useState<string>("");
  const [qOpA, setQOpA] = useState<string>("");
  const [qOpB, setQOpB] = useState<string>("");
  const [qOpC, setQOpC] = useState<string>("");
  const [qOpD, setQOpD] = useState<string>("");
  const [qCorreta, setQCorreta] = useState<"A" | "B" | "C" | "D">("A");
  const [salvandoQuestao, setSalvandoQuestao] = useState(false);
  const [questaoExcluindo, setQuestaoExcluindo] = useState<QuestaoAdmin | null>(null);
  const [excluindoQuestao, setExcluindoQuestao] = useState(false);
  const [avisoAlerta, setAvisoAlerta] = useState("");
  const [alternandoLiberacaoId, setAlternandoLiberacaoId] = useState<string | null>(null);
  const carregamentoRef = useRef(0);
  const selecaoAlunoRef = useRef(0);

  const mostrarAlerta = (msg: string) => {
    setAvisoAlerta(msg);
    setTimeout(() => setAvisoAlerta(""), 6000);
  };

  const mostrarMensagem = (msg: string) => {
    setFeedbackSucesso(msg);
    setTimeout(() => setFeedbackSucesso(""), 5000);
  };

  const carregarTudo = async (idPreferencial?: string) => {
    const sequencia = ++carregamentoRef.current;
    setCarregando(true);
    const {
      data: { session },
    } = await supabase.auth.getSession();
    const user = session?.user;

    if (sequencia !== carregamentoRef.current) return;
    if (!user) {
      router.push("/");
      return;
    }

    const { data: meuPerfil } = await supabase
      .from("perfis")
      .select("role")
      .eq("id", user.id)
      .single();

    if (sequencia !== carregamentoRef.current) return;
    setMeuRole(meuPerfil?.role || "");
    if (meuPerfil?.role !== "admin" && meuPerfil?.role !== "professor") {
      router.push("/teste");
      return;
    }

    const [{ data: listaPerfis }, { data: listaQuestoes }, progressoResp] = await Promise.all([
      supabase.from("perfis").select("id, email, email_contato, usuario, nome, role, teste_liberado, ultimo_acesso, ativo, aulas_liberadas").in("role", ["aluno", "professor"]).eq("ativo", true).order("created_at", { ascending: false }),
      supabase.from("questoes").select("*").order("ordem", { ascending: true }),
      supabase.from("progresso_aulas").select("aluno_id, aula_id, origem, concluida, updated_at"),
    ]);
    // Sem migration do progresso, segue vazio sem quebrar o painel.
    setProgresso(progressoResp.error ? [] : ((progressoResp.data as LinhaProgresso[]) || []));

    if (sequencia !== carregamentoRef.current) return;
    const alunosData = (listaPerfis as PerfilAluno[]) || [];
    const questoesData = (listaQuestoes as QuestaoAdmin[]) || [];
    setAlunos(alunosData);
    setQuestoes(questoesData);
    setQOrdem(questoesData.length + 1);

    // 11.08 item 4: abre sem nenhum aluno selecionado. So mantem selecao
    // explicita (idPreferencial ou aluno ja selecionado nesta sessao).
    const alvo =
      idPreferencial && alunosData.some((a) => a.id === idPreferencial)
        ? idPreferencial
        : alunoSelecionado && alunosData.some((a) => a.id === alunoSelecionado)
        ? alunoSelecionado
        : "";

    if (alvo) {
      await selecionarAluno(alvo);
    } else {
      setAlunoSelecionado("");
      setTentativasAluno([]);
      setQuestoesMarcadas([]);
    }

    if (sequencia === carregamentoRef.current) setCarregando(false);
  };

  const selecionarAluno = async (id: string) => {
    const sequencia = ++selecaoAlunoRef.current;
    setAlunoSelecionado(id);
    setMarcadorInput(marcadorProfessor(progresso, id) || "");
    setTentativaInspecionada(null);
    setModoComparacao(false);
    setFiltroAvaliacao("todas");

    const [{ data: prova }, { data: tents }] = await Promise.all([
      supabase.from("provas_alunos").select("questoes_ids, avaliacao_atual, titulo_avaliacao").eq("aluno_id", id).maybeSingle(),
      supabase.from("tentativas").select("*").eq("aluno_id", id).order("avaliacao_numero", { ascending: false }).order("numero_tentativa", { ascending: true }),
    ]);
    if (sequencia !== selecaoAlunoRef.current) return;
    const ciclo = prova?.avaliacao_atual ?? 1;
    setAvaliacaoAtualAluno(ciclo);
    setTituloAvaliacaoInput(prova?.titulo_avaliacao || `Avaliação ${ciclo}`);
    setQuestoesMarcadas(prova?.questoes_ids || []);

    if (sequencia !== selecaoAlunoRef.current) return;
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
      setErroForm("O nome de usuário deve ter pelo menos 3 caracteres.");
      return;
    }

    setCriandoAluno(true);

    try {
      const { data: novoId, error } = await supabase.rpc("admin_criar_aluno", {
        p_nome: novoNome.trim(),
        p_usuario: userLimpo,
        p_senha: novaSenha,
        p_tipo: novoTipo,
      });

      if (error) throw error;

      // Aluno novo nasce só com a Aula 01 de Fundamentos e sem avaliação.
      // Nenhuma questão precisa ser marcada para conseguir salvar.
      const { error: erroAulas } = await supabase
        .from("perfis")
        .update({ aulas_liberadas: ["teclado-01"], teste_liberado: false })
        .eq("id", novoId as string);
      if (erroAulas) throw erroAulas;

      const nomeCriado = novoNome.trim();
      setNovoNome("");
      setNovoUsuario("");
      setNovaSenha("");
      mostrarMensagem(
        `Aluno "${nomeCriado}" (usuário: ${userLimpo}) cadastrado só com a Aula 01 liberada e sem avaliação.`
      );

      await carregarTudo(novoId as string);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Erro ao criar conta.";
      setErroForm(msg);
    } finally {
      setCriandoAluno(false);
    }
  };

  const abrirModalEditar = (aluno: PerfilAluno) => {
    setAlunoEditando(aluno);
    setEditNome(aluno.nome || "");
    setEditUsuario(aluno.usuario || aluno.email.split("@")[0] || "");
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
          ? { ...a, nome: editNome.trim(), usuario: userLimpo }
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
    setMostrarSenhaResetada(false);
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
      alert("Erro ao remover aluno: " + error.message);
      return;
    }

    const nomeRemovido = alunoExcluindo.nome;
    setAlunoExcluindo(null);
    mostrarMensagem(`Aluno "${nomeRemovido}" removido da lista ativa.`);
    await carregarTudo();
  };

  const confirmarExcluirAvaliacao = async () => {
    if (!avaliacaoExcluindo || !alunoSelecionado || excluindoAvaliacao) return;
    const { numero, titulo } = avaliacaoExcluindo;
    setExcluindoAvaliacao(true);
    try {
      const tentativasEsperadas = tentativasAluno.filter((t) => (t.avaliacao_numero ?? 1) === numero).length;
      const { data: tentativasExcluidas, error: erroTentativas } = await supabase
        .from("tentativas")
        .delete()
        .eq("aluno_id", alunoSelecionado)
        .eq("avaliacao_numero", numero)
        .select("id");
      if (erroTentativas) throw erroTentativas;
      if (tentativasEsperadas > 0 && (!tentativasExcluidas || tentativasExcluidas.length === 0)) {
        throw new Error("A avaliação não foi excluída do histórico. Tente novamente.");
      }
      if (numero === avaliacaoAtualAluno) {
        const { error: erroProva } = await supabase
          .from("provas_alunos")
          .update({ questoes_ids: [], titulo_avaliacao: `Avaliação ${numero}` })
          .eq("aluno_id", alunoSelecionado);
        if (erroProva) throw erroProva;
        const { error: erroPerfil } = await supabase
          .from("perfis")
          .update({ teste_liberado: false })
          .eq("id", alunoSelecionado);
        if (erroPerfil) throw erroPerfil;
      }
      setAvaliacaoExcluindo(null);
      setFiltroAvaliacao("todas");
      setTentativaInspecionada(null);
      await carregarTudo(alunoSelecionado);
      mostrarMensagem(`Avaliação "${titulo}" excluída. O aluno continua com acesso à plataforma e às aulas liberadas.`);
    } catch (err: unknown) {
      mostrarAlerta(err instanceof Error ? err.message : "Não foi possível excluir a avaliação.");
    } finally {
      setExcluindoAvaliacao(false);
    }
  };

  const alternarLiberacao = async (aluno: PerfilAluno) => {
    if (alternandoLiberacaoId || salvando) return;
    const alunoId = aluno.id;
    const novoStatus = !aluno.teste_liberado;
    setAlternandoLiberacaoId(alunoId);
    try {
      // Liberar não exige questão salva: acesso à plataforma é independente da avaliação.
      const { error } = await supabase
        .from("perfis")
        .update({ teste_liberado: novoStatus })
        .eq("id", alunoId)
        .eq("role", "aluno");
      if (error) throw error;
      // A lista exibida vem novamente do banco; nunca inferimos o estado dos demais alunos.
      await carregarTudo(alunoId);
      mostrarMensagem(
        novoStatus
          ? `${aluno.nome} liberado na plataforma. Avaliação só aparece quando houver questões salvas.`
          : `Avaliação bloqueada para ${aluno.nome}. O acesso à plataforma continua liberado.`
      );
    } catch (err: unknown) {
      mostrarAlerta(err instanceof Error ? err.message : "Não foi possível alterar a liberação.");
      await carregarTudo(alunoId);
    } finally {
      setAlternandoLiberacaoId(null);
    }
  };

  const toggleQuestao = (qId: number) => {
    setQuestoesMarcadas((prev) =>
      prev.includes(qId) ? prev.filter((id) => id !== qId) : [...prev, qId]
    );
  };

  const salvarOuLiberarAvaliacao = async (novoCiclo: boolean) => {
    const alunoId = alunoSelecionado;
    const questoesSelecionadas = [...questoesMarcadas];
    if (!alunoId || salvando) return;
    if (questoesSelecionadas.length === 0) {
      alert("Selecione pelo menos uma questão antes de salvar.");
      return;
    }

    const proximoNumero = novoCiclo ? avaliacaoAtualAluno + 1 : avaliacaoAtualAluno;
    const tituloFinal = novoCiclo
      ? tituloAvaliacaoInput.trim() === `Avaliação ${avaliacaoAtualAluno}` ||
        !tituloAvaliacaoInput.trim()
        ? `Avaliação ${proximoNumero}`
        : tituloAvaliacaoInput.trim()
      : tituloAvaliacaoInput.trim() || `Avaliação ${avaliacaoAtualAluno}`;

    setSalvando(true);
    const { error } = await supabase.rpc("admin_liberar_avaliacao", {
      p_aluno_id: alunoId,
      p_titulo: tituloFinal,
      p_questoes_ids: questoesSelecionadas,
      p_novo_ciclo: novoCiclo,
    });
    setSalvando(false);

    if (error) {
      alert("Erro ao salvar avaliação: " + error.message);
      return;
    }

    // Relê perfis/prova do banco após salvar. Isso impede que um estado visual
    // antigo ou uma resposta fora de ordem mostre outros alunos como liberados.
    await carregarTudo(alunoId);

    mostrarMensagem(
      novoCiclo
        ? `Nova avaliação "${tituloFinal}" liberada! Histórico anterior mantido e tentativas zeradas.`
        : `Questões de "${tituloFinal}" atualizadas e liberadas!`
    );
  };

  // Funções do Banco de Questões (Item 6)
  const limparFormularioQuestao = () => {
    setQuestaoEditandoId(null);
    setQOrdem(questoes.length + 1);
    setQAulaRef("Aula 01");
    setQEnunciado("");
    setQOpA("");
    setQOpB("");
    setQOpC("");
    setQOpD("");
    setQCorreta("A");
  };

  const iniciarEdicaoQuestao = (q: QuestaoAdmin) => {
    setQuestaoEditandoId(q.id);
    setQOrdem(q.ordem);
    setQAulaRef(q.aula_ref);
    setQEnunciado(q.enunciado);
    setQOpA(q.opcoes.A || "");
    setQOpB(q.opcoes.B || "");
    setQOpC(q.opcoes.C || "");
    setQOpD(q.opcoes.D || "");
    setQCorreta((q.correta as "A" | "B" | "C" | "D") || "A");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const salvarQuestaoBanco = async (e: React.FormEvent) => {
    e.preventDefault();
    setSalvandoQuestao(true);
    const payload = {
      ordem: Number(qOrdem) || questoes.length + 1,
      aula_ref: qAulaRef.trim() || "Geral",
      enunciado: qEnunciado.trim(),
      opcoes: {
        A: qOpA.trim(),
        B: qOpB.trim(),
        C: qOpC.trim(),
        D: qOpD.trim(),
      },
      correta: qCorreta,
      peso: 1,
    };

    const { error } = questaoEditandoId
      ? await supabase
          .from("questoes")
          .update(payload)
          .eq("id", questaoEditandoId)
      : await supabase.from("questoes").insert(payload);

    setSalvandoQuestao(false);

    if (error) {
      alert("Erro ao salvar questão: " + error.message);
      return;
    }

    mostrarMensagem(
      questaoEditandoId
        ? "Questão atualizada com sucesso!"
        : "Nova questão adicionada ao banco!"
    );
    limparFormularioQuestao();
    await carregarTudo();
  };

  const confirmarExcluirQuestaoBanco = async () => {
    if (!questaoExcluindo) return;
    setExcluindoQuestao(true);

    const { error } = await supabase
      .from("questoes")
      .delete()
      .eq("id", questaoExcluindo.id);

    setExcluindoQuestao(false);

    if (error) {
      mostrarAlerta("Erro ao excluir questão: " + error.message);
      setQuestaoExcluindo(null);
      return;
    }

    const ordemRemovida = questaoExcluindo.ordem;
    setQuestaoExcluindo(null);
    mostrarMensagem(`Questão #${ordemRemovida} removida do banco com sucesso.`);
    await carregarTudo();
  };

  const sair = async () => {
    await supabase.auth.signOut();
    router.push("/");
  };

  if (carregando) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center font-bold">
        Carregando Painel Administrativo...
      </div>
    );
  }

  const AULAS_PORTAL = [
    { id: "teclado-01", rotulo: "Fundamentos 01" },
    { id: "fundamentos-02", rotulo: "Fundamentos 02" },
    { id: "fundamentos-03", rotulo: "Fundamentos 03" },
    { id: "fundamentos-04", rotulo: "Fundamentos 04" },
    { id: "fundamentos-05", rotulo: "Fundamentos 05" },
    { id: "fundamentos-06", rotulo: "Fundamentos 06" },
    { id: "fundamentos-07", rotulo: "Fundamentos 07" },
    { id: "fundamentos-08", rotulo: "Fundamentos 08" },
    { id: "m02-a01", rotulo: "M2 Aula 01" },
    { id: "m02-a02", rotulo: "M2 Aula 02" },
    { id: "m02-a03", rotulo: "M2 Aula 03" },
    { id: "m02-a04", rotulo: "M2 Aula 04" },
    { id: "m02-a05", rotulo: "M2 Aula 05" },
    { id: "m02-a06", rotulo: "M2 Aula 06" },
    { id: "m02-a07", rotulo: "M2 Aula 07" },
    { id: "m02-a08", rotulo: "M2 Aula 08" },
    { id: "m02-a09", rotulo: "M2 Aula 09" },
    { id: "m02-a10", rotulo: "M2 Aula 10" },
    { id: "m03-a01", rotulo: "M3 Aula 01" },
    { id: "m03-a02", rotulo: "M3 Aula 02" },
    { id: "m03-a03", rotulo: "M3 Aula 03" },
    { id: "m03-a04", rotulo: "M3 Aula 04" },
    { id: "m03-a05", rotulo: "M3 Aula 05" },
    { id: "m03-a06", rotulo: "M3 Aula 06" },
    { id: "m03-a07", rotulo: "M3 Aula 07" },
    { id: "m03-a08", rotulo: "M3 Aula 08" },
    { id: "m03-a09", rotulo: "M3 Aula 09" },
    { id: "m03-a10", rotulo: "M3 Aula 10" },
    { id: "m04-a01", rotulo: "M4 Aula 01" },
    { id: "m04-a02", rotulo: "M4 Aula 02" },
    { id: "m04-a03", rotulo: "M4 Aula 03" },
    { id: "m04-a04", rotulo: "M4 Aula 04" },
    { id: "m04-a05", rotulo: "M4 Aula 05" },
    { id: "m04-a06", rotulo: "M4 Aula 06" },
    { id: "m04-a07", rotulo: "M4 Aula 07" },
    { id: "m04-a08", rotulo: "M4 Aula 08" },
    { id: "m04-a09", rotulo: "M4 Aula 09" },
    { id: "m04-a10", rotulo: "M4 Aula 10" },
    { id: "m05-a01", rotulo: "M5 Aula 01" },
    { id: "m05-a02", rotulo: "M5 Aula 02" },
    { id: "m05-a03", rotulo: "M5 Aula 03" },
    { id: "m05-a04", rotulo: "M5 Aula 04" },
    { id: "m05-a05", rotulo: "M5 Aula 05" },
    { id: "m05-a06", rotulo: "M5 Aula 06" },
    { id: "m05-a07", rotulo: "M5 Aula 07" },
    { id: "m05-a08", rotulo: "M5 Aula 08" },
    { id: "m05-a09", rotulo: "M5 Aula 09" },
    { id: "m05-a10", rotulo: "M5 Aula 10" },
    { id: "m06-a01", rotulo: "M6 Aula 01" },
    { id: "m06-a02", rotulo: "M6 Aula 02" },
    { id: "m06-a03", rotulo: "M6 Aula 03" },
    { id: "m06-a04", rotulo: "M6 Aula 04" },
    { id: "m06-a05", rotulo: "M6 Aula 05" },
    { id: "m06-a06", rotulo: "M6 Aula 06" },
    { id: "m06-a07", rotulo: "M6 Aula 07" },
    { id: "m06-a08", rotulo: "M6 Aula 08" },
    { id: "m06-a09", rotulo: "M6 Aula 09" },
    { id: "m06-a10", rotulo: "M6 Aula 10" },
    { id: "m08-a01", rotulo: "M7 Aula 01" },
    { id: "m08-a02", rotulo: "M7 Aula 02" },
    { id: "m08-a03", rotulo: "M7 Aula 03" },
    { id: "m08-a04", rotulo: "M7 Aula 04" },
    { id: "m08-a05", rotulo: "M7 Aula 05" },
    { id: "m08-a06", rotulo: "M7 Aula 06" },
    { id: "m08-a07", rotulo: "M7 Aula 07" },
    { id: "m08-a08", rotulo: "M7 Aula 08" },
    { id: "m08-a09", rotulo: "M7 Aula 09" },
    { id: "m08-a10", rotulo: "M7 Aula 10" },
    { id: "m09-a01", rotulo: "M8 Aula 01" },
    { id: "m09-a02", rotulo: "M8 Aula 02" },
    { id: "m09-a03", rotulo: "M8 Aula 03" },
    { id: "m09-a04", rotulo: "M8 Aula 04" },
    { id: "m09-a05", rotulo: "M8 Aula 05" },
    { id: "m09-a06", rotulo: "M8 Aula 06" },
    { id: "m09-a07", rotulo: "M8 Aula 07" },
    { id: "m09-a08", rotulo: "M8 Aula 08" },
    { id: "m10-a01", rotulo: "M9 Aula 01" },
    { id: "m10-a02", rotulo: "M9 Aula 02" },
    { id: "m10-a03", rotulo: "M9 Aula 03" },
    { id: "m10-a04", rotulo: "M9 Aula 04" },
    { id: "m10-a05", rotulo: "M9 Aula 05" },
    { id: "m10-a06", rotulo: "M9 Aula 06" },
    { id: "m10-a07", rotulo: "M9 Aula 07" },
    { id: "tetrades-02", rotulo: "Intermediário 02" },
    { id: "funcoes-harmonicas-03", rotulo: "Intermediário 03" },
    { id: "nashville-04", rotulo: "Intermediário 04" },
    { id: "voicings-05", rotulo: "Intermediário 05" },
    { id: "sofisticando-harmonia-06", rotulo: "Intermediário 06" },
  ];

  const alternarAulaLiberada = async (aulaId: string) => {
    const aluno = alunos.find((a) => a.id === alunoSelecionado);
    if (!aluno || salvandoAulas) return;
    const atuais = expandirLiberadas(aluno.aulas_liberadas?.length ? aluno.aulas_liberadas : ["teclado-01"]);
    const novas = atuais.includes(aulaId)
      ? atuais.filter((id) => id !== aulaId)
      : [...atuais, aulaId];
    setSalvandoAulas(true);
    const { error } = await supabase
      .from("perfis")
      .update({ aulas_liberadas: novas })
      .eq("id", aluno.id);
    setSalvandoAulas(false);
    if (error) {
      mostrarAlerta("Não foi possível salvar as aulas liberadas.");
      return;
    }
    setAlunos((prev) =>
      prev.map((a) => (a.id === aluno.id ? { ...a, aulas_liberadas: novas } : a))
    );
    mostrarMensagem(`Aulas liberadas de ${aluno.nome} atualizadas.`);
  };

  // Item 3: libera/bloqueia um conjunto (categoria ou modulo) de uma vez,
  // preservando ids fora do conjunto. Bloquear mantem a Aula 01.
  const alternarConjuntoAulas = async (ids: string[], rotulo: string) => {
    const aluno = alunos.find((a) => a.id === alunoSelecionado);
    if (!aluno || salvandoAulas) return;
    const atuais = expandirLiberadas(
      aluno.aulas_liberadas?.length ? aluno.aulas_liberadas : ["teclado-01"]
    );
    const completo = ids.every((id) => atuais.includes(id));
    let novas = completo
      ? atuais.filter((id) => !ids.includes(id))
      : Array.from(new Set([...atuais, ...ids]));
    if (!novas.includes("teclado-01")) novas = ["teclado-01", ...novas];
    setSalvandoAulas(true);
    const { error } = await supabase.from("perfis").update({ aulas_liberadas: novas }).eq("id", aluno.id);
    setSalvandoAulas(false);
    if (error) { mostrarAlerta("Não foi possível salvar as aulas liberadas."); return; }
    setAlunos((prev) => prev.map((a) => (a.id === aluno.id ? { ...a, aulas_liberadas: novas } : a)));
    mostrarMensagem(completo ? `${rotulo} bloqueado para ${aluno.nome}.` : `${rotulo} liberado para ${aluno.nome}.`);
  };

  // Item 2: marcador "expliquei ate aqui" (origem professor, um por aluno).
  const salvarMarcadorProfessor = async () => {
    const aluno = alunos.find((a) => a.id === alunoSelecionado);
    if (!aluno || salvandoMarcador) return;
    setSalvandoMarcador(true);
    const remocao = await supabase.from("progresso_aulas").delete()
      .eq("aluno_id", aluno.id).eq("origem", "professor");
    let erro = remocao.error;
    if (!erro && marcadorInput) {
      const insercao = await supabase.from("progresso_aulas").insert({
        aluno_id: aluno.id, aula_id: marcadorInput, origem: "professor",
        concluida: true, updated_at: new Date().toISOString(),
      });
      erro = insercao.error;
    }
    setSalvandoMarcador(false);
    if (erro) { mostrarAlerta("Não foi possível salvar o marcador. A atualização de progresso pode ainda não estar aplicada no servidor."); return; }
    setProgresso((prev) => [
      ...prev.filter((l) => !(l.aluno_id === aluno.id && l.origem === "professor")),
      ...(marcadorInput ? [{ aluno_id: aluno.id, aula_id: marcadorInput, origem: "professor" as const, concluida: true }] : []),
    ]);
    mostrarMensagem(marcadorInput ? `Marcado: explicou até ${rotuloAula(marcadorInput)} para ${aluno.nome}.` : `Marcador removido para ${aluno.nome}.`);
  };

  const rotuloAula = (aulaId: string) => {
    const aula = LISTA_AULAS.find((a) => a.id === aulaId);
    if (!aula) return aulaId;
    const modulo = moduloDaAula(aulaId);
    return modulo ? `Módulo ${modulo} • ${aula.titulo}` : aula.titulo;
  };

  const resumoProgressoAluno = (alunoId: string) => {
    const concluidas = concluidasDoAluno(progresso, alunoId);
    const ultima = ultimaAulaConcluida(LISTA_AULAS.map((a) => a.id), concluidas);
    const marcador = marcadorProfessor(progresso, alunoId);
    return { total: concluidas.size, ultima, marcador };
  };

  const alunoAtual = alunos.find((a) => a.id === alunoSelecionado);
  const avaliacoesDistintas = Array.from(
    new Map(
      tentativasAluno.map((t) => [
        t.avaliacao_numero ?? 1,
        t.titulo_avaliacao || `Avaliação ${t.avaliacao_numero ?? 1}`,
      ])
    ).entries()
  );

  const tentativasFiltradas =
    filtroAvaliacao === "todas"
      ? tentativasAluno
      : tentativasAluno.filter((t) => (t.avaliacao_numero ?? 1) === filtroAvaliacao);

  const tentativaA = tentativasAluno.find((t) => t.id === compIdA);
  const tentativaB = tentativasAluno.find((t) => t.id === compIdB);

  const calcularAcertos = (t?: TentativaAdmin) => {
    if (!t) return { acertos: 0, total: 0 };
    if (tentativaUsaPontosPorQuestao(t)) {
      return {
        acertos: Number(t.acertos ?? t.nota_final ?? 0),
        total: Number(t.total_questoes ?? 0),
      };
    }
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
  const percentualTentativa = (t?: TentativaAdmin) => {
    if (!t) return 0;
    if (tentativaUsaPontosPorQuestao(t)) return Number(t.percentual ?? 0);
    return (Number(t.nota_final ?? 0) / 20) * 100;
  };
  const diffPercentual =
    tentativaA && tentativaB
      ? percentualTentativa(tentativaB) - percentualTentativa(tentativaA)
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
    <div className="min-h-screen bg-[#fffdf8] text-slate-900 pb-32 md:pb-12 relative">
      <MenuPortal ativa="admin" admin nome="Ricardo Fontes" onSair={sair} />

      <div className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 relative z-10">
        <h1 className="text-3xl font-black tracking-tight text-indigo-950">Painel Admin</h1>
        <p className="mt-1 text-sm font-semibold text-slate-600">Cadastro de alunos, avaliações, banco de questões e repertório.</p>
      </div>

      {/* Navegação por Abas */}
      <div className="mx-auto max-w-6xl px-4 pt-5 sm:px-6 relative z-10">
        <div className="flex flex-wrap bg-white p-1.5 rounded-2xl border border-amber-200 shadow-sm gap-1">
          <button
            type="button"
            onClick={() => setAbaAtiva("alunos")}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-black transition-colors cursor-pointer ${
              abaAtiva === "alunos"
                ? "bg-slate-900 text-white"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            <Users className="w-4 h-4" />
            Alunos & Provas ({alunos.length})
          </button>
          <button
            type="button"
            onClick={() => setAbaAtiva("questoes")}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-black transition-colors cursor-pointer ${
              abaAtiva === "questoes"
                ? "bg-indigo-600 text-white"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            <FileSpreadsheet className="w-4 h-4" />
            Banco de Questões ({questoes.length})
          </button>
          <button
            type="button"
            onClick={() => setAbaAtiva("cifras")}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-black transition-colors cursor-pointer ${
              abaAtiva === "cifras"
                ? "bg-indigo-700 text-white"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            <Music2 className="w-4 h-4" />
            Repertório
          </button>
        </div>
      </div>

      {avisoAlerta && (
        <div className="mx-auto max-w-6xl px-4 sm:px-6 pt-4 relative z-10">
          <div className="bg-amber-500 text-slate-950 text-xs sm:text-sm font-black px-4 py-3 rounded-2xl shadow flex items-center justify-between gap-2">
            <span>{avisoAlerta}</span>
            <button type="button" onClick={() => setAvisoAlerta("")} className="underline text-xs cursor-pointer">Fechar</button>
          </div>
        </div>
      )}

      {feedbackSucesso && (
        <div className="mx-auto max-w-6xl px-4 sm:px-6 pt-4 relative z-10">
          <div className="bg-emerald-600 text-white text-xs sm:text-sm font-bold px-4 py-3 rounded-2xl shadow flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{feedbackSucesso}</span>
          </div>
        </div>
      )}

      {abaAtiva === "cifras" ? (
        <main className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 pt-5">
          <CifrasAdmin alunos={alunos} podeExcluir={podeExcluir} />
        </main>
      ) : abaAtiva === "questoes" ? (
        /* =================================================================
           ABA 2: BANCO DE QUESTÕES (CRIAR, EDITAR E EXCLUIR NA TELA)
           ================================================================= */
        <main className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 pt-5 grid grid-cols-1 lg:grid-cols-5 gap-6">
          <form
            onSubmit={salvarQuestaoBanco}
            className="lg:col-span-2 bg-white/95 rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3.5 h-fit"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-black text-slate-900 text-sm">
                <PlusCircle className="w-4 h-4 text-indigo-600" />
                {questaoEditandoId
                  ? `Editando Questão #${qOrdem}`
                  : "Nova Questão"}
              </div>
              {questaoEditandoId && (
                <button
                  type="button"
                  onClick={limparFormularioQuestao}
                  className="text-xs font-bold text-slate-500 underline cursor-pointer"
                >
                  Cancelar edição
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[11px] font-bold text-slate-500 block mb-1">
                  Nº Ordem
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  value={qOrdem}
                  onChange={(e) => setQOrdem(Number(e.target.value))}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-slate-500 block mb-1">
                  Aula Ref.
                </label>
                <input
                  type="text"
                  required
                  value={qAulaRef}
                  onChange={(e) => setQAulaRef(e.target.value)}
                  placeholder="Aula 01"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs"
                />
              </div>
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-500 block mb-1">
                Enunciado da Questão
              </label>
              <textarea
                required
                rows={3}
                value={qEnunciado}
                onChange={(e) => setQEnunciado(e.target.value)}
                placeholder="Ex: Quais notas formam a tríade de Dó Maior?"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs outline-none focus:border-indigo-500"
              />
            </div>

            <div className="space-y-2">
              <label className="text-[11px] font-bold text-slate-500 block">
                Alternativas (marque a bolinha da correta)
              </label>
              {(
                [
                  ["A", qOpA, setQOpA],
                  ["B", qOpB, setQOpB],
                  ["C", qOpC, setQOpC],
                  ["D", qOpD, setQOpD],
                ] as const
              ).map(([letra, valor, setter]) => (
                <div key={letra} className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setQCorreta(letra)}
                    className={`w-7 h-7 rounded-full text-xs font-black shrink-0 cursor-pointer border ${
                      qCorreta === letra
                        ? "bg-emerald-600 text-white border-emerald-600"
                        : "bg-slate-100 text-slate-600 border-slate-300"
                    }`}
                    title={`Marcar ${letra} como gabarito`}
                  >
                    {letra}
                  </button>
                  <input
                    type="text"
                    required
                    value={valor}
                    onChange={(e) => setter(e.target.value)}
                    placeholder={`Texto da alternativa ${letra}`}
                    className={`w-full rounded-xl px-3 py-2 text-xs border outline-none ${
                      qCorreta === letra
                        ? "bg-emerald-50/60 border-emerald-400 font-semibold"
                        : "bg-slate-50 border-slate-200"
                    }`}
                  />
                </div>
              ))}
            </div>

            <button
              type="submit"
              disabled={salvandoQuestao}
              className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-black py-2.5 rounded-xl text-xs cursor-pointer"
            >
              {salvandoQuestao
                ? "Salvando..."
                : questaoEditandoId
                ? "Salvar Alterações da Questão"
                : "Adicionar Questão ao Banco"}
            </button>
          </form>

          <div className="lg:col-span-3 bg-white/95 rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
            <h2 className="font-black text-base text-slate-900">
              Questões Cadastradas ({questoes.length})
            </h2>

            {questoes.length === 0 ? (
              <p className="text-xs text-slate-500">
                Nenhuma questão cadastrada ainda. Use o formulário ao lado para criar a primeira.
              </p>
            ) : (
              <div className="space-y-2.5 max-h-[680px] overflow-y-auto pr-1">
                {questoes.map((q) => (
                  <div
                    key={q.id}
                    className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-xs font-black text-indigo-700">
                          #{q.ordem} • {q.aula_ref}
                        </span>
                        <span className="ml-2 text-[11px] font-bold bg-white px-2 py-0.5 rounded border border-slate-200">
                          1 ponto • Gabarito:{" "}
                          <strong className="text-emerald-700">{q.correta}</strong>
                        </span>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => iniciarEdicaoQuestao(q)}
                          className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 hover:text-indigo-600 hover:border-indigo-300 cursor-pointer"
                          title="Editar questão"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setQuestaoExcluindo(q)}
                          className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 hover:text-red-600 hover:border-red-300 cursor-pointer"
                          title="Excluir questão" hidden={!podeExcluir}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <p className="font-bold text-xs sm:text-sm text-slate-900">
                      {q.enunciado}
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px]">
                      {(["A", "B", "C", "D"] as const).map((letra) => (
                        <div
                          key={letra}
                          className={`px-2.5 py-1 rounded-lg border ${
                            q.correta === letra
                              ? "bg-emerald-50 border-emerald-300 text-emerald-900 font-bold"
                              : "bg-white border-slate-200 text-slate-600"
                          }`}
                        >
                          <strong>{letra})</strong> {q.opcoes[letra]}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </main>
      ) : (
        /* =================================================================
           ABA 1: ALUNOS, HISTÓRICO MULTI-AVALIAÇÃO E MONTAGEM DE PROVA
           ================================================================= */
        <main className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 pt-5 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="space-y-4">
            <form
              onSubmit={handleCriarAluno}
              className="bg-white/95 rounded-2xl border border-slate-200 p-4 shadow-sm space-y-3"
            >
              <div className="flex items-center gap-2 font-black text-slate-800 text-sm">
                <UserPlus className="w-4 h-4 text-emerald-600" /> Cadastrar Novo Usuário
              </div>

              {erroForm && (
                <div className="bg-red-50 border border-red-200 text-red-700 text-xs p-2.5 rounded-xl">
                  {erroForm}
                </div>
              )}

              {podeExcluir && (
                <select value={novoTipo} onChange={(e) => setNovoTipo(e.target.value as "aluno" | "professor")} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold outline-none focus:border-sky-500" aria-label="Tipo de usuário">
                  <option value="aluno">Aluno</option>
                  <option value="professor">Professor limitado (não pode excluir)</option>
                </select>
              )}
              <input
                type="text"
                required
                value={novoNome}
                onChange={(e) => setNovoNome(e.target.value)}
                placeholder="Nome do Aluno (ex: Maria Silva)"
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
              <div className="relative">
                <input
                  type={mostrarNovaSenha ? "text" : "password"}
                  required
                  minLength={6}
                  value={novaSenha}
                  onChange={(e) => setNovaSenha(e.target.value)}
                  placeholder="Senha Inicial (mín. 6 caracteres)"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-3 pr-9 py-2 text-xs outline-none focus:border-sky-500"
                />
                <button
                  type="button"
                  onClick={() => setMostrarNovaSenha((prev) => !prev)}
                  className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-700 cursor-pointer"
                  title={mostrarNovaSenha ? "Ocultar senha" : "Mostrar senha"}
                >
                  {mostrarNovaSenha ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
              <p className="text-[11px] font-semibold text-slate-500">Aluno novo nasce só com a <strong>Aula 01</strong> liberada e <strong>sem avaliação</strong>. Não precisa marcar nenhuma questão para salvar.</p>
              <button
                type="submit"
                disabled={criandoAluno}
                className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold py-2.5 rounded-xl text-xs cursor-pointer"
              >
                {criandoAluno ? "Criando..." : novoTipo === "professor" ? "Criar Conta do Professor" : "Criar Conta do Aluno"}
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
                            <div className="font-bold text-sm text-slate-900 flex items-center gap-2 flex-wrap">
                              {aluno.nome || "Sem nome"}
                              {alunoSelecionado === aluno.id && (
                                <span className="text-[10px] font-black uppercase tracking-wide bg-sky-600 text-white px-2 py-0.5 rounded-full">Selecionado</span>
                              )}
                            </div>
                            <div className="text-xs font-semibold text-indigo-700">
                              Usuário: @{userExibido}
                            </div>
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
                                setMostrarSenhaResetada(false);
                              }}
                              className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 hover:text-amber-600 hover:border-amber-300 cursor-pointer"
                              title="Resetar senha"
                            >
                              <KeyRound className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              hidden={!podeExcluir} onClick={() => setAlunoExcluindo(aluno)}
                              className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 hover:text-red-600 hover:border-red-300 cursor-pointer"
                              title="Remover aluno"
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

                        {(() => {
                          const resumo = resumoProgressoAluno(aluno.id);
                          return (
                            <div className="mt-1.5 text-[11px] font-semibold text-slate-600">
                              Progresso: {resumo.total} aula(s) concluída(s)
                              {resumo.ultima ? ` • última: ${rotuloAula(resumo.ultima)}` : ""}
                              {resumo.marcador ? ` • expliquei até: ${rotuloAula(resumo.marcador)}` : ""}
                            </div>
                          );
                        })()}
                        <div className="mt-2 flex items-center justify-between pt-1.5 border-t border-slate-200/70">
                          <span
                            className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                              aluno.teste_liberado
                                ? "bg-emerald-100 text-emerald-700"
                                : "bg-slate-200 text-slate-600"
                            }`}
                          >
                            {aluno.teste_liberado ? "Plataforma liberada" : "Plataforma liberada • sem avaliação"}
                          </span>
                          <button
                            type="button"
                            disabled={salvando || alternandoLiberacaoId !== null}
                            onClick={(e) => {
                              e.stopPropagation();
                              alternarLiberacao(aluno);
                            }}
                            className="text-xs underline font-bold text-sky-700 cursor-pointer disabled:opacity-50"
                          >
                            {aluno.teste_liberado ? "Bloquear avaliação" : "Liberar"}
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
                  <h2 className="font-black text-base text-slate-900 flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-indigo-600" />
                    Aluno selecionado: {alunoAtual.nome}
                  </h2>
                  <p className="text-xs text-slate-500 mt-1 mb-3">
                    Marque as aulas que este aluno pode abrir. As demais ficam
                    opacas e bloqueadas na estante dele.
                  </p>
                  {(() => {
                    const liberadasExpandidas = expandirLiberadas(
                      alunoAtual.aulas_liberadas?.length ? alunoAtual.aulas_liberadas : ["teclado-01"]
                    );
                    const botaoConjunto = (ids: string[], rotulo: string, destaque = false) => {
                      const completo = ids.every((id) => liberadasExpandidas.includes(id));
                      const parcial = !completo && ids.some((id) => liberadasExpandidas.includes(id));
                      return (
                        <button key={rotulo} type="button" disabled={salvandoAulas}
                          onClick={() => alternarConjuntoAulas(ids, rotulo)}
                          aria-pressed={completo}
                          className={`inline-flex min-h-11 items-center justify-center gap-1.5 text-xs font-black px-3.5 py-2.5 rounded-xl border-2 cursor-pointer disabled:opacity-50 ${completo ? "bg-emerald-500 border-emerald-500 text-white" : parcial ? "bg-amber-100 border-amber-400 text-amber-900" : destaque ? "bg-indigo-700 border-indigo-700 text-white" : "bg-slate-100 border-slate-200 text-slate-600"}`}>
                          {completo ? <Check className="w-3.5 h-3.5" /> : parcial ? "◐" : <X className="w-3.5 h-3.5" />}
                          {rotulo} ({ids.filter((id) => liberadasExpandidas.includes(id)).length}/{ids.length})
                        </button>
                      );
                    };
                    const resumo = resumoProgressoAluno(alunoAtual.id);
                    const concluidas = concluidasDoAluno(progresso, alunoAtual.id);
                    return (
                      <div className="mb-4 space-y-3">
                        <div>
                          <p className="text-[11px] font-black uppercase tracking-wider text-slate-500 mb-1.5">Categoria</p>
                          <div className="flex flex-wrap gap-2">
                            {botaoConjunto(IDS_INICIANTE, "INICIANTE", true)}
                            {botaoConjunto(IDS_INTERMEDIARIO, "INTERMEDIÁRIO", true)}
                          </div>
                        </div>
                        <div>
                          <p className="text-[11px] font-black uppercase tracking-wider text-slate-500 mb-1.5">Módulos do Iniciante</p>
                          <div className="flex flex-wrap gap-2">
                            {MODULOS_FUNDAMENTOS.map((m) => botaoConjunto(idsDoModulo(m.numero), `Módulo ${m.numero}`))}
                          </div>
                        </div>
                        <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3">
                          <p className="text-sm font-black text-slate-900">
                            Progresso de {alunoAtual.nome}
                          </p>
                          <p className="text-xs font-black text-slate-800 mt-1">
                            Onde {alunoAtual.nome} parou: {resumo.total} aula(s) concluída(s)
                            {resumo.ultima ? ` • última: ${rotuloAula(resumo.ultima)}` : " • nenhuma ainda"}
                          </p>
                          <div className="mt-1.5 flex flex-wrap gap-1.5">
                            {MODULOS_FUNDAMENTOS.map((m) => (
                              <span key={m.numero} className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-600">
                                M{m.numero}: {statusDoModulo(idsDoModulo(m.numero), concluidas)}
                              </span>
                            ))}
                          </div>
                          <label className="mt-3 block text-[11px] font-black uppercase tracking-wider text-slate-500">
                            Expliquei até
                            <span className="mt-1.5 flex flex-wrap gap-2">
                              <select value={marcadorInput} onChange={(e) => setMarcadorInput(e.target.value)}
                                className="min-h-11 flex-1 min-w-52 rounded-xl border border-slate-300 bg-white px-3 text-xs font-bold normal-case tracking-normal">
                                <option value="">Sem marcador</option>
                                {LISTA_AULAS.map((a) => (
                                  <option key={a.id} value={a.id}>{rotuloAula(a.id)}</option>
                                ))}
                              </select>
                              <button type="button" disabled={salvandoMarcador} onClick={salvarMarcadorProfessor}
                                className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-indigo-700 px-4 text-xs font-black text-white cursor-pointer disabled:opacity-50">
                                <Save className="w-3.5 h-3.5" /> {salvandoMarcador ? "Salvando..." : "Salvar marcador"}
                              </button>
                            </span>
                          </label>
                        </div>
                        <p className="text-[11px] font-black uppercase tracking-wider text-slate-500">Aulas individuais</p>
                      </div>
                    );
                  })()}
                  <div className="flex flex-wrap gap-2">
                    {AULAS_PORTAL.map((aula) => {
                      const liberadasAluno = expandirLiberadas(
                        alunoAtual.aulas_liberadas?.length
                          ? alunoAtual.aulas_liberadas
                          : ["teclado-01"]
                      );
                      const liberada = liberadasAluno.includes(aula.id);
                      return (
                        <button
                          key={aula.id}
                          type="button"
                          disabled={salvandoAulas}
                          onClick={() => alternarAulaLiberada(aula.id)}
                          className={`inline-flex items-center gap-1.5 text-xs font-black px-3.5 py-2.5 rounded-xl border-2 cursor-pointer disabled:opacity-50 ${
                            liberada
                              ? "bg-emerald-500 border-emerald-500 text-white"
                              : "bg-slate-100 border-slate-200 text-slate-500"
                          }`}
                        >
                          {liberada ? <Check className="w-3.5 h-3.5" /> : <X className="w-3.5 h-3.5" />}
                          {aula.rotulo}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="bg-white/95 rounded-2xl border border-slate-200 p-5 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <div>
                      <h2 className="font-black text-base text-slate-900">
                        Histórico de Avaliações: {alunoAtual.nome}
                      </h2>
                      <span className="text-xs text-slate-500">
                        Último acesso:{" "}
                        <strong>
                          {formatarDataHoraBR(alunoAtual.ultimo_acesso)}
                        </strong>
                      </span>
                    </div>

                    <button
                      type="button"
                      hidden={!podeExcluir}
                      onClick={() => setAvaliacaoExcluindo({ numero: filtroAvaliacao === "todas" ? avaliacaoAtualAluno : filtroAvaliacao, titulo: filtroAvaliacao === "todas" ? (tituloAvaliacaoInput || `Avaliação ${avaliacaoAtualAluno}`) : (avaliacoesDistintas.find(([n]) => n === filtroAvaliacao)?.[1] || `Avaliação ${filtroAvaliacao}`) })}
                      className="inline-flex items-center gap-1.5 text-xs font-bold px-3.5 py-2 rounded-xl border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 cursor-pointer"
                    >
                      Excluir avaliação
                    </button>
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

                  {avaliacoesDistintas.length > 1 && !modoComparacao && (
                    <div className="flex flex-wrap items-center gap-1.5 mb-3">
                      <button
                        type="button"
                        onClick={() => setFiltroAvaliacao("todas")}
                        className={`text-[11px] font-bold px-2.5 py-1 rounded-full cursor-pointer ${
                          filtroAvaliacao === "todas"
                            ? "bg-slate-900 text-white"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        Todas ({tentativasAluno.length})
                      </button>
                      {avaliacoesDistintas.map(([num, titulo]) => (
                        <button
                          key={num}
                          type="button"
                          onClick={() => setFiltroAvaliacao(num)}
                          className={`text-[11px] font-bold px-2.5 py-1 rounded-full cursor-pointer ${
                            filtroAvaliacao === num
                              ? "bg-indigo-600 text-white"
                              : "bg-indigo-50 text-indigo-700"
                          }`}
                        >
                          {titulo}
                        </button>
                      ))}
                    </div>
                  )}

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
                                {t.titulo_avaliacao || `Av. ${t.avaliacao_numero}`} — Tent. #
                                {t.numero_tentativa} ({formatarResultadoTentativa(t)})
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
                              - Nota:{" "}
                              <strong>{formatarResultadoTentativa(tentativaA)}</strong>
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
                                {t.titulo_avaliacao || `Av. ${t.avaliacao_numero}`} — Tent. #
                                {t.numero_tentativa} ({formatarResultadoTentativa(t)})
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
                              - Nota:{" "}
                              <strong>{formatarResultadoTentativa(tentativaB)}</strong>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-bold text-indigo-950">
                          Evolução:
                        </span>
                        <div className="flex items-center gap-3">
                          <span
                            className={`font-black px-2.5 py-0.5 rounded-full ${
                              diffPercentual > 0
                                ? "bg-emerald-100 text-emerald-800"
                                : diffPercentual < 0
                                ? "bg-red-100 text-red-800"
                                : "bg-slate-200 text-slate-700"
                            }`}
                          >
                            Percentual:{" "}
                            {diffPercentual > 0
                              ? `+${formatarPercentual(diffPercentual)}`
                              : diffPercentual < 0
                              ? `-${formatarPercentual(Math.abs(diffPercentual))}`
                              : "0%"}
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
                            seloTexto = `Só na 2ª ref.`;
                            seloClasse = "bg-slate-200 text-slate-700";
                          } else if (respB === undefined) {
                            seloTexto = `Só na 1ª ref.`;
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
                                  <span className="text-slate-500">1ª Ref.: </span>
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
                                  <span className="text-slate-500">2ª Ref.: </span>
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
                      {tentativasFiltradas.map((t) => (
                        <div
                          key={t.id}
                          className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 p-3 rounded-xl border border-slate-200"
                        >
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-[11px] font-black bg-indigo-100 text-indigo-800 px-2 py-0.5 rounded-md">
                                {t.titulo_avaliacao || `Avaliação ${t.avaliacao_numero ?? 1}`}
                              </span>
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
                                {formatarResultadoTentativa(t)}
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
                        Correção —{" "}
                        {tentativaInspecionada.titulo_avaliacao ||
                          `Avaliação ${tentativaInspecionada.avaliacao_numero ?? 1}`}{" "}
                        (Tentativa #{tentativaInspecionada.numero_tentativa})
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
                                Gabarito: <strong>{q.correta}</strong>
                              </div>
                            </div>
                          );
                        })}
                    </div>
                  )}
                </div>

                {/* Montagem e Liberação de Avaliação */}
                <div className="bg-white/95 rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-[11px] font-black uppercase text-indigo-600">
                        Ciclo Ativo: Avaliação #{avaliacaoAtualAluno}
                      </span>
                      <h2 className="font-black text-base text-slate-900">
                        Montar e Liberar Avaliação
                      </h2>
                      <p className="text-xs font-semibold text-emerald-700">Avaliação é opcional: aluno novo pode ficar só com aulas liberadas, sem nenhuma questão.</p>
                      <p className="text-xs text-slate-500">
                        Marcadas: <strong>{questoesMarcadas.length}</strong>{" "}
                        questões • Vale <strong>{questoesMarcadas.length} pontos</strong>{" "}
                        • Aprovação com{" "}
                        <strong>
                          {pontosParaAprovar(questoesMarcadas.length)} acertos (70%)
                        </strong>
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setQuestoesMarcadas(
                          questoesMarcadas.length === questoes.length
                            ? []
                            : questoes.map((q) => q.id)
                        )
                      }
                      className="text-xs bg-slate-100 hover:bg-slate-200 px-3 py-2 rounded-xl font-bold cursor-pointer"
                    >
                      {questoesMarcadas.length === questoes.length
                        ? "Desmarcar Todas"
                        : `Marcar Todas (${questoes.length})`}
                    </button>
                  </div>

                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-3">
                    <div>
                      <label className="text-[11px] font-black uppercase text-slate-500 block mb-1">
                        Título da Avaliação (exibido ao aluno)
                      </label>
                      <input
                        type="text"
                        value={tituloAvaliacaoInput}
                        onChange={(e) => setTituloAvaliacaoInput(e.target.value)}
                        placeholder="Ex: Avaliação 1 – Fundamentos"
                        className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold"
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={salvando}
                        onClick={() => salvarOuLiberarAvaliacao(false)}
                        className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-xs cursor-pointer"
                      >
                        <Save className="w-4 h-4" />
                        {salvando ? "Salvando..." : "Salvar na Avaliação Atual"}
                      </button>

                      <button
                        type="button"
                        disabled={salvando}
                        onClick={() => salvarOuLiberarAvaliacao(true)}
                        className="inline-flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-xs cursor-pointer"
                        title="Avança para a próxima avaliação, zera as 4 tentativas apenas para a nova prova e mantém todo o histórico anterior salvo"
                      >
                        <Sparkles className="w-4 h-4" />
                        Liberar Nova Avaliação (#{avaliacaoAtualAluno + 1})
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
                                1 ponto • Gabarito: {q.correta}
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
                Selecione um aluno à esquerda para gerenciar aulas, progresso, avaliações e histórico. Nenhum aluno vem selecionado ao abrir o painel.
              </div>
            )}
          </div>
        </main>
      )}

      {avaliacaoExcluindo && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <h3 className="font-black text-lg text-slate-900">Excluir avaliação inteira?</h3>
            <p className="text-sm text-slate-600">Você está excluindo <strong>{avaliacaoExcluindo.titulo}</strong> deste aluno, com todas as tentativas e notas dela. O aluno continua com acesso à plataforma e às aulas liberadas. Essa ação não pode ser desfeita.</p>
            <div className="flex gap-2">
              <button type="button" onClick={() => setAvaliacaoExcluindo(null)} className="flex-1 px-4 py-2.5 rounded-xl border border-slate-300 font-bold text-sm cursor-pointer">Manter avaliação</button>
              <button type="button" disabled={excluindoAvaliacao} onClick={confirmarExcluirAvaliacao} className="flex-1 px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white font-bold text-sm cursor-pointer">{excluindoAvaliacao ? "Excluindo..." : "Excluir avaliação"}</button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Editar Aluno */}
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

      {/* Modal Resetar Senha */}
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
            <div className="relative">
              <input
                type={mostrarSenhaResetada ? "text" : "password"}
                required
                minLength={6}
                value={senhaResetada}
                onChange={(e) => setSenhaResetada(e.target.value)}
                placeholder="Nova senha (ex: aluno123)"
                className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-3 pr-10 py-2.5 text-sm"
              />
              <button
                type="button"
                onClick={() => setMostrarSenhaResetada((prev) => !prev)}
                className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                title={mostrarSenhaResetada ? "Ocultar senha" : "Mostrar senha"}
              >
                {mostrarSenhaResetada ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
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

      {/* Modal Excluir Questão do Banco */}
      {questaoExcluindo && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <h3 className="font-black text-lg text-slate-900">
              Excluir Questão #{questaoExcluindo.ordem}?
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Tem certeza que deseja excluir definitivamente:{" "}
              <strong>&quot;{questaoExcluindo.enunciado}&quot;</strong>?
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={excluindoQuestao}
                onClick={() => setQuestaoExcluindo(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={excluindoQuestao}
                onClick={confirmarExcluirQuestaoBanco}
                className="px-4 py-2 rounded-xl text-xs font-black bg-red-600 hover:bg-red-700 text-white cursor-pointer"
              >
                {excluindoQuestao ? "Excluindo..." : "Confirmar Exclusão"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Arquivar / Excluir Aluno */}
      {alunoExcluindo && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <h3 className="font-black text-lg text-slate-900">
              Remover aluno &quot;{alunoExcluindo.nome}&quot;?
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              O aluno sairá da lista ativa e perderá o acesso ao portal (o histórico de avaliações fica preservado no banco caso você precise consultar no futuro).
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
