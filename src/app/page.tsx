"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import {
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
  Lock,
  User,
  LogOut,
  ShieldCheck,
  AlertCircle,
  ListMusic,
  Plus,
  Play,
  Users,
  FileSpreadsheet,
  Upload,
} from "lucide-react";
import { LISTA_AULAS, MODULOS_FUNDAMENTOS, MaterialAula, moduloDaAula } from "@/data/aulas";
import { MarcaDagua } from "@/components/MarcaDagua";
import { LogoPortal } from "@/components/LogoPortal";
import { CifrasAluno } from "@/components/CifrasAluno";
import { MenuPortal, SecaoPortal } from "@/components/MenuPortal";
import { statusDoModulo } from "@/lib/progresso";

interface PerfilUsuario {
  id: string;
  nome: string;
  usuario: string | null;
  email: string;
  role: "admin" | "professor" | "aluno";
  teste_liberado: boolean;
  ativo: boolean;
  aulas_liberadas: string[] | null;
}

export default function BibliotecaDigital() {
  const [verificandoAuth, setVerificandoAuth] = useState(true);
  const [perfil, setPerfil] = useState<PerfilUsuario | null>(null);
  const [testePendente, setTestePendente] = useState(false);
  const [jaAprovado, setJaAprovado] = useState(false);
  const [tituloAvaliacaoAtual, setTituloAvaliacaoAtual] = useState("Avaliação 1");

  const [usuarioLogin, setUsuarioLogin] = useState("");
  const [senhaLogin, setSenhaLogin] = useState("");
  const [entrando, setEntrando] = useState(false);
  const [erroLogin, setErroLogin] = useState("");
  const [mensagemLogin, setMensagemLogin] = useState("");
  const [enviandoRecuperacao, setEnviandoRecuperacao] = useState(false);

  const [secao, setSecao] = useState<Exclude<SecaoPortal, "admin">>("inicio");
  const [materialAtivo, setMaterialAtivo] = useState<MaterialAula | null>(null);
  const [busca, setBusca] = useState("");
  const [fundamentosAberto, setFundamentosAberto] = useState(false);
  const [moduloAberto, setModuloAberto] = useState<number | null>(null);
  const [respostasAbertas, setRespostasAbertas] = useState<Record<number, boolean>>({});
  // Progresso (11.08 item 1): aulas concluidas pelo proprio usuario.
  const [aulasConcluidas, setAulasConcluidas] = useState<Set<string>>(new Set());
  const [progressoDisponivel, setProgressoDisponivel] = useState(true);
  const [salvandoProgresso, setSalvandoProgresso] = useState<string | null>(null);
  const [modoLousa, setModoLousa] = useState(false);
  const [corCaneta, setCorCaneta] = useState("#2563EB");
  const [borracha, setBorracha] = useState(false);
  const folhaRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const desenhando = useRef(false);

  useEffect(() => {
    let meta = document.querySelector('meta[name="viewport"]');
    if (!meta) {
      meta = document.createElement("meta");
      meta.setAttribute("name", "viewport");
      document.head.appendChild(meta);
    }
    meta.setAttribute("content", "width=device-width, initial-scale=1, maximum-scale=5");
  }, []);

  const carregarSessao = async (registrarAcesso = false) => {
    setVerificandoAuth(true);
    const {
      data: { session },
    } = await supabase.auth.getSession();
    const user = session?.user;

    if (!user) {
      setPerfil(null);
      setVerificandoAuth(false);
      return;
    }

    const { data: dadosPerfil } = await supabase
      .from("perfis")
      .select("id, nome, usuario, email, role, teste_liberado, ativo, aulas_liberadas")
      .eq("id", user.id)
      .single();

    if (dadosPerfil) {
      const p = dadosPerfil as PerfilUsuario;

      if (p.ativo === false) {
        await supabase.auth.signOut();
        setPerfil(null);
        setErroLogin("Esta conta foi desativada por Ricardo Fontes.");
        setVerificandoAuth(false);
        return;
      }

      if (registrarAcesso) {
        void supabase.rpc("registrar_meu_acesso");
      }

      setPerfil(p);

      // Progresso: se a tabela ainda nao existir (migration pendente),
      // degrada para vazio sem quebrar o portal.
      const { data: progresso, error: erroProgresso } = await supabase
        .from("progresso_aulas")
        .select("aula_id")
        .eq("aluno_id", user.id)
        .eq("origem", "aluno")
        .eq("concluida", true);
      if (erroProgresso) {
        setProgressoDisponivel(false);
        setAulasConcluidas(new Set());
      } else {
        setProgressoDisponivel(true);
        setAulasConcluidas(new Set((progresso || []).map((l) => l.aula_id as string)));
      }

      if (p.role === "aluno") {
        const [{ data: provaInfo }, { data: todasTents }, { data: qs }] = await Promise.all([
          supabase.from("provas_alunos").select("avaliacao_atual, titulo_avaliacao").eq("aluno_id", user.id).maybeSingle(),
          supabase.from("tentativas").select("aprovado, avaliacao_numero").eq("aluno_id", user.id),
          p.teste_liberado ? supabase.rpc("buscar_minhas_questoes") : Promise.resolve({ data: null }),
        ]);
        const cicloAtual = provaInfo?.avaliacao_atual ?? 1;
        setTituloAvaliacaoAtual(provaInfo?.titulo_avaliacao || `Avaliação ${cicloAtual}`);
        const tents = (todasTents || []).filter((t) => (t.avaliacao_numero ?? 1) === cicloAtual);
        const aprovadoCiclo = tents.some((t) => t.aprovado);
        setJaAprovado(aprovadoCiclo);
        setTestePendente(Boolean(p.teste_liberado) && Array.isArray(qs) && qs.length > 0 && !aprovadoCiclo && tents.length < 4);
      } else {
        setTestePendente(false);
        setJaAprovado(false);
      }
    }

    setVerificandoAuth(false);
  };

  useEffect(() => {
    const hash = window.location.hash;
    const parametrosHash = new URLSearchParams(hash.replace(/^#/, ""));
    const parametros = new URLSearchParams(window.location.search);

    if (parametrosHash.get("type") === "recovery" || parametros.get("type") === "recovery") {
      window.location.replace(`/redefinir-senha${window.location.search}${hash}`);
      return;
    }

    if (parametros.get("senha-redefinida") === "1") {
      setMensagemLogin("Senha redefinida com sucesso. Entre com a nova senha.");
      window.history.replaceState(null, "", window.location.pathname);
    }

    carregarSessao(true);
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setEntrando(true);
    setErroLogin("");

    try {
      const entradaNormalizada = usuarioLogin.trim().toLowerCase();

      const { data: emailResolvido } = await supabase.rpc("buscar_email_login", {
        p_identificador: entradaNormalizada,
      });

      const emailParaAutenticar =
        (emailResolvido as string | null) ||
        (entradaNormalizada.includes("@")
          ? entradaNormalizada
          : `${entradaNormalizada}@portal.local`);

      const { error } = await supabase.auth.signInWithPassword({
        email: emailParaAutenticar,
        password: senhaLogin,
      });
      if (error) throw error;

      setUsuarioLogin("");
      setSenhaLogin("");
      await carregarSessao(true);
    } catch {
      setErroLogin(
        "Usuário ou senha incorretos. Confira os dados entregues por Ricardo Fontes."
      );
    } finally {
      setEntrando(false);
    }
  };

  const handleEsqueciSenha = async () => {
    const entradaNormalizada = usuarioLogin.trim().toLowerCase();
    setErroLogin("");
    setMensagemLogin("");

    if (!entradaNormalizada.includes("@")) {
      setMensagemLogin(
        "Se o seu usuário não é um e-mail, peça ao professor para redefinir a sua senha."
      );
      return;
    }

    setEnviandoRecuperacao(true);
    await supabase.auth.resetPasswordForEmail(entradaNormalizada, {
      redirectTo: `${window.location.origin}/redefinir-senha`,
    });
    setEnviandoRecuperacao(false);
    setMensagemLogin(
      "Se este e-mail estiver cadastrado, você receberá um link para redefinir a senha. Confira também a caixa de spam."
    );
  };

  const handleSair = async () => {
    await supabase.auth.signOut();
    setPerfil(null);
    setMaterialAtivo(null);
    setTestePendente(false);
  };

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

  const aulasLiberadas =
    (perfil?.role === "admin" || perfil?.role === "professor")
      ? LISTA_AULAS.map((a) => a.id)
      : perfil?.aulas_liberadas?.length
      ? perfil.aulas_liberadas
      : ["teclado-01"];
  // Quem já tinha Fundamentos liberado além da Aula 01 (ou qualquer módulo novo)
  // acessa todos os módulos de Fundamentos sem liberação um a um.
  // Aluno novo, só com teclado-01, continua só na Aula 01.
  const temFundamentosCompleto = aulasLiberadas.some(
    (id) => /^fundamentos-0[2-8]$/.test(id) || /^m(0[2-9]|10)-a\d+$/.test(id)
  );
  const podeAcessarAula = (item: MaterialAula) =>
    aulasLiberadas.includes(item.id) ||
    (temFundamentosCompleto && item.materia.startsWith("Iniciante"));

  useEffect(() => {
    if (!perfil || materialAtivo) return;
    const parametros = new URLSearchParams(window.location.search);
    const secaoUrl = parametros.get("secao");
    if (secaoUrl === "inicio" || secaoUrl === "repertorio" || secaoUrl === "aulas") {
      setSecao(secaoUrl);
    }
    const idAula = parametros.get("aula");
    if (!idAula) return;
    const aula = LISTA_AULAS.find((a) => a.id === idAula);
    if (aula && podeAcessarAula(aula)) {
      setMaterialAtivo(aula);
    }
    // Aula sem acesso pela URL direta: permanece na estante, bloqueada.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [perfil]);

  const navegar = (novaSecao: Exclude<SecaoPortal, "admin">) => {
    setSecao(novaSecao);
    setMaterialAtivo(null);
    setFundamentosAberto(false);
    setModuloAberto(null);
    setModoLousa(false);
    const url = new URL(window.location.href);
    url.searchParams.set("secao", novaSecao);
    url.searchParams.delete("aula");
    window.history.replaceState(null, "", url);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const alternarConcluida = async (item: MaterialAula) => {
    if (!perfil || salvandoProgresso) return;
    const estava = aulasConcluidas.has(item.id);
    setSalvandoProgresso(item.id);
    setAulasConcluidas((prev) => {
      const novo = new Set(prev);
      if (estava) novo.delete(item.id); else novo.add(item.id);
      return novo;
    });
    const resposta = estava
      ? await supabase.from("progresso_aulas").delete()
          .eq("aluno_id", perfil.id).eq("aula_id", item.id).eq("origem", "aluno")
      : await supabase.from("progresso_aulas").upsert(
          { aluno_id: perfil.id, aula_id: item.id, origem: "aluno", concluida: true, updated_at: new Date().toISOString() },
          { onConflict: "aluno_id,aula_id,origem" }
        );
    setSalvandoProgresso(null);
    if (resposta.error) {
      setProgressoDisponivel(false);
      setAulasConcluidas((prev) => {
        const novo = new Set(prev);
        if (estava) novo.add(item.id); else novo.delete(item.id);
        return novo;
      });
    }
  };

  const abrirMaterial = (item: MaterialAula) => {
    if (!podeAcessarAula(item)) return;
    setFundamentosAberto(item.materia.startsWith("Iniciante"));
    setModuloAberto(moduloDaAula(item.id));
    setMaterialAtivo(item);
    setRespostasAbertas({});
    setModoLousa(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (verificandoAuth) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center font-bold">
        Carregando Caderno Digital • by Ricardo Fontes...
      </div>
    );
  }

  if (!perfil) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center p-4 relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 flex items-center justify-center select-none opacity-[0.04]"
        >
          <span className="-rotate-24 text-4xl sm:text-6xl font-black tracking-[0.25em] uppercase text-white">
            RICARDO FONTES
          </span>
        </div>

        <div className="relative z-10 w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl">
          <div className="flex items-center gap-3.5 mb-6">
            <LogoPortal tamanho="lg" escuro />
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-sky-400">
                Caderno Digital • Teclado & Harmonia
              </span>
              <h1 className="text-xl font-black text-white leading-tight">
                by Ricardo Fontes
              </h1>
            </div>
          </div>

          <p className="text-sm text-slate-400 mb-6">
            Digite seu <strong>usuário</strong> e <strong>senha</strong> para acessar as aulas e as avaliações.
          </p>

          {erroLogin && (
            <div className="bg-red-500/15 border border-red-500/40 text-red-200 text-xs p-3 rounded-xl mb-4">
              {erroLogin}
            </div>
          )}

          {mensagemLogin && (
            <div className="bg-sky-500/15 border border-sky-500/40 text-sky-100 text-xs p-3 rounded-xl mb-4">
              {mensagemLogin}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="text-xs font-bold text-slate-300 block mb-1">
                Usuário
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                <input
                  type="text"
                  required
                  autoCapitalize="none"
                  autoCorrect="off"
                  value={usuarioLogin}
                  onChange={(e) => setUsuarioLogin(e.target.value)}
                  placeholder="ex: maria.silva"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white focus:border-sky-500 outline-none"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-300 block mb-1">
                Senha
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                <input
                  type="password"
                  required
                  value={senhaLogin}
                  onChange={(e) => setSenhaLogin(e.target.value)}
                  placeholder="••••••"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white focus:border-sky-500 outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={entrando}
              className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-bold py-3 rounded-xl text-sm transition-colors cursor-pointer"
            >
              {entrando ? "Entrando..." : "Entrar no Portal"}
            </button>

            <button
              type="button"
              disabled={enviandoRecuperacao}
              onClick={handleEsqueciSenha}
              className="w-full text-center text-sm font-bold text-sky-300 hover:text-sky-200 disabled:opacity-50 cursor-pointer"
            >
              {enviandoRecuperacao ? "Enviando link..." : "Esqueci minha senha"}
            </button>
          </form>
        </div>

        <p className="relative z-10 mt-6 text-[11px] font-semibold tracking-wider uppercase text-slate-500 select-none">
          © 2026 • by Ricardo Fontes • Uso Exclusivo para Alunos
        </p>
      </div>
    );
  }

  const materiaisFiltrados = LISTA_AULAS.filter(
    (m) =>
      m.titulo.toLowerCase().includes(busca.toLowerCase()) ||
      m.materia.toLowerCase().includes(busca.toLowerCase()) ||
      m.resumo.toLowerCase().includes(busca.toLowerCase())
  );

  const aulasFundamentos = materiaisFiltrados.filter((m) => m.materia.startsWith("Iniciante"));
  const outrasAulas = materiaisFiltrados.filter((m) => !m.materia.startsWith("Iniciante"));
  const totalFundamentos = LISTA_AULAS.filter((m) => m.materia.startsWith("Iniciante")).length;
  const buscando = busca.trim().length > 0;
  const aulasDoModulo = moduloAberto ? aulasFundamentos.filter((m) => moduloDaAula(m.id) === moduloAberto) : [];
  const listaExibida = buscando ? materiaisFiltrados : fundamentosAberto ? aulasDoModulo : outrasAulas;
  const moduloAtual = MODULOS_FUNDAMENTOS.find((m) => m.numero === moduloAberto);

  if (!materialAtivo) {
    const primeiroNome = perfil.nome || perfil.usuario || perfil.email.split("@")[0];

    return (
      <div className="min-h-screen w-full bg-[#fffdf8] text-slate-800 overflow-x-hidden relative">
        <MenuPortal
          ativa={secao}
          admin={(perfil.role === "admin" || perfil.role === "professor")}
          nome={(perfil.role === "admin" || perfil.role === "professor") ? perfil.nome : primeiroNome}
          onNavegar={navegar}
          onSair={handleSair}
        />

        <main className="relative z-10 mx-auto max-w-6xl px-4 pb-32 pt-5 sm:px-6 sm:pt-7 md:pb-12">
          {secao === "inicio" && (
            <section className="mb-7" aria-label="Início">
              <h1 className="text-3xl font-black tracking-tight text-indigo-950 sm:text-4xl">
                Olá, {primeiroNome}
              </h1>
              <p className="mt-2 max-w-2xl text-sm font-semibold text-slate-600 sm:text-base">
                {(perfil.role === "admin" || perfil.role === "professor")
                  ? "Seu repertório, suas aulas e a gestão do portal em um só lugar."
                  : "Suas aulas, avaliações e cifras liberadas em um só lugar."}
              </p>

              <div className={`mt-6 grid grid-cols-1 gap-4 ${(perfil.role === "admin" || perfil.role === "professor") ? "lg:grid-cols-3" : "md:grid-cols-2"}`}>
                <article className="rounded-3xl border border-amber-200 bg-white p-5 shadow-sm sm:p-6">
                  <div className="flex items-start justify-between gap-3">
                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-700"><ListMusic className="h-6 w-6" /></span>
                    <button type="button" onClick={() => navegar("repertorio")} className="cursor-pointer text-sm font-black text-indigo-700 hover:underline">Abrir →</button>
                  </div>
                  <h2 className="mt-4 text-xl font-black text-indigo-950">Repertório</h2>
                  <p className="mt-1 text-sm font-semibold leading-relaxed text-slate-600">Pesquise cifras pelo nome da música ou cantor e abra no modo palco.</p>
                  <div className="mt-5 flex flex-wrap gap-2">
                    {(perfil.role === "admin" || perfil.role === "professor") && (
                      <Link href="/admin?aba=cifras" className="flex min-h-11 items-center gap-2 rounded-xl bg-indigo-700 px-4 py-2.5 text-sm font-black text-white hover:bg-indigo-800 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-500"><Plus className="h-4 w-4" /> Criar setlist</Link>
                    )}
                    <button type="button" onClick={() => navegar("repertorio")} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-indigo-300 bg-white px-4 py-2.5 text-sm font-black text-indigo-800 hover:bg-indigo-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-500"><Play className="h-4 w-4" /> Selecionar setlist</button>
                  </div>
                </article>

                <article className="rounded-3xl border border-amber-200 bg-white p-5 shadow-sm sm:p-6">
                  <div className="flex items-start justify-between gap-3">
                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-800"><Layers className="h-6 w-6" /></span>
                    <button type="button" onClick={() => navegar("aulas")} className="cursor-pointer text-sm font-black text-indigo-700 hover:underline">Abrir →</button>
                  </div>
                  <h2 className="mt-4 text-xl font-black text-indigo-950">Aulas</h2>
                  <p className="mt-1 text-sm font-semibold leading-relaxed text-slate-600">Espaço do aluno com aulas liberadas, conteúdo interativo e avaliações.</p>
                  <button type="button" onClick={() => navegar("aulas")} className="mt-5 flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-indigo-300 bg-white px-4 py-2.5 text-sm font-black text-indigo-800 hover:bg-indigo-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-500">Ver aulas <span aria-hidden="true">→</span></button>
                </article>

                {(perfil.role === "admin" || perfil.role === "professor") ? (
                  <article className="rounded-3xl border border-amber-200 bg-white p-5 shadow-sm sm:p-6">
                    <div className="flex items-start justify-between gap-3">
                      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-800"><ShieldCheck className="h-6 w-6" /></span>
                      <Link href="/admin" className="text-sm font-black text-indigo-700 hover:underline">Abrir →</Link>
                    </div>
                    <h2 className="mt-4 text-xl font-black text-indigo-950">Painel Admin</h2>
                    <div className="mt-3 space-y-1 text-sm font-bold text-slate-700">
                      <Link href="/admin?aba=alunos" className="flex min-h-10 items-center gap-2 rounded-xl px-2 hover:bg-amber-50"><Users className="h-4 w-4 text-indigo-700" /> Cadastro de alunos e avaliações</Link>
                      <Link href="/admin?aba=questoes" className="flex min-h-10 items-center gap-2 rounded-xl px-2 hover:bg-amber-50"><FileSpreadsheet className="h-4 w-4 text-indigo-700" /> Banco de questões</Link>
                      <Link href="/admin?aba=cifras" className="flex min-h-10 items-center gap-2 rounded-xl px-2 hover:bg-amber-50"><Upload className="h-4 w-4 text-indigo-700" /> Importação e gestão de cifras</Link>
                    </div>
                  </article>
                ) : (
                  <article className="rounded-3xl border border-amber-200 bg-white p-5 shadow-sm sm:p-6">
                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-800"><GraduationCap className="h-6 w-6" /></span>
                    <h2 className="mt-4 text-xl font-black text-indigo-950">Minhas avaliações</h2>
                    <p className="mt-1 text-sm font-semibold leading-relaxed text-slate-600">{testePendente ? `${tituloAvaliacaoAtual} está disponível.` : jaAprovado ? `Você já foi aprovado em ${tituloAvaliacaoAtual}.` : "Veja suas avaliações e histórico de notas."}</p>
                    <Link href="/teste" className="mt-5 inline-flex min-h-11 items-center rounded-xl bg-indigo-700 px-4 py-2.5 text-sm font-black text-white hover:bg-indigo-800 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-500">Abrir avaliações</Link>
                  </article>
                )}
              </div>
            </section>
          )}

          {(secao === "inicio" || secao === "aulas") && perfil.role === "aluno" && testePendente && (
            <Link
              href="/teste"
              className="block mb-6 bg-red-600 hover:bg-red-700 text-white rounded-2xl p-4 sm:p-5 shadow-lg border-2 border-red-400 transition-all"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                    <AlertCircle className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <span className="inline-block bg-white text-red-700 text-[10px] font-black uppercase px-2 py-0.5 rounded-full mb-1">
                      AVALIAÇÃO PENDENTE • LIBERADA POR RICARDO FONTES
                    </span>
                    <h2 className="font-black text-base sm:text-lg leading-tight">
                      Olá, {primeiroNome}! Você tem &quot;{tituloAvaliacaoAtual}&quot; disponível para fazer.
                    </h2>
                  </div>
                </div>
                <span className="bg-white text-red-700 font-black text-xs sm:text-sm px-4 py-2.5 rounded-xl shadow">
                  Iniciar Avaliação →
                </span>
              </div>
            </Link>
          )}

          {(secao === "inicio" || secao === "aulas") && perfil.role === "aluno" && jaAprovado && (
            <div className="mb-6 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-2xl p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-xs sm:text-sm font-bold">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                <span>
                  Parabéns, {primeiroNome}! Você já foi aprovado em {tituloAvaliacaoAtual}.
                </span>
              </div>
              <Link
                href="/teste"
                className="text-xs font-black text-emerald-700 underline shrink-0"
              >
                Ver histórico de notas
              </Link>
            </div>
          )}

          {secao === "inicio" && <CifrasAluno admin={(perfil.role === "admin" || perfil.role === "professor")} />}

          {secao === "repertorio" && (
            <section aria-label="Repertório">
              <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h1 className="text-3xl font-black tracking-tight text-indigo-950">Repertório</h1>
                  <p className="mt-1 text-sm font-semibold text-slate-600">
                    {(perfil.role === "admin" || perfil.role === "professor") ? "Pesquise, selecione uma setlist e toque ao vivo." : "Setlists e cifras liberadas para você."}
                  </p>
                </div>
                {(perfil.role === "admin" || perfil.role === "professor") && (
                  <Link href="/admin?aba=cifras" className="flex min-h-11 items-center gap-2 rounded-xl bg-indigo-700 px-4 py-2.5 text-sm font-black text-white hover:bg-indigo-800 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-500"><Plus className="h-4 w-4" /> Criar setlist</Link>
                )}
              </div>
              <CifrasAluno admin={(perfil.role === "admin" || perfil.role === "professor")} sempreMostrar />
            </section>
          )}

          {secao === "aulas" && (
            <section aria-label="Aulas">
              <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h1 className="text-3xl font-black tracking-tight text-indigo-950">Aulas</h1>
                  <p className="mt-1 text-sm font-semibold text-slate-600">Espaço do aluno: conteúdo liberado e avaliações.</p>
                </div>
                {perfil.role === "aluno" && (
                  <Link href="/teste" className={`flex min-h-11 items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-black text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-500 ${testePendente ? "bg-red-600 hover:bg-red-700" : jaAprovado ? "bg-emerald-600 hover:bg-emerald-700" : "bg-indigo-700 hover:bg-indigo-800"}`}>
                    <GraduationCap className="h-4 w-4" /> {testePendente ? "Avaliação disponível" : jaAprovado ? "Avaliação aprovada" : "Minhas avaliações"}
                  </Link>
                )}
              </div>

          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-black uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-indigo-600" /> {buscando ? "Resultado da busca" : fundamentosAberto ? moduloAberto ? `Módulo ${moduloAberto} • ${moduloAtual?.nome ?? ""}` : `Iniciante • Fundamentos (${totalFundamentos} aulas)` : "Conteúdo das Aulas"}
            </h2>
          </div>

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

          {!fundamentosAberto && aulasFundamentos.length > 0 && (
            <button
              type="button"
              onClick={() => setFundamentosAberto(true)}
              className="mb-4 sm:mb-6 w-full touch-manipulation text-left p-5 sm:p-6 rounded-3xl border-2 border-white shadow-md bg-gradient-to-br from-indigo-600 to-sky-500 text-white transition-all hover:scale-[1.01] active:scale-[0.99] cursor-pointer"
            >
              <div className="flex items-center justify-between gap-3">
                <div>
                  <span className="text-xs font-semibold px-3 py-1 rounded-full bg-indigo-100 text-indigo-700">Iniciante • Fundamentos</span>
                  <h2 className="font-black text-xl sm:text-2xl mt-3 mb-2 leading-snug">Módulo de Fundamentos</h2>
                  <p className="text-sm leading-relaxed opacity-95">Entre para ver os Módulos 1 a 9 e suas aulas.</p>
                </div>
                <span className="text-3xl font-black shrink-0">→</span>
              </div>
              <div className="pt-3 mt-4 border-t border-white/30 flex items-center justify-between font-black text-sm">
                <span className="flex items-center gap-1.5"><Music className="w-4 h-4" /> Ver módulos</span>
                <span>{totalFundamentos} aulas</span>
              </div>
            </button>
          )}

          {fundamentosAberto && !buscando && (
            <button
              type="button"
              onClick={() => moduloAberto ? setModuloAberto(null) : setFundamentosAberto(false)}
              className="mb-4 flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-indigo-300 bg-white px-4 py-2.5 text-sm font-black text-indigo-800 hover:bg-indigo-50"
            >
              <ArrowLeft className="h-4 w-4" /> {moduloAberto ? "Voltar para os módulos" : "Voltar para todas as aulas"}
            </button>
          )}

          {fundamentosAberto && !moduloAberto && !buscando && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
              {MODULOS_FUNDAMENTOS.map((modulo) => {
                const aulasModulo = LISTA_AULAS.filter((m) => moduloDaAula(m.id) === modulo.numero);
                const total = aulasModulo.length;
                const feitas = aulasModulo.filter((m) => aulasConcluidas.has(m.id)).length;
                const statusModulo = statusDoModulo(aulasModulo.map((m) => m.id), aulasConcluidas);
                return (
                  <button
                    key={modulo.numero}
                    type="button"
                    onClick={() => setModuloAberto(modulo.numero)}
                    className="w-full touch-manipulation text-left p-5 sm:p-6 rounded-3xl border-2 shadow-md transition-all cursor-pointer bg-gradient-to-br from-indigo-600 to-sky-500 border-white text-white hover:scale-[1.01] active:scale-[0.99]"
                  >
                    <span className="text-xs font-semibold px-3 py-1 rounded-full bg-indigo-100 text-indigo-700">Iniciante • Fundamentos</span>
                    <h2 className="font-black text-xl sm:text-2xl mt-3 mb-2 leading-snug">Módulo {modulo.numero}</h2>
                    <p className="text-sm leading-relaxed opacity-95">{modulo.nome}</p>
                    <div className="pt-3 mt-4 border-t border-white/30 flex items-center justify-between font-black text-sm">
                      <span className="flex items-center gap-1.5"><Music className="w-4 h-4" /> Ver aulas</span>
                      <span>{`${feitas}/${total} concluídas • ${statusModulo}`}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:gap-5">
            {(!fundamentosAberto || moduloAberto || buscando) && listaExibida.map((item, indice) => {
              const liberada = podeAcessarAula(item);
              const cores = [
                "from-indigo-500 to-sky-400",
                "from-emerald-500 to-teal-400",
                "from-amber-500 to-orange-400",
                "from-fuchsia-500 to-pink-400",
                "from-violet-500 to-purple-400",
                "from-rose-500 to-red-400",
              ];
              const cor = cores[indice % cores.length];
              const concluida = aulasConcluidas.has(item.id);
              return (
              <div key={item.id} className="relative">
              <button
                type="button"
                disabled={!liberada}
                aria-disabled={!liberada}
                onClick={() => abrirMaterial(item)}
                className={`w-full touch-manipulation text-left p-5 sm:p-6 rounded-3xl border-2 shadow-md flex flex-col justify-between gap-4 transition-all ${
                  liberada
                    ? `cursor-pointer bg-gradient-to-br ${cor} border-white text-white hover:scale-[1.01] active:scale-[0.99]`
                    : "cursor-not-allowed bg-slate-200 border-slate-300 text-slate-500 opacity-60 saturate-0"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className={`text-xs font-semibold px-3 py-1 rounded-full ${item.corTag}`}>
                      {item.materia}
                    </span>
                    <span className="text-xs font-black bg-white/25 px-2.5 py-1 rounded-full">{item.data}</span>
                  </div>
                  <h2 className="font-black text-lg sm:text-xl mb-2 leading-snug">
                    {item.titulo}
                  </h2>
                  <p className="text-sm leading-relaxed opacity-95">{item.resumo}</p>
                </div>

                <div className="pt-3 border-t border-white/30 flex items-center justify-between font-black text-sm">
                  {liberada ? (
                    <>
                      <span className="flex items-center gap-1.5">
                        <Music className="w-4 h-4" /> {concluida ? "Aula concluída" : "Abrir aula interativa"}
                      </span>
                      <span className="pr-28">{concluida ? "✓" : "→"}</span>
                    </>
                  ) : (
                    <span className="flex items-center gap-1.5">
                      <Lock className="w-4 h-4" /> Aula bloqueada, peça a liberação
                    </span>
                  )}
                </div>
              </button>
              {liberada && (
                <button
                  type="button"
                  disabled={salvandoProgresso === item.id}
                  onClick={() => alternarConcluida(item)}
                  aria-pressed={concluida}
                  aria-label={`${concluida ? "Desmarcar" : "Marcar"} aula como concluída: ${item.titulo}`}
                  className={`absolute bottom-4 right-4 z-10 inline-flex min-h-11 items-center gap-1.5 rounded-xl border-2 px-3 text-xs font-black shadow cursor-pointer disabled:opacity-50 ${concluida ? "border-emerald-600 bg-emerald-600 text-white" : "border-white bg-white/95 text-slate-700"}`}
                >
                  <CheckCircle2 className="h-4 w-4" /> {concluida ? "Concluída" : "Concluir"}
                </button>
              )}
              </div>
              );
            })}
          </div>
            </section>
          )}
        </main>

        <MarcaDagua />
      </div>
    );
  }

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
              {/^m\d{2}-a\d{2}$/.test(materialAtivo.id) ? materialAtivo.data : <>{materialAtivo.resumo} • <strong>by Ricardo Fontes</strong></>}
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

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={salvandoProgresso === materialAtivo.id}
              onClick={() => alternarConcluida(materialAtivo)}
              aria-pressed={aulasConcluidas.has(materialAtivo.id)}
              className={`inline-flex min-h-12 items-center gap-2 rounded-2xl px-5 text-sm font-black shadow cursor-pointer disabled:opacity-50 ${aulasConcluidas.has(materialAtivo.id) ? "bg-emerald-600 text-white" : "bg-indigo-700 text-white hover:bg-indigo-800"}`}
            >
              <CheckCircle2 className="h-5 w-5" />
              {aulasConcluidas.has(materialAtivo.id) ? "Aula concluída ✓ (toque para desfazer)" : "Marcar aula como concluída"}
            </button>
            {!progressoDisponivel && (
              <span className="text-xs font-bold text-slate-500">Progresso ainda não ativado no servidor; o check volta quando a atualização for aplicada.</span>
            )}
          </div>
        </div>
      </main>

      <MarcaDagua />
    </div>
  );
}
