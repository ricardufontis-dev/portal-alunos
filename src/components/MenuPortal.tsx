"use client";

import React from "react";
import Link from "next/link";
import { BookOpen, Home, ListMusic, LogOut, ShieldCheck } from "lucide-react";
import { LogoPortal } from "@/components/LogoPortal";

export type SecaoPortal = "inicio" | "repertorio" | "aulas" | "admin";

interface MenuPortalProps {
  ativa: SecaoPortal;
  admin: boolean;
  nome: string;
  onNavegar?: (secao: Exclude<SecaoPortal, "admin">) => void;
  onSair: () => void;
}

export function MenuPortal({ ativa, admin, nome, onNavegar, onSair }: MenuPortalProps) {
  const itens: Array<{ id: SecaoPortal; rotulo: string; href: string; icone: React.ReactNode }> = [
    { id: "inicio", rotulo: "Início", href: "/?secao=inicio", icone: <Home className="h-5 w-5" /> },
    { id: "repertorio", rotulo: "Repertório", href: "/?secao=repertorio", icone: <ListMusic className="h-5 w-5" /> },
    { id: "aulas", rotulo: "Aulas", href: "/?secao=aulas", icone: <BookOpen className="h-5 w-5" /> },
    ...(admin
      ? [{ id: "admin" as const, rotulo: "Painel Admin", href: "/admin", icone: <ShieldCheck className="h-5 w-5" /> }]
      : []),
  ];

  const classeItem = (id: SecaoPortal) =>
    `flex min-h-11 items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm font-black transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-500 ${
      ativa === id
        ? "bg-indigo-700 text-white shadow-sm"
        : "text-indigo-950 hover:bg-amber-100"
    }`;

  const renderItem = (item: (typeof itens)[number], mobile = false) => {
    const conteudo = (
      <>
        {item.icone}
        <span className={mobile ? "text-[11px] leading-none" : undefined}>
          {mobile && item.id === "admin" ? "Admin" : item.rotulo}
        </span>
      </>
    );
    const classe = mobile
      ? `flex min-h-14 flex-1 flex-col items-center justify-center gap-1 rounded-2xl px-1 py-2 font-black focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-500 ${
          ativa === item.id ? "bg-indigo-700 text-white" : "text-indigo-950"
        }`
      : classeItem(item.id);

    if (onNavegar && item.id !== "admin") {
      return (
        <button
          key={item.id}
          type="button"
          aria-current={ativa === item.id ? "page" : undefined}
          onClick={() => onNavegar(item.id as Exclude<SecaoPortal, "admin">)}
          className={`${classe} cursor-pointer`}
        >
          {conteudo}
        </button>
      );
    }
    return (
      <Link
        key={item.id}
        href={item.href}
        aria-current={ativa === item.id ? "page" : undefined}
        className={classe}
      >
        {conteudo}
      </Link>
    );
  };

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-amber-200 bg-[#fffdf8]/95 shadow-sm backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <LogoPortal tamanho="sm" />
            <div className="min-w-0">
              <p className="truncate text-base font-black leading-tight text-indigo-950 sm:text-lg">
                Caderno <span className="text-amber-700">Digital</span>
              </p>
              <p className="hidden truncate text-[11px] font-bold uppercase tracking-wider text-slate-500 sm:block">
                Música • Ensino • Repertório
              </p>
            </div>
          </div>

          <nav aria-label="Menu principal" className="hidden items-center gap-1 md:flex">
            {itens.map((item) => renderItem(item))}
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <div className="hidden text-right lg:block">
              <p className="max-w-44 truncate text-sm font-black text-indigo-950">{nome}</p>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                {admin ? "Professor" : "Aluno"}
              </p>
            </div>
            <button
              type="button"
              onClick={onSair}
              className="flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-black text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-500"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Sair</span>
            </button>
          </div>
        </div>
      </header>

      <nav
        aria-label="Menu principal"
        className="fixed inset-x-3 bottom-3 z-40 flex gap-1 rounded-3xl border border-amber-200 bg-[#fffdf8]/95 p-1.5 shadow-xl backdrop-blur md:hidden"
        style={{ paddingBottom: "max(0.375rem, env(safe-area-inset-bottom))" }}
      >
        {itens.map((item) => renderItem(item, true))}
      </nav>
    </>
  );
}
