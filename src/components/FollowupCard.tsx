"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { AlertCircle, CalendarClock, Check, Clock, FileText, Loader2, MessageCircle, Star, X } from "lucide-react";
import { completeFollowup, dismissFollowup, postponeFollowup } from "@/actions/registry";
import { Modal } from "@/components/Modal";
import { Avatar, Badge, Plate, cn } from "@/components/ui";
import { FOLLOWUP_META, ratingTone, type FollowupType } from "@/lib/domain";
import { dayDiff, fmtDateShort, orderNumber } from "@/lib/format";

export type FollowupItem = {
  id: number;
  type: FollowupType;
  dueAt: Date;
  customerId: number;
  customerName: string;
  vehicleId: number;
  vehicle: string;
  plate: string;
  workOrderId: number;
  publicToken?: string | null;
  whatsappHref: string | null;
};

export function FollowupCard({ f }: { f: FollowupItem }) {
  const [pending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState<number | null>(null);
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState<string | null>(null);

  const meta = FOLLOWUP_META[f.type];
  const diff = dayDiff(f.dueAt);
  const overdue = diff < 0;

  function complete() {
    setError(null);
    startTransition(async () => {
      const res = await completeFollowup(f.id, { rating, feedback });
      if (!res.ok) return setError(res.error);
      setOpen(false);
    });
  }

  return (
    <article className={cn("card p-4 transition-shadow hover:shadow-md", overdue && "border-l-[3px] border-l-amber-400")}>
      <div className="flex items-start gap-3">
        <Avatar name={f.customerName} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <Link href={`/clientes/${f.customerId}`} className="truncate font-semibold hover:text-brand-600">
              {f.customerName}
            </Link>
            <Badge tone={meta.tone}>{meta.label}</Badge>
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
            <span className="flex items-center gap-1.5">
              <Plate plate={f.plate} size="sm" />
              {f.vehicle}
            </span>
            <Link href={`/ordens/${f.workOrderId}`} className="hover:text-brand-600">
              {orderNumber(f.workOrderId)}
            </Link>
            <span className={cn("flex items-center gap-1", overdue && "font-semibold text-amber-700")}>
              <CalendarClock className="size-3.5" />
              {diff === 0
                ? "Previsto para hoje"
                : overdue
                  ? `Atrasado há ${Math.abs(diff)} ${Math.abs(diff) === 1 ? "dia" : "dias"}`
                  : `Previsto ${fmtDateShort(f.dueAt)}`}
            </span>
          </div>
        </div>
      </div>

      <div className="mt-3.5 flex flex-wrap items-center gap-2">
        {f.whatsappHref && (
          <a href={f.whatsappHref} target="_blank" rel="noreferrer" className="btn btn-secondary btn-sm">
            <MessageCircle className="size-3.5 text-emerald-600" />
            WhatsApp
          </a>
        )}
        {f.type === "satisfacao" && f.publicToken && (
          <Link
            href={`/avaliar/${f.publicToken}`}
            target="_blank"
            className="btn btn-secondary btn-sm"
            title="Abrir tela de avaliação do cliente"
          >
            <Star className="size-3.5 text-amber-500" />
            Tela do cliente
          </Link>
        )}
        {f.type === "revisao" && (
          <Link href={`/orcamentos/novo?customerId=${f.customerId}&vehicleId=${f.vehicleId}`} className="btn btn-secondary btn-sm">
            <FileText className="size-3.5" />
            Criar orçamento
          </Link>
        )}
        <button type="button" className="btn btn-primary btn-sm" onClick={() => setOpen(true)}>
          <Check className="size-3.5" />
          Registrar contato
        </button>
        <span className="ml-auto flex gap-1">
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            disabled={pending}
            title="Adiar 2 dias"
            onClick={() => startTransition(async () => void (await postponeFollowup(f.id, 2)))}
          >
            <Clock className="size-3.5" />
            Adiar
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm hover:!text-rose-600"
            disabled={pending}
            title="Dispensar"
            onClick={() => {
              if (confirm("Dispensar este acompanhamento?")) startTransition(async () => void (await dismissFollowup(f.id)));
            }}
          >
            <X className="size-3.5" />
          </button>
        </span>
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={meta.label}
        description={`${f.customerName} · ${f.vehicle} (${f.plate})`}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setOpen(false)}>
              Cancelar
            </button>
            <button type="button" className="btn btn-primary" disabled={pending} onClick={complete}>
              {pending && <Loader2 className="size-4 animate-spin" />}
              Concluir contato
            </button>
          </>
        }
      >
        {f.type === "satisfacao" ? (
          <div>
            <p className="label">De 0 a 10, quanto o cliente recomendaria sua oficina?</p>
            <div className="mt-2 grid grid-cols-11 gap-1">
              {Array.from({ length: 11 }, (_, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setRating(i)}
                  className={cn(
                    "aspect-square rounded-lg text-sm font-semibold tabular-nums transition-all",
                    rating === i ? cn(ratingTone(i), "scale-110 shadow-md") : "bg-stone-100 text-muted hover:bg-stone-200",
                  )}
                >
                  {i}
                </button>
              ))}
            </div>
            <div className="mt-1.5 flex justify-between text-[11px] text-muted">
              <span>Pouco provável</span>
              <span>Muito provável</span>
            </div>
          </div>
        ) : (
          <p className="text-sm text-muted">{meta.description}</p>
        )}
        <label className="mt-4 block">
          <span className="label">{f.type === "satisfacao" ? "Comentário do cliente" : "Resultado do contato"}</span>
          <textarea
            className="input min-h-24 resize-y"
            placeholder={f.type === "revisao" ? "Ex.: cliente vai agendar para o próximo mês…" : "Registre o que o cliente comentou…"}
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
          />
        </label>
        {error && (
          <p className="mt-3 flex items-center gap-2 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700 ring-1 ring-inset ring-rose-200">
            <AlertCircle className="size-4 shrink-0" />
            {error}
          </p>
        )}
      </Modal>
    </article>
  );
}
