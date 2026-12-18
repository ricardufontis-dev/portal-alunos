"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, Eye, EyeOff, KeyRound, Lock } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { LogoPortal } from "@/components/LogoPortal";

export default function RedefinirSenhaPage() {
  const router = useRouter();
  const [verificando, setVerificando] = useState(true);
  const [sessaoRecuperacao, setSessaoRecuperacao] = useState(false);
  const [novaSenha, setNovaSenha] = useState("");
  const [confirmacao, setConfirmacao] = useState("");
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState(false);

  useEffect(() => {
    let ativo = true;

    const prepararSessao = async () => {
      const parametros = new URLSearchParams(window.location.search);
      const codigo = parametros.get("code");

      if (codigo) {
        const { error } = await supabase.auth.exchangeCodeForSession(codigo);
        if (!ativo) return;
        if (error) {
          setErro("Este link de recuperação é inválido ou já expirou. Solicite um novo link na tela de entrada.");
          setVerificando(false);
          return;
        }
      }

      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!ativo) return;
      setSessaoRecuperacao(Boolean(session));
      setVerificando(false);
    };

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((evento, session) => {
      if (evento === "PASSWORD_RECOVERY" && session) {
        setSessaoRecuperacao(true);
        setVerificando(false);
      }
    });

    void prepararSessao();

    return () => {
      ativo = false;
      subscription.unsubscribe();
    };
  }, []);

  const salvarNovaSenha = async (e: React.FormEvent) => {
    e.preventDefault();
    setErro("");

    if (novaSenha.length < 8) {
      setErro("A nova senha precisa ter pelo menos 8 caracteres.");
      return;
    }

    if (novaSenha !== confirmacao) {
      setErro("A confirmação não confere com a nova senha.");
      return;
    }

    setSalvando(true);
    const { error } = await supabase.auth.updateUser({ password: novaSenha });
    setSalvando(false);

    if (error) {
      setErro("Não foi possível redefinir a senha. O link pode ter expirado; solicite um novo link e tente novamente.");
      return;
    }

    setNovaSenha("");
    setConfirmacao("");
    setSucesso(true);
    await supabase.auth.signOut();
    window.setTimeout(() => router.replace("/?senha-redefinida=1"), 1800);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center p-4 relative overflow-hidden">
      <div className="relative z-10 w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl">
        <div className="flex items-center gap-3.5 mb-6">
          <LogoPortal tamanho="lg" escuro />
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-sky-400">
              Caderno Digital • Teclado &amp; Harmonia
            </span>
            <h1 className="text-xl font-black text-white leading-tight">Redefinir senha</h1>
          </div>
        </div>

        {verificando ? (
          <p className="text-sm font-semibold text-slate-300">Verificando o link de recuperação...</p>
        ) : sucesso ? (
          <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/15 p-5 text-center">
            <CheckCircle2 className="mx-auto mb-3 h-10 w-10 text-emerald-300" />
            <p className="font-black text-emerald-100">Senha redefinida com sucesso.</p>
            <p className="mt-1 text-sm text-emerald-200">Você será levado para a tela de entrada.</p>
          </div>
        ) : !sessaoRecuperacao ? (
          <div>
            <div className="rounded-2xl border border-red-500/40 bg-red-500/15 p-4 text-sm text-red-200">
              {erro || "Este link de recuperação é inválido ou já expirou. Solicite um novo link na tela de entrada."}
            </div>
            <Link
              href="/"
              className="mt-5 block w-full rounded-xl bg-indigo-600 py-3 text-center text-sm font-bold text-white transition-colors hover:bg-indigo-500"
            >
              Voltar para a entrada
            </Link>
          </div>
        ) : (
          <>
            <p className="text-sm text-slate-400 mb-6">
              Crie uma nova senha com pelo menos <strong>8 caracteres</strong>. Não compartilhe essa senha.
            </p>

            {erro && (
              <div className="bg-red-500/15 border border-red-500/40 text-red-200 text-xs p-3 rounded-xl mb-4">
                {erro}
              </div>
            )}

            <form onSubmit={salvarNovaSenha} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-300 block mb-1">Nova senha</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                  <input
                    type={mostrarSenha ? "text" : "password"}
                    required
                    autoComplete="new-password"
                    value={novaSenha}
                    onChange={(e) => setNovaSenha(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl pl-10 pr-11 py-2.5 text-sm text-white focus:border-sky-500 outline-none"
                  />
                  <button
                    type="button"
                    aria-label={mostrarSenha ? "Ocultar senha" : "Mostrar senha"}
                    onClick={() => setMostrarSenha((valor) => !valor)}
                    className="absolute right-3 top-3 text-slate-400 hover:text-white cursor-pointer"
                  >
                    {mostrarSenha ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-300 block mb-1">Confirmar nova senha</label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                  <input
                    type={mostrarSenha ? "text" : "password"}
                    required
                    autoComplete="new-password"
                    value={confirmacao}
                    onChange={(e) => setConfirmacao(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white focus:border-sky-500 outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={salvando}
                className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-bold py-3 rounded-xl text-sm transition-colors cursor-pointer"
              >
                {salvando ? "Salvando..." : "Salvar nova senha"}
              </button>
            </form>
          </>
        )}
      </div>

      <p className="relative z-10 mt-6 text-[11px] font-semibold tracking-wider uppercase text-slate-500 select-none">
        © 2026 • by Ricardo Fontes • Uso Exclusivo para Alunos
      </p>
    </div>
  );
}
