"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, Plus, Search } from "lucide-react";
import { fmtLongDate } from "@/lib/format";

export function Topbar() {
  const pathname = usePathname();
  const raw = fmtLongDate(new Date());
  const today = raw.charAt(0).toUpperCase() + raw.slice(1);

  const isHome = pathname === "/";

  return (
    <header className="sticky top-0 z-20 w-full bg-[#f4f5fa]/90 backdrop-blur-md print:hidden transition-all">
      <div className="mx-auto flex w-full max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8 py-4 sm:py-5">
        {/* Lado Esquerdo: Saudação de Boas-Vindas no Dashboard ou Identificador da Oficina nas rotas internas */}
        <div className="min-w-0 flex-1">
          {isHome ? (
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-ink flex items-center gap-2">
                Bem-vindo ao Mecora <span className="inline-block animate-bounce">👋</span>
              </h1>
              <p className="mt-0.5 text-xs sm:text-sm text-ink-muted truncate">
                Painel de controle em tempo real da Oficina Central
              </p>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-stone-700 border border-stone-200/80 shadow-[0_2px_8px_rgba(20,21,27,0.03)]">
                <span className="size-2 rounded-full bg-emerald-500 animate-pulse" />
                Oficina Central
              </span>
              <span className="text-xs text-muted font-medium hidden md:inline">
                {today}
              </span>
            </div>
          )}
        </div>

        {/* Lado Direito: Barra de Pesquisa em Pílula + Notificações + Botão Nova OS + Avatar perfeitamente alinhados ao grid */}
        <div className="flex items-center gap-2.5 sm:gap-3.5 shrink-0">
          {/* Barra de Pesquisa estilo Eduplex: pílula arredondada com sombra suave e fundo branco limpo */}
          <form action="/ordens" method="get" className="relative w-44 sm:w-64 md:w-72 lg:w-80">
            <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-stone-400" />
            <input
              name="q"
              type="search"
              placeholder="Buscar ordem, placa, cliente..."
              className="w-full rounded-full border border-stone-200/80 bg-white pl-10 pr-4 py-2 sm:py-2.5 text-xs sm:text-sm text-ink shadow-[0_2px_8px_rgba(20,21,27,0.03)] placeholder:text-stone-400 focus:border-stone-400 focus:outline-none focus:ring-2 focus:ring-[#cbf348]/50 transition-all"
              aria-label="Buscar ordens de serviço"
            />
          </form>

          {/* Notificações e Alertas */}
          <Link
            href="/pos-atendimento"
            className="relative grid size-9 sm:size-10 place-items-center rounded-full bg-white border border-stone-200/80 text-stone-600 hover:text-ink hover:border-stone-300 shadow-[0_2px_8px_rgba(20,21,27,0.03)] transition-colors shrink-0"
            title="Notificações e Alertas"
          >
            <Bell className="size-4 sm:size-4.5" />
            <span className="absolute top-2 right-2 size-2 rounded-full bg-rose-500" />
          </Link>

          {/* Botão Nova OS em Destaque Verde-Lima arredondado */}
          <Link
            href="/ordens/nova"
            className="btn btn-primary !rounded-full !px-3.5 sm:!px-5 !py-2 sm:!py-2.5 shrink-0 text-xs sm:text-sm font-bold shadow-[0_2px_10px_rgba(203,243,72,0.35)] hover:shadow-[0_4px_14px_rgba(203,243,72,0.5)] transition-all"
          >
            <Plus className="size-4 stroke-[3]" />
            <span className="hidden sm:inline">Nova OS</span>
          </Link>

          {/* Avatar Redondo no Canto Direito com gradiente vibrante e anel branco */}
          <div
            className="relative size-9 sm:size-10 rounded-full overflow-hidden ring-2 ring-white shadow-sm bg-gradient-to-tr from-amber-400 via-rose-400 to-indigo-500 flex items-center justify-center text-white font-bold text-xs shrink-0 select-none cursor-pointer hover:opacity-95 transition-opacity"
            title="Oficina Central · Henrique"
          >
            HN
          </div>
        </div>
      </div>
    </header>
  );
}
