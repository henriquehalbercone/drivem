"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { AlertCircle, ArrowRight, CalendarClock, Check, CheckCircle2, ChevronRight, GripVertical, PackageCheck, SlidersHorizontal } from "lucide-react";
import { setOrderStatus } from "@/actions/orders";
import { Avatar, Plate, cn } from "@/components/ui";
import {
  OS_STATUS_META,
  TONE_DOT,
  nextOsStatus,
  type OsStatus,
} from "@/lib/domain";
import { dayDiff, fmtDateShort, money, orderNumber, relativeDay } from "@/lib/format";

export type BoardOrder = {
  id: number;
  status: OsStatus;
  plate: string;
  vehicle: string;
  customerName: string;
  complaint: string;
  mechanicName: string | null;
  promisedAt: Date | null;
  deliveredAt: Date | null;
  total: number;
  balance: number;
};

const COLUMNS: OsStatus[] = ["aguardando", "diagnostico", "aguardando_peca", "execucao", "pronto"];

export function OrderBoard({
  orders,
  delivered,
}: {
  orders: BoardOrder[];
  delivered: BoardOrder[];
}) {
  const [items, setItems] = useState(orders);
  const [dragId, setDragId] = useState<number | null>(null);
  const [overCol, setOverCol] = useState<OsStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showDelivered, setShowDelivered] = useState(false);
  const [mobileFilter, setMobileFilter] = useState<OsStatus | "todas">("todas");
  const [, startTransition] = useTransition();

  const [prevOrders, setPrevOrders] = useState(orders);
  if (prevOrders !== orders) {
    setPrevOrders(orders);
    setItems(orders);
  }

  function move(id: number, status: OsStatus) {
    const current = items.find((i) => i.id === id);
    if (!current || current.status === status) return;
    const oldStatus = current.status;
    setError(null);
    setItems((list) => list.map((i) => (i.id === id ? { ...i, status } : i)));
    startTransition(async () => {
      const res = await setOrderStatus(id, status);
      if (!res.ok) {
        setItems((list) => list.map((i) => (i.id === id ? { ...i, status: oldStatus } : i)));
        setError(res.error);
      }
    });
  }

  // Filtrar colunas visíveis no mobile quando uma aba específica é selecionada
  const visibleColumns = mobileFilter === "todas" ? COLUMNS : COLUMNS.filter((c) => c === mobileFilter);

  return (
    <div className="space-y-4">
      {error && (
        <p className="flex items-center gap-2 rounded-2xl bg-rose-50 px-4 py-2.5 text-sm font-semibold text-rose-700 ring-1 ring-inset ring-rose-200">
          <AlertCircle className="size-4 shrink-0" />
          {error}
        </p>
      )}

      {/* Controles de Topo do Quadro: Abas no Mobile + Toggle Entregues no Desktop */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 pb-1">
        {/* Abas Rápidas no Mobile (< md) */}
        <div className="flex w-full items-center gap-1.5 overflow-x-auto pb-1 md:hidden scroll-thin -mx-1 px-1">
          <button
            type="button"
            onClick={() => setMobileFilter("todas")}
            className={cn(
              "inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition-all",
              mobileFilter === "todas"
                ? "bg-[#14151b] text-white shadow-xs"
                : "bg-white text-stone-600 border border-line hover:text-ink",
            )}
          >
            <span>Todas</span>
            <span className={cn("rounded-full px-1.5 py-0.2 text-[10px]", mobileFilter === "todas" ? "bg-white/20 text-white" : "bg-stone-100 text-stone-600")}>
              {items.length}
            </span>
          </button>

          {COLUMNS.map((col) => {
            const meta = OS_STATUS_META[col];
            const count = items.filter((i) => i.status === col).length;
            const active = mobileFilter === col;
            return (
              <button
                key={col}
                type="button"
                onClick={() => setMobileFilter(col)}
                className={cn(
                  "inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition-all",
                  active
                    ? "bg-[#14151b] text-white shadow-xs"
                    : "bg-white text-stone-600 border border-line hover:text-ink",
                )}
              >
                <span className={cn("size-2 rounded-full", TONE_DOT[meta.tone])} />
                <span>{meta.short}</span>
                <span className={cn("rounded-full px-1.5 py-0.2 text-[10px]", active ? "bg-white/20 text-white" : "bg-stone-100 text-stone-600")}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Informações e Botão "Ver Entregues" */}
        <div className="flex w-full items-center justify-between gap-3 text-xs md:w-auto md:ml-auto">
          <span className="text-muted font-medium hidden sm:inline">
            {items.length} ordens ativas no box
          </span>

          <button
            type="button"
            onClick={() => setShowDelivered(!showDelivered)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold border transition-all ml-auto md:ml-0",
              showDelivered
                ? "bg-[#14151b] text-white border-[#14151b] shadow-xs"
                : "bg-white text-stone-600 border-stone-200 hover:border-stone-300 hover:text-ink shadow-2xs",
            )}
            title="Alternar coluna de veículos já entregues"
          >
            <PackageCheck className="size-3.5" />
            <span>{showDelivered ? "Ocultar Entregues" : `Ver Entregues (${delivered.length})`}</span>
          </button>
        </div>
      </div>

      {/* Container de Colunas do Quadro Kanban:
          - Em telas xl com showDelivered=false: grid-cols-5 perfeito, preenchendo 100% da largura sem cortar NENHUMA coluna!
          - Em telas menores ou com Entregues ativado: flex com scroll horizontal suave, snap e padding final que NUNCA corta o último quadro!
      */}
      <div
        className={cn(
          "scroll-thin -mx-4 flex gap-3.5 overflow-x-auto px-4 pb-6 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0",
          !showDelivered && mobileFilter === "todas" ? "xl:grid xl:grid-cols-5 xl:gap-3.5 xl:overflow-x-visible" : "",
        )}
      >
        {visibleColumns.map((col) => {
          const meta = OS_STATUS_META[col];
          const list = items.filter((i) => i.status === col);
          const value = list.reduce((s, i) => s + i.total, 0);
          const isOver = overCol === col && dragId !== null;
          return (
            <section
              key={col}
              onDragOver={(e) => {
                e.preventDefault();
                if (overCol !== col) setOverCol(col);
              }}
              onDragLeave={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node)) setOverCol(null);
              }}
              onDrop={(e) => {
                e.preventDefault();
                const id = Number(e.dataTransfer.getData("text/plain")) || dragId;
                setOverCol(null);
                setDragId(null);
                if (id) move(id, col);
              }}
              className={cn(
                "flex flex-col rounded-3xl border bg-white/75 backdrop-blur-xs p-2.5 transition-all shadow-xs",
                mobileFilter === "todas" ? "w-[85vw] max-w-[340px] shrink-0 sm:w-[280px] xl:w-auto xl:max-w-none xl:shrink" : "w-full",
                isOver ? "border-[#cbf348] bg-[#f4fbe3]/70 ring-2 ring-[#cbf348]/40" : "border-line",
              )}
            >
              <header className="px-3 pb-2.5 pt-2">
                <div className="flex items-center justify-between">
                  <h3 className="flex items-center gap-2 text-sm font-bold text-ink">
                    <span className={cn("size-2.5 rounded-full shrink-0", TONE_DOT[meta.tone])} />
                    <span className="truncate">{meta.label}</span>
                  </h3>
                  <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-bold tabular-nums text-ink shrink-0 ml-1">
                    {list.length}
                  </span>
                </div>
                <p className="mt-1 text-xs font-medium text-muted truncate">
                  {value > 0 ? money(value) : meta.hint}
                </p>
              </header>

              <div className="flex min-h-28 flex-1 flex-col gap-2.5 p-0.5">
                {list.length === 0 && (
                  <div className="grid flex-1 place-items-center rounded-2xl border border-dashed border-stone-200 px-3 py-8 text-center text-xs font-medium text-stone-400">
                    Arraste uma OS para cá
                  </div>
                )}
                {list.map((o) => (
                  <OrderCard
                    key={o.id}
                    order={o}
                    dragging={dragId === o.id}
                    onDragStart={(e) => {
                      e.dataTransfer.setData("text/plain", String(o.id));
                      e.dataTransfer.effectAllowed = "move";
                      setDragId(o.id);
                    }}
                    onDragEnd={() => {
                      setDragId(null);
                      setOverCol(null);
                    }}
                    onAdvance={(s) => move(o.id, s)}
                  />
                ))}
              </div>
            </section>
          );
        })}

        {/* Coluna opcional de Entregues (apenas quando ativada pelo botão ou quando filtrada) */}
        {showDelivered && (
          <section className="flex flex-col rounded-3xl border border-line bg-white/45 p-2.5 shadow-xs w-[85vw] max-w-[340px] shrink-0 sm:w-[280px]">
            <header className="px-3 pb-2.5 pt-2">
              <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-2 text-sm font-bold text-ink">
                  <span className={cn("size-2.5 rounded-full shrink-0", TONE_DOT.indigo)} />
                  <span className="truncate">Entregues</span>
                </h3>
                <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-bold tabular-nums text-muted shrink-0 ml-1">
                  {delivered.length}
                </span>
              </div>
              <p className="mt-1 text-xs font-medium text-muted">Últimos 7 dias</p>
            </header>
            <div className="flex flex-col gap-2.5 p-0.5">
              {delivered.length === 0 && (
                <div className="grid place-items-center rounded-2xl border border-dashed border-stone-200 px-3 py-8 text-center text-xs font-medium text-stone-400">
                  Nenhuma entrega recente
                </div>
              )}
              {delivered.map((o) => (
                <OrderCard key={o.id} order={o} readonly />
              ))}
            </div>
          </section>
        )}

        {/* Espaçador de Respiro no Final da Rolagem: Garante que a última coluna NUNCA seja cortada em mobile/tablet */}
        <div className="w-2 shrink-0 sm:w-4 lg:hidden" aria-hidden="true" />
      </div>
    </div>
  );
}

function OrderCard({
  order: o,
  dragging,
  readonly,
  onDragStart,
  onDragEnd,
  onAdvance,
}: {
  order: BoardOrder;
  dragging?: boolean;
  readonly?: boolean;
  onDragStart?: (e: React.DragEvent) => void;
  onDragEnd?: () => void;
  onAdvance?: (s: OsStatus) => void;
}) {
  const late = !readonly && o.status !== "pronto" && !!o.promisedAt && dayDiff(o.promisedAt) < 0;
  const next = readonly ? null : nextOsStatus(o.status);
  const goesToDelivery = next === "entregue";

  return (
    <article
      draggable={!readonly}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      className={cn(
        "group rounded-2xl border bg-white p-3 sm:p-3.5 shadow-xs transition-all",
        readonly
          ? "border-line opacity-85"
          : "cursor-grab border-line hover:border-line-strong hover:shadow-md active:cursor-grabbing",
        dragging && "rotate-1 opacity-40 scale-95",
        late && "border-l-[4px] border-l-rose-500",
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <Link href={`/ordens/${o.id}`} className="text-xs font-bold text-ink hover:text-stone-600">
          {orderNumber(o.id)}
        </Link>
        <div className="flex items-center gap-1.5">
          <Plate plate={o.plate} size="sm" />
          {!readonly && (
            <GripVertical className="size-3.5 text-stone-300 group-hover:text-stone-400 shrink-0" />
          )}
        </div>
      </div>

      <Link href={`/ordens/${o.id}`} className="mt-2 block">
        <p className="text-sm font-bold leading-snug text-ink">{o.vehicle}</p>
        <p className="text-xs text-muted font-medium mt-0.5 truncate">{o.customerName}</p>
        {o.complaint && (
          <p className="mt-1.5 line-clamp-2 text-xs text-stone-500 leading-relaxed">
            {o.complaint}
          </p>
        )}
      </Link>

      <div className="mt-3 flex items-center justify-between gap-2 border-t border-line/70 pt-2.5">
        <div className="flex min-w-0 items-center gap-1.5">
          {o.mechanicName ? (
            <Avatar name={o.mechanicName} size="sm" />
          ) : (
            <span className="size-6 rounded-full border border-dashed border-stone-300" />
          )}
          <span
            className={cn(
              "min-w-0 text-[11px] sm:text-xs leading-tight font-medium",
              late ? "font-bold text-rose-600" : "text-muted",
            )}
          >
            <span className="flex items-center gap-1">
              <CalendarClock className="size-3.5 shrink-0" />
              <span className="truncate">
                {readonly ? fmtDateShort(o.deliveredAt) : o.promisedAt ? fmtDateShort(o.promisedAt) : "Sem prazo"}
              </span>
            </span>
          </span>
        </div>
        <span className="text-xs font-extrabold tabular-nums text-ink shrink-0">
          {money(o.total)}
        </span>
      </div>

      {!readonly && o.status === "pronto" && o.balance > 0 && (
        <p className="mt-2 rounded-xl bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-800">
          Saldo a receber: {money(o.balance)}
        </p>
      )}

      {next && (
        <div className="mt-2.5">
          {goesToDelivery ? (
            <Link
              href={`/ordens/${o.id}`}
              className="btn btn-primary !rounded-xl !py-2 w-full text-xs font-bold"
            >
              <PackageCheck className="size-3.5" />
              Registrar entrega
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => onAdvance?.(next)}
              className="btn btn-secondary !rounded-xl !py-2 w-full text-xs font-bold"
            >
              Avançar p/ {OS_STATUS_META[next].short}
              <ArrowRight className="size-3.5" />
            </button>
          )}
        </div>
      )}
    </article>
  );
}
