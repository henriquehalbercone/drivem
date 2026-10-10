"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, LogOut, Plus, Search } from "lucide-react";
import { fmtLongDate } from "@/lib/format";
import { logoutAction } from "@/actions/auth";

type TopbarProps = {
  user?: {
    id: number;
    name: string;
    email: string;
    role: string;
  } | null;
  workshop?: {
    id: number;
    name: string;
    slug: string;
  } | null;
};

export function Topbar({ user, workshop }: TopbarProps) {
  const pathname = usePathname();
  const raw = fmtLongDate(new Date());
  const today = raw.charAt(0).toUpperCase() + raw.slice(1);

  const isHome = pathname === "/";
  const workshopName = workshop?.name || "Oficina Central";
  const userInitials = user?.name
    ? user.name
        .split(" ")
        .filter(Boolean)
        .map((n) => n[0])
        .slice(0, 2)
        .join("")
        .toUpperCase()
    : "OF";

  return (
    <header className="lg:sticky lg:top-0 lg:z-20 w-full bg-[#f4f5fa]/95 backdrop-blur-md print:hidden transition-all border-b border-line/40 lg:border-none">
      <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-8 py-3 sm:py-4">
        {/* Linha Principal do Topbar */}
        <div className="flex items-center justify-between gap-3 sm:gap-4">
          {/* Lado Esquerdo: Saudação de Boas-Vindas no Dashboard ou Identificador da Oficina */}
          <div className="min-w-0 flex-1">
            {isHome ? (
              <div>
                <h1 className="text-lg sm:text-2xl lg:text-3xl font-extrabold tracking-tight text-ink flex items-center gap-1.5 sm:gap-2">
                  <span>Bem-vindo ao Mecora</span>
                  <span className="inline-block animate-bounce">👋</span>
                </h1>
                <p className="mt-0.5 text-xs sm:text-sm text-ink-muted truncate">
                  Painel de controle em tempo real da {workshopName}
                </p>
              </div>
            ) : (
              <div className="flex items-center gap-2 sm:gap-3">
                <span className="inline-flex items-center gap-1.5 sm:gap-2 rounded-full bg-white px-2.5 sm:px-3.5 py-1 sm:py-1.5 text-xs font-semibold text-stone-700 border border-stone-200/80 shadow-[0_2px_8px_rgba(20,21,27,0.03)]">
                  <span className="size-2 rounded-full bg-emerald-500 animate-pulse" />
                  {workshopName}
                </span>
                <span className="text-xs text-muted font-medium hidden md:inline">
                  {today}
                </span>
              </div>
            )}
          </div>

          {/* Lado Direito: Barra de Busca (Desktop) + Ações + Perfil */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Barra de Pesquisa em telas sm+ (no mobile fica na linha 2) */}
            <form action="/ordens" method="get" className="relative hidden sm:block sm:w-56 md:w-64 lg:w-72 xl:w-80">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-stone-400" />
              <input
                name="q"
                type="search"
                placeholder="Buscar ordem, placa, cliente..."
                className="w-full rounded-full border border-stone-200/80 bg-white pl-9 pr-4 py-2 sm:py-2.5 text-xs sm:text-sm text-ink shadow-[0_2px_8px_rgba(20,21,27,0.03)] placeholder:text-stone-400 focus:border-stone-400 focus:outline-none focus:ring-2 focus:ring-[#cbf348]/50 transition-all"
                aria-label="Buscar ordens de serviço"
              />
            </form>

            {/* Notificações e Alertas */}
            <Link
              href="/pos-atendimento"
              className="relative grid size-8.5 sm:size-10 place-items-center rounded-full bg-white border border-stone-200/80 text-stone-600 hover:text-ink hover:border-stone-300 shadow-[0_2px_8px_rgba(20,21,27,0.03)] transition-colors shrink-0"
              title="Notificações e Alertas"
            >
              <Bell className="size-4 sm:size-4.5" />
              <span className="absolute top-2 right-2 size-1.5 sm:size-2 rounded-full bg-rose-500" />
            </Link>

            {/* Botão Nova OS em Destaque Verde-Lima */}
            <Link
              href="/ordens/nova"
              className="btn btn-primary !rounded-full !px-3 sm:!px-5 !py-1.5 sm:!py-2.5 shrink-0 text-xs sm:text-sm font-bold shadow-[0_2px_10px_rgba(203,243,72,0.35)] hover:shadow-[0_4px_14px_rgba(203,243,72,0.5)] transition-all"
            >
              <Plus className="size-3.5 sm:size-4 stroke-[3]" />
              <span className="inline">Nova OS</span>
            </Link>

            {/* Avatar Redondo no Canto Direito */}
            <Link
              href="/configuracoes"
              className="relative size-8.5 sm:size-10 rounded-full overflow-hidden ring-2 ring-white shadow-sm bg-gradient-to-tr from-[#14151b] to-stone-700 flex items-center justify-center text-[#cbf348] font-bold text-xs shrink-0 select-none cursor-pointer hover:opacity-95 transition-opacity"
              title={`${user?.name || "Administrador"} — Configurações`}
            >
              {userInitials}
            </Link>

            {/* Botão de Encerrar Sessão (Sair) */}
            <button
              type="button"
              onClick={() => logoutAction()}
              className="grid size-8.5 sm:size-10 place-items-center rounded-full bg-white border border-stone-200/80 text-stone-500 hover:text-rose-600 hover:border-rose-200 shadow-[0_2px_8px_rgba(20,21,27,0.03)] transition-colors shrink-0"
              title="Sair do sistema (Logout)"
            >
              <LogOut className="size-4" />
            </button>
          </div>
        </div>

        {/* Linha 2 Mobile: Barra de Pesquisa em 100% da largura em telas pequenas (< sm) */}
        <form action="/ordens" method="get" className="relative mt-2.5 block sm:hidden w-full">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-stone-400" />
          <input
            name="q"
            type="search"
            placeholder="Buscar ordem, placa, cliente..."
            className="w-full rounded-full border border-stone-200/80 bg-white pl-9 pr-4 py-2 text-xs text-ink shadow-[0_2px_8px_rgba(20,21,27,0.03)] placeholder:text-stone-400 focus:border-stone-400 focus:outline-none focus:ring-2 focus:ring-[#cbf348]/50 transition-all"
            aria-label="Buscar ordens de serviço no celular"
          />
        </form>
      </div>
    </header>
  );
}
