"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Maximize,
  Minimize,
  RefreshCw,
  Sparkles,
  User,
  Wrench,
} from "lucide-react";
import { dayDiff, fmtDate, money, orderNumber, relativeDay } from "@/lib/format";
import { OS_STATUS_META, type OsStatus } from "@/lib/domain";

export type TvOrder = {
  id: number;
  publicToken?: string;
  status: OsStatus;
  plate: string;
  vehicle: string;
  customerName: string;
  complaint?: string;
  mechanicName?: string | null;
  promisedAt?: Date | string | null;
  openedAt: Date | string;
  total: number;
  balance: number;
};

type TvBoardProps = {
  orders: TvOrder[];
  workshopName: string;
};

const KANBAN_COLS: { key: OsStatus; label: string; toneBorder: string; toneBg: string; badgeColor: string }[] = [
  {
    key: "diagnostico",
    label: "Diagnóstico",
    toneBorder: "border-sky-500/30",
    toneBg: "bg-sky-500/10",
    badgeColor: "bg-sky-500 text-white",
  },
  {
    key: "aguardando_peca",
    label: "Aguardando Peças",
    toneBorder: "border-amber-500/30",
    toneBg: "bg-amber-500/10",
    badgeColor: "bg-amber-500 text-white",
  },
  {
    key: "execucao",
    label: "Em Execução",
    toneBorder: "border-violet-500/30",
    toneBg: "bg-violet-500/10",
    badgeColor: "bg-violet-500 text-white",
  },
  {
    key: "pronto",
    label: "Pronto p/ Retirada",
    toneBorder: "border-emerald-500/30",
    toneBg: "bg-emerald-500/10",
    badgeColor: "bg-emerald-500 text-[#14151b]",
  },
];

