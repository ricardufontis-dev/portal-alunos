"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { Lock, Mail, ArrowLeft } from "lucide-react";
import Link from "next/link";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCarregando(true);
    setErro("");

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password: senha,
      });
      if (error) throw error;

      if (email.trim().toLowerCase() === "rdiricardo@icloud.com") {
        router.push("/admin");
      } else {
        router.push("/teste");
      }
    } catch {
      setErro("Login ou senha incorretos. Confira os dados passados pelo professor.");
    } finally {
      setCarregando(false);
    }
  };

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
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white mb-6"
        >
          <ArrowLeft className="w-4 h-4" /> Voltar para as Aulas
        </Link>

        <h1 className="text-2xl font-black text-white">Entrar no Portal</h1>
        <p className="text-sm text-slate-400 mt-1 mb-6">
          Digite o login e a senha entregues pelo Prof. Ricardo Fontes para acessar o Teste 2026.
        </p>

        {erro && (
          <div className="bg-red-500/15 border border-red-500/40 text-red-200 text-xs p-3 rounded-xl mb-4">
            {erro}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-bold text-slate-300 block mb-1">
              Login do Aluno
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ex: aluno1@portal.com"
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
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                placeholder="••••••"
                className="w-full bg-slate-950 border border-slate-700 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white focus:border-sky-500 outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={carregando}
            className="w-full bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white font-bold py-3 rounded-xl text-sm transition-colors cursor-pointer"
          >
            {carregando ? "Entrando..." : "Entrar no Teste 2026"}
          </button>
        </form>
      </div>

      <p className="relative z-10 mt-6 text-[11px] font-semibold tracking-wider uppercase text-slate-500 select-none">
        © 2026 • Prof. Ricardo Fontes
      </p>
    </div>
  );
}