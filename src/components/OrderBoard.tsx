"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { AlertCircle, ArrowRight, CalendarClock, GripVertical, PackageCheck } from "lucide-react";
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
  const [, startTransition] = useTransition();

  const [prevOrders, setPrevOrders] = useState(orders);
  if (prevOrders !== orders) {
    setPrevOrders(orders);
    setItems(orders);
  }

  function move(id: number, status: OsStatus) {
    const current = items.find((i) => i.id === id);
    if (!current || current.status === status) return;
    const prev = items;
    setError(null);
    setItems((list) => list.map((i) => (i.id === id ? { ...i, status } : i)));
    startTransition(async () => {
      const res = await setOrderStatus(id, status);
      if (!res.ok) {
        setItems(prev);
        setError(res.error);
      }
    });
  }

  return (
    <div>
      {error && (
        <p className="mb-4 flex items-center gap-2 rounded-2xl bg-rose-50 px-4 py-2.5 text-sm font-semibold text-rose-700 ring-1 ring-inset ring-rose-200">
          <AlertCircle className="size-4" />
          {error}
        </p>
      )}
      <div className="scroll-thin -mx-4 flex gap-4 overflow-x-auto px-4 pb-6 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0">
        {COLUMNS.map((col) => {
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
                "flex min-w-[17.5rem] flex-1 flex-col rounded-3xl border bg-white/70 backdrop-blur-xs p-2 transition-all shadow-xs",
                isOver ? "border-[#cbf348] bg-[#f4fbe3]/70 ring-2 ring-[#cbf348]/40" : "border-line",
              )}
            >
              <header className="px-3.5 pb-2.5 pt-3">
                <div className="flex items-center justify-between">
                  <h3 className="flex items-center gap-2 text-sm font-bold text-ink">
                    <span className={cn("size-2.5 rounded-full", TONE_DOT[meta.tone])} />
                    {meta.label}
                  </h3>
                  <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-bold tabular-nums text-ink">
                    {list.length}
                  </span>
                </div>
                <p className="mt-1 text-xs font-medium text-muted">{value > 0 ? money(value) : meta.hint}</p>
              </header>
              <div className="flex min-h-28 flex-1 flex-col gap-3 p-1">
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

        <section className="flex min-w-[17.5rem] flex-1 flex-col rounded-3xl border border-line bg-white/40 p-2">
          <header className="px-3.5 pb-2.5 pt-3">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-sm font-bold text-ink">
                <span className={cn("size-2.5 rounded-full", TONE_DOT.indigo)} />
                Entregues
              </h3>
              <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-bold tabular-nums text-muted">
                {delivered.length}
              </span>
            </div>
            <p className="mt-1 text-xs font-medium text-muted">Últimos 7 dias</p>
          </header>
          <div className="flex flex-col gap-3 p-1">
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
        "group rounded-2xl border bg-white p-3.5 shadow-sm transition-all",
        readonly ? "border-line opacity-85" : "cursor-grab border-line hover:border-line-strong hover:shadow-md active:cursor-grabbing",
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
          {!readonly && <GripVertical className="size-3.5 text-stone-300 group-hover:text-stone-400" />}
        </div>
      </div>
      <Link href={`/ordens/${o.id}`} className="mt-2.5 block">
        <p className="text-sm font-bold leading-snug text-ink">{o.vehicle}</p>
        <p className="text-xs text-muted font-medium mt-0.5">{o.customerName}</p>
        {o.complaint && <p className="mt-2 line-clamp-2 text-xs text-stone-500">{o.complaint}</p>}
      </Link>
      <div className="mt-3 flex items-center justify-between gap-2 border-t border-line/70 pt-2.5">
        <div className="flex min-w-0 items-center gap-2">
          {o.mechanicName ? <Avatar name={o.mechanicName} size="sm" /> : <span className="size-7 rounded-full border border-dashed border-stone-300" />}
          <span className={cn("min-w-0 text-xs leading-tight font-medium", late ? "font-bold text-rose-600" : "text-muted")}>
            <span className="flex items-center gap-1">
              <CalendarClock className="size-3.5 shrink-0" />
              <span className="truncate">
                {readonly ? fmtDateShort(o.deliveredAt) : o.promisedAt ? fmtDateShort(o.promisedAt) : "Sem previsão"}
              </span>
            </span>
          </span>
        </div>
        <span className="text-xs font-extrabold tabular-nums text-ink">{money(o.total)}</span>
      </div>
      {!readonly && o.status === "pronto" && o.balance > 0 && (
        <p className="mt-2 rounded-xl bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-800">
          Saldo a receber: {money(o.balance)}
        </p>
      )}
      {next && (
        <div className="mt-3">
          {goesToDelivery ? (
            <Link href={`/ordens/${o.id}`} className="btn btn-primary btn-sm w-full font-bold">
              <PackageCheck className="size-3.5" />
              Registrar entrega
            </Link>
          ) : (
            <button type="button" onClick={() => onAdvance?.(next)} className="btn btn-secondary btn-sm w-full font-bold">
              Avançar p/ {OS_STATUS_META[next].short}
              <ArrowRight className="size-3.5" />
            </button>
          )}
        </div>
      )}
    </article>
  );
}