export function TvBoard({ orders, workshopName }: TvBoardProps) {
  const router = useRouter();
  const [timeStr, setTimeStr] = useState("");
  const [dateStr, setDateStr] = useState("");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [secondsToRefresh, setSecondsToRefresh] = useState(30);

  // Relógio em tempo real de Brasília
  useEffect(() => {
    function updateClock() {
      const now = new Date();
      setTimeStr(
        now.toLocaleTimeString("pt-BR", {
          timeZone: "America/Sao_Paulo",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        }),
      );
      setDateStr(
        now.toLocaleDateString("pt-BR", {
          timeZone: "America/Sao_Paulo",
          weekday: "long",
          day: "2-digit",
          month: "long",
        }),
      );
    }
    updateClock();
    const interval = setInterval(updateClock, 1000);
    return () => clearInterval(interval);
  }, []);

  // Contagem regressiva e auto-refresh dos dados da TV
  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsToRefresh((prev) => {
        if (prev <= 1) {
          router.refresh();
          return 30;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [router]);

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  }

  const activeOrders = orders.filter((o) =>
    ["diagnostico", "aguardando_peca", "execucao", "pronto"].includes(o.status),
  );

  const readyCount = orders.filter((o) => o.status === "pronto").length;
  const inProgressCount = orders.filter((o) => o.status === "execucao").length;
  const waitingPartsCount = orders.filter((o) => o.status === "aguardando_peca").length;

  return (
    <div className="min-h-screen bg-[#090a0d] text-white flex flex-col font-sans select-none overflow-hidden p-4 sm:p-6 lg:p-8">
      {/* Barra Superior Cinematográfica */}
      <header className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-white/10">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="size-12 rounded-2xl bg-[#cbf348] text-[#14151b] grid place-items-center shadow-lg shadow-[#cbf348]/20">
              <Wrench className="size-7 stroke-[2.5]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white uppercase leading-none">
                  {workshopName}
                </h1>
                <span className="px-2 py-0.5 rounded-full bg-[#cbf348]/15 border border-[#cbf348]/30 text-[#cbf348] text-[10px] font-black uppercase tracking-widest animate-pulse">
                  TV PÁTIO LIVE
                </span>
              </div>
              <p className="text-xs text-stone-400 mt-1 capitalize font-medium">{dateStr}</p>
            </div>
          </div>
        </div>

        {/* Resumo Rápido dos Boxes */}
        <div className="hidden lg:flex items-center gap-3">
          <div className="px-4 py-2 rounded-2xl bg-white/5 border border-white/10 flex items-center gap-2.5">
            <span className="size-2.5 rounded-full bg-violet-400 animate-ping" />
            <span className="text-xs font-bold text-stone-300">Em Execução:</span>
            <span className="text-sm font-black text-white">{inProgressCount}</span>
          </div>

          <div className="px-4 py-2 rounded-2xl bg-white/5 border border-white/10 flex items-center gap-2.5">
            <span className="size-2.5 rounded-full bg-amber-400" />
            <span className="text-xs font-bold text-stone-300">Aguard. Peça:</span>
            <span className="text-sm font-black text-white">{waitingPartsCount}</span>
          </div>

          <div className="px-4 py-2 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center gap-2.5">
            <CheckCircle2 className="size-4 text-emerald-400" />
            <span className="text-xs font-bold text-emerald-300">Prontos p/ Entrega:</span>
            <span className="text-sm font-black text-emerald-300">{readyCount}</span>
          </div>
        </div>

        {/* Relógio Grande e Ações */}
        <div className="flex items-center gap-4">
          <div className="text-right">
            <div className="text-2xl sm:text-3xl font-black font-mono tracking-tight text-[#cbf348] leading-none drop-shadow">
              {timeStr}
            </div>
            <div className="flex items-center justify-end gap-1.5 text-[10px] font-bold text-stone-400 uppercase tracking-wider mt-1">
              <RefreshCw className="size-2.5 animate-spin" />
              <span>Sync {secondsToRefresh}s</span>
            </div>
          </div>

          <div className="flex items-center gap-2 pl-2 border-l border-white/10">
            <button
              onClick={toggleFullscreen}
              title="Alternar Tela Cheia"
              className="p-3 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 text-stone-300 hover:text-white transition-all active:scale-95"
            >
              {isFullscreen ? <Minimize className="size-5" /> : <Maximize className="size-5" />}
            </button>
            <Link
              href="/ordens"
              title="Voltar ao Painel"
              className="p-3 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 text-stone-300 hover:text-white transition-all active:scale-95"
            >
              <ArrowLeft className="size-5" />
            </Link>
          </div>
        </div>
      </header>

      {/* Grid Principal do Kanban de Pátio */}
      <main className="flex-1 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-6 pt-6 overflow-y-auto">
        {KANBAN_COLS.map((col) => {
          const colOrders = activeOrders.filter((o) => o.status === col.key);

          return (
            <div
              key={col.key}
              className={`flex flex-col rounded-3xl bg-[#121318]/90 border ${col.toneBorder} p-4 sm:p-5 backdrop-blur-xl shadow-2xl min-h-[500px]`}
            >
              {/* Topo da Coluna */}
              <div className="flex items-center justify-between pb-4 border-b border-white/10 mb-4">
                <div className="flex items-center gap-2.5">
                  <span className={`size-3 rounded-full ${col.badgeColor}`} />
                  <h2 className="text-base sm:text-lg font-black tracking-tight text-white uppercase">
                    {col.label}
                  </h2>
                </div>
                <span className="px-3 py-1 rounded-full bg-white/10 text-xs font-black text-white">
                  {colOrders.length}
                </span>
              </div>

              {/* Lista de Cards da Coluna */}
              <div className="flex-1 space-y-3.5 overflow-y-auto pr-1">
                {colOrders.length === 0 ? (
                  <div className="h-48 rounded-2xl border border-dashed border-white/10 grid place-items-center text-xs font-bold text-stone-500 uppercase tracking-wider text-center p-4">
                    Nenhum veículo neste box
                  </div>
                ) : (
                  colOrders.map((order) => {
                    const isLate = order.promisedAt && dayDiff(order.promisedAt) < 0 && order.status !== "pronto";
                    const isToday = order.promisedAt && dayDiff(order.promisedAt) === 0;

                    return (
                      <div
                        key={order.id}
                        className={`rounded-2xl p-4 transition-all border ${
                          isLate
                            ? "bg-rose-500/10 border-rose-500/40 shadow-lg shadow-rose-500/10"
                            : "bg-white/5 border-white/10 hover:border-white/20"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2 mb-2.5">
                          {/* Placa em Destaque Automotivo */}
                          <div className="px-3 py-1 rounded-xl bg-white text-[#14151b] font-mono font-black text-base sm:text-lg tracking-wider border-2 border-stone-300 shadow-md">
                            {order.plate.toUpperCase()}
                          </div>
                          <span className="text-[11px] font-bold text-stone-400 font-mono">
                            {orderNumber(order.id)}
                          </span>
                        </div>

                        <h3 className="text-sm sm:text-base font-extrabold text-white tracking-tight line-clamp-1">
                          {order.vehicle}
                        </h3>

                        <p className="text-xs text-stone-300 mt-0.5 line-clamp-1 font-medium">
                          {order.customerName}
                        </p>

                        {order.complaint && (
                          <p className="mt-2 text-xs text-stone-400 italic line-clamp-2 bg-black/20 p-2 rounded-xl border border-white/5">
                            &ldquo;{order.complaint}&rdquo;
                          </p>
                        )}

                        <div className="mt-3 pt-3 border-t border-white/10 flex items-center justify-between text-xs">
                          {/* Mecânico Responsável */}
                          <div className="flex items-center gap-1.5 text-stone-300 font-semibold truncate">
                            <User className="size-3.5 text-[#cbf348] shrink-0" />
                            <span className="truncate">{order.mechanicName || "Pátio Geral"}</span>
                          </div>

                          {/* Previsão de Entrega */}
                          {order.promisedAt && (
                            <div
                              className={`flex items-center gap-1 font-bold text-[11px] shrink-0 ${
                                isLate ? "text-rose-400 animate-pulse" : isToday ? "text-amber-400" : "text-stone-400"
                              }`}
                            >
                              {isLate && <AlertTriangle className="size-3" />}
                              <Clock className="size-3" />
                              <span>{relativeDay(order.promisedAt)}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </main>
    </div>
  );
}
