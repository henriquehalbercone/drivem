"use client";

import { useState, useTransition } from "react";
import { AlertCircle, ArrowRight, Check, Loader2, PackageCheck, Pause, XCircle } from "lucide-react";
import { setOrderStatus } from "@/actions/orders";
import { cn } from "@/components/ui";
import {
  OS_ACTIVE_STATUSES,
  OS_MAIN_STEPS,
  OS_STATUS_META,
  nextOsStatus,
  type OsStatus,
} from "@/lib/domain";
import { money } from "@/lib/format";

export function OrderStatusPanel({
  id,
  status,
  balance,
}: {
  id: number;
  status: OsStatus;
  balance: number;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const finished = status === "entregue" || status === "cancelada";
  const next = nextOsStatus(status);
  const paused = status === "aguardando_peca";

  // Passo atual no stepper. "Aguardando peça" é uma pausa dentro do passo de execução.
  const currentIdx =
    status === "cancelada"
      ? -1
      : paused
        ? OS_MAIN_STEPS.indexOf("execucao")
        : OS_MAIN_STEPS.indexOf(status);

  function change(to: OsStatus) {
    setError(null);
    startTransition(async () => {
      const res = await setOrderStatus(id, to);
      if (!res.ok) setError(res.error);
    });
  }

  function advance() {
    if (!next) return;
    if (next === "entregue" && balance > 0) {
      const ok = confirm(
        `Ainda há ${money(balance)} em aberto nesta OS. Deseja registrar a entrega mesmo assim?`,
      );
      if (!ok) return;
    }
    change(next);
  }

  return (
    <div className="card p-5 print:hidden">
      <ol className="flex items-start">
        {OS_MAIN_STEPS.map((s, i) => {
          const current = !finished && i === currentIdx;
          const state: "done" | "current" | "todo" =
            status === "entregue" || (status !== "cancelada" && i < currentIdx)
              ? "done"
              : current
                ? "current"
                : "todo";
          return (
            <li key={s} className="relative flex flex-1 flex-col items-center text-center">
              {i > 0 && (
                <span
                  className={cn(
                    "absolute right-1/2 top-4 h-0.5 w-full -translate-y-1/2",
                    state === "todo" ? "bg-line" : "bg-brand-400",
                  )}
                />
              )}
              <span
                className={cn(
                  "relative z-10 grid size-8 place-items-center rounded-full text-xs font-semibold transition-colors",
                  state === "done" && "bg-brand-500 text-white",
                  state === "current" && !paused && "bg-graphite-900 text-white ring-4 ring-brand-200",
                  state === "current" && paused && "bg-amber-500 text-white ring-4 ring-amber-200",
                  state === "todo" && "border-2 border-line bg-white text-stone-400",
                  status === "cancelada" && "opacity-50",
                )}
              >
                {state === "done" ? <Check className="size-4" /> : current && paused ? <Pause className="size-3.5" /> : i + 1}
              </span>
              <span
                className={cn(
                  "mt-2 text-xs font-medium",
                  state === "todo" ? "text-stone-400" : "text-ink",
                )}
              >
                {s === "execucao" && paused ? "Aguard. peça" : OS_STATUS_META[s].short}
              </span>
            </li>
          );
        })}
      </ol>

      <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-line pt-4">
        {finished ? (
          <p className="text-sm text-muted">
            {status === "entregue"
              ? "Veículo entregue. O pós-atendimento foi agendado automaticamente."
              : "Esta ordem de serviço foi cancelada."}
          </p>
        ) : (
          <>
            {next && (
              <button type="button" onClick={advance} disabled={pending} className="btn btn-primary">
                {pending ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : next === "entregue" ? (
                  <PackageCheck className="size-4" />
                ) : null}
                {next === "entregue" ? "Registrar entrega" : `Avançar para ${OS_STATUS_META[next].label}`}
                {next !== "entregue" && !pending && <ArrowRight className="size-4" />}
              </button>
            )}
            <label className="flex items-center gap-2 text-sm text-muted">
              <span className="sr-only sm:not-sr-only">Alterar para</span>
              <select
                className="input !w-auto"
                value=""
                disabled={pending}
                onChange={(e) => e.target.value && change(e.target.value as OsStatus)}
              >
                <option value="">Escolher status…</option>
                {OS_ACTIVE_STATUSES.filter((s) => s !== status).map((s) => (
                  <option key={s} value={s}>
                    {OS_STATUS_META[s].label}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              disabled={pending}
              className="btn btn-ghost ml-auto hover:!text-rose-600"
              onClick={() => {
                if (confirm("Cancelar esta ordem de serviço? O estoque baixado será restituído.")) change("cancelada");
              }}
            >
              <XCircle className="size-4" />
              Cancelar OS
            </button>
          </>
        )}
      </div>
      {!finished && (
        <p className="mt-2 text-xs text-muted">{OS_STATUS_META[status].hint}.</p>
      )}
      {error && (
        <p className="mt-3 flex items-center gap-2 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700 ring-1 ring-inset ring-rose-200">
          <AlertCircle className="size-4 shrink-0" />
          {error}
        </p>
      )}
    </div>
  );
}
