"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  Check,
  Copy,
  Loader2,
  MessageCircle,
  Pencil,
  Printer,
  RefreshCw,
  Send,
  Trash2,
  Undo2,
  Wrench,
  X,
} from "lucide-react";
import {
  convertQuoteToOrder,
  deleteQuote,
  markQuoteSent,
  renewQuote,
  reopenQuoteForReview,
  setQuoteStatus,
} from "@/actions/quotes";
import { Modal } from "@/components/Modal";
import { Field } from "@/components/ui";
import type { QuoteStatus } from "@/lib/domain";

export function PrintButton() {
  return (
    <button type="button" className="btn btn-secondary" onClick={() => window.print()}>
      <Printer className="size-4" />
      Imprimir / PDF
    </button>
  );
}

export function QuoteActions({
  id,
  publicToken,
  status,
  expired,
  whatsappHref,
  orderId,
  mechanics,
  defaultMileage,
  defaultPromised,
}: {
  id: number;
  publicToken?: string;
  status: QuoteStatus;
  expired: boolean;
  whatsappHref: string;
  orderId: number | null;
  mechanics: { id: number; name: string; specialty: string }[];
  defaultMileage: number;
  defaultPromised: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [convertOpen, setConvertOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [mechanicId, setMechanicId] = useState<number | "">("");
  const [promisedAt, setPromisedAt] = useState(defaultPromised);
  const [mileage, setMileage] = useState(defaultMileage ? String(defaultMileage) : "");

  function copyProposalLink() {
    const token = publicToken || id;
    const url = typeof window !== "undefined"
      ? `${window.location.origin}/proposta/${token}`
      : `/proposta/${token}`;
    navigator.clipboard.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 3000);
  }

  function run(fn: () => Promise<{ ok: boolean; error?: string }>, after?: () => void) {
    setError(null);
    startTransition(async () => {
      const res = await fn();
      if (!res.ok) return setError(res.error ?? "Não foi possível concluir a ação.");
      after?.();
    });
  }

  const busy = pending && <Loader2 className="size-4 animate-spin" />;

  return (
    <>
      <button
        type="button"
        onClick={copyProposalLink}
        className="btn btn-secondary text-xs sm:text-sm font-semibold"
        title="Copiar link da proposta online para o cliente aprovar no celular"
      >
        {copiedLink ? <Check className="size-4 text-emerald-600" /> : <Copy className="size-4 text-stone-500" />}
        {copiedLink ? "Link Copiado!" : "Copiar Link do Cliente"}
      </button>

      <PrintButton />

      {(status === "rascunho" || status === "enviado") && (
        <a
          href={whatsappHref}
          target="_blank"
          rel="noreferrer"
          className="btn btn-secondary"
          onClick={() => {
            if (status === "rascunho") void markQuoteSent(id);
          }}
        >
          <MessageCircle className="size-4 text-emerald-600" />
          {status === "rascunho" ? "Enviar por WhatsApp" : "Reenviar"}
        </a>
      )}

      {status === "rascunho" && (
        <button type="button" className="btn btn-secondary" disabled={pending} onClick={() => run(() => markQuoteSent(id))}>
          {busy || <Send className="size-4" />}
          Marcar como enviado
        </button>
      )}

      {status === "enviado" && expired && (
        <button type="button" className="btn btn-secondary" disabled={pending} onClick={() => run(() => renewQuote(id, 7))}>
          {busy || <RefreshCw className="size-4" />}
          Renovar validade (+7 dias)
        </button>
      )}

      {status === "enviado" && (
        <>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={pending}
            onClick={() => run(() => reopenQuoteForReview(id))}
            title="Voltar o orçamento para rascunho para permitir edição de itens e valores"
          >
            <Pencil className="size-4 text-stone-500" />
            Revisar proposta
          </button>
          <button type="button" className="btn btn-danger" disabled={pending} onClick={() => run(() => setQuoteStatus(id, "recusado"))}>
            <X className="size-4" />
            Recusado
          </button>
          <button type="button" className="btn btn-success" disabled={pending} onClick={() => run(() => setQuoteStatus(id, "aprovado"))}>
            {busy || <Check className="size-4" />}
            Cliente aprovou
          </button>
        </>
      )}

      {status === "aprovado" && (
        <>
          <button type="button" className="btn btn-ghost" disabled={pending} onClick={() => run(() => setQuoteStatus(id, "enviado"))}>
            <Undo2 className="size-4" />
            Desfazer aprovação
          </button>
          <button type="button" className="btn btn-primary" onClick={() => setConvertOpen(true)}>
            <Wrench className="size-4" />
            Gerar ordem de serviço
          </button>
        </>
      )}

      {status === "recusado" && (
        <button type="button" className="btn btn-secondary" disabled={pending} onClick={() => run(() => setQuoteStatus(id, "rascunho"))}>
          <Undo2 className="size-4" />
          Reabrir negociação
        </button>
      )}

      {status === "convertido" && orderId && (
        <Link href={`/ordens/${orderId}`} className="btn btn-primary">
          Ver ordem de serviço
          <ArrowRight className="size-4" />
        </Link>
      )}

      {status !== "convertido" && (
        <button
          type="button"
          className="btn btn-ghost hover:!text-rose-600"
          disabled={pending}
          onClick={() => {
            if (confirm("Excluir este orçamento? Esta ação não pode ser desfeita.")) {
              run(() => deleteQuote(id), () => router.push("/orcamentos"));
            }
          }}
          aria-label="Excluir orçamento"
        >
          <Trash2 className="size-4" />
        </button>
      )}

      {error && !convertOpen && (
        <p className="flex w-full items-center gap-2 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700 ring-1 ring-inset ring-rose-200">
          <AlertCircle className="size-4 shrink-0" />
          {error}
        </p>
      )}

      <Modal
        open={convertOpen}
        onClose={() => setConvertOpen(false)}
        title="Gerar ordem de serviço"
        description="O veículo chegou na oficina? Os itens do orçamento serão copiados para a OS."
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setConvertOpen(false)}>
              Cancelar
            </button>
            <button
              type="button"
              className="btn btn-primary"
              disabled={pending}
              onClick={() =>
                run(
                  async () => {
                    const res = await convertQuoteToOrder(id, {
                      mechanicId: mechanicId ? Number(mechanicId) : null,
                      promisedAt,
                      mileageIn: Number(mileage) || 0,
                    });
                    if (res.ok) router.push(`/ordens/${res.id}`);
                    return res;
                  },
                )
              }
            >
              {busy}
              Abrir OS
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label="Mecânico responsável">
            <select className="input" value={mechanicId} onChange={(e) => setMechanicId(e.target.value ? Number(e.target.value) : "")}>
              <option value="">A definir</option>
              {mechanics.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} — {m.specialty}
                </option>
              ))}
            </select>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Previsão de entrega">
              <input type="date" className="input" value={promisedAt} onChange={(e) => setPromisedAt(e.target.value)} />
            </Field>
            <Field label="Km de entrada">
              <input className="input" inputMode="numeric" value={mileage} onChange={(e) => setMileage(e.target.value.replace(/\D/g, ""))} />
            </Field>
          </div>
          {error && (
            <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700 ring-1 ring-inset ring-rose-200">{error}</p>
          )}
        </div>
      </Modal>
    </>
  );
}
