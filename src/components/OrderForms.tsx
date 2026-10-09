"use client";

import { useState, useTransition } from "react";
import { AlertCircle, Check, Loader2, Plus, Undo2 } from "lucide-react";
import { addPayment, deletePayment, updateOrderDetails } from "@/actions/orders";
import { Badge, Field, ProgressBar } from "@/components/ui";
import { PAYMENT_METHODS, PAYMENT_METHOD_LABEL, type PaymentMethod } from "@/lib/domain";
import { centsToInput, fmtDateTime, money, parseMoney } from "@/lib/format";

export function OrderDetailsForm({
  id,
  readOnly,
  mechanics,
  initial,
}: {
  id: number;
  readOnly: boolean;
  mechanics: { id: number; name: string; specialty: string }[];
  initial: {
    diagnosis: string;
    notes: string;
    mechanicId: number | null;
    promisedAt: string;
    mileageIn: number;
  };
}) {
  const [pending, startTransition] = useTransition();
  const [saved, setSaved] = useState(false);
  const [f, setF] = useState({
    diagnosis: initial.diagnosis,
    notes: initial.notes,
    mechanicId: initial.mechanicId ?? ("" as number | ""),
    promisedAt: initial.promisedAt,
    mileageIn: String(initial.mileageIn || ""),
  });

  function save() {
    setSaved(false);
    startTransition(async () => {
      const res = await updateOrderDetails(id, {
        diagnosis: f.diagnosis,
        notes: f.notes,
        mechanicId: f.mechanicId ? Number(f.mechanicId) : null,
        promisedAt: f.promisedAt,
        mileageIn: Number(f.mileageIn) || 0,
      });
      if (res.ok) setSaved(true);
    });
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Mecânico responsável">
          <select
            className="input"
            disabled={readOnly}
            value={f.mechanicId}
            onChange={(e) => {
              setSaved(false);
              setF({ ...f, mechanicId: e.target.value ? Number(e.target.value) : "" });
            }}
          >
            <option value="">A definir</option>
            {mechanics.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Previsão de entrega">
          <input
            type="date"
            className="input"
            disabled={readOnly}
            value={f.promisedAt}
            onChange={(e) => {
              setSaved(false);
              setF({ ...f, promisedAt: e.target.value });
            }}
          />
        </Field>
        <Field label="Km de entrada">
          <input
            className="input"
            inputMode="numeric"
            disabled={readOnly}
            value={f.mileageIn}
            onChange={(e) => {
              setSaved(false);
              setF({ ...f, mileageIn: e.target.value.replace(/\D/g, "") });
            }}
          />
        </Field>
      </div>
      <Field label="Diagnóstico técnico">
        <textarea
          className="input min-h-24 resize-y"
          disabled={readOnly}
          placeholder="Registre o que foi constatado na inspeção e o que será feito…"
          value={f.diagnosis}
          onChange={(e) => {
            setSaved(false);
            setF({ ...f, diagnosis: e.target.value });
          }}
        />
      </Field>
      <Field label="Observações internas">
        <textarea
          className="input min-h-16 resize-y"
          disabled={readOnly}
          value={f.notes}
          onChange={(e) => {
            setSaved(false);
            setF({ ...f, notes: e.target.value });
          }}
        />
      </Field>
      {!readOnly && (
        <div className="flex items-center gap-3 print:hidden">
          <button type="button" className="btn btn-primary" disabled={pending} onClick={save}>
            {pending && <Loader2 className="size-4 animate-spin" />}
            Salvar alterações
          </button>
          {saved && (
            <span className="flex items-center gap-1.5 text-sm font-medium text-emerald-600">
              <Check className="size-4" />
              Salvo
            </span>
          )}
        </div>
      )}
    </div>
  );
}

export function PaymentPanel({
  orderId,
  total,
  paid,
  balance,
  disabled,
  payments,
}: {
  orderId: number;
  total: number;
  paid: number;
  balance: number;
  disabled: boolean;
  payments: { id: number; amount: number; method: PaymentMethod; paidAt: Date }[];
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [amount, setAmount] = useState(centsToInput(balance));
  const [method, setMethod] = useState<PaymentMethod>("pix");

  const pctPaid = total > 0 ? (paid / total) * 100 : 0;
  const settled = total > 0 && balance === 0;

  function submit() {
    setError(null);
    startTransition(async () => {
      const res = await addPayment(orderId, { amount: parseMoney(amount), method });
      if (!res.ok) return setError(res.error);
      setAdding(false);
    });
  }

  return (
    <div>
      <div className="flex items-end justify-between">
        <div>
          <p className="text-xs text-muted">Total da OS</p>
          <p className="text-2xl font-semibold tracking-tight tabular-nums">{money(total)}</p>
        </div>
        {total === 0 ? (
          <Badge tone="slate">Sem valores</Badge>
        ) : settled ? (
          <Badge tone="emerald" dot>
            Quitada
          </Badge>
        ) : paid > 0 ? (
          <Badge tone="amber" dot>
            Parcial
          </Badge>
        ) : (
          <Badge tone="rose" dot>
            Em aberto
          </Badge>
        )}
      </div>
      <ProgressBar value={pctPaid} tone={settled ? "emerald" : "brand"} className="mt-3" />
      <div className="mt-2 flex justify-between text-xs">
        <span className="text-muted">
          Recebido <b className="text-ink tabular-nums">{money(paid)}</b>
        </span>
        <span className="text-muted">
          Saldo <b className={balance > 0 ? "text-rose-600 tabular-nums" : "text-ink tabular-nums"}>{money(balance)}</b>
        </span>
      </div>

      {payments.length > 0 && (
        <ul className="mt-4 divide-y divide-line/70 rounded-xl border border-line">
          {payments.map((p) => (
            <li key={p.id} className="flex items-center justify-between gap-2 px-3 py-2.5 text-sm">
              <div>
                <p className="font-medium tabular-nums">{money(p.amount)}</p>
                <p className="text-xs text-muted">
                  {PAYMENT_METHOD_LABEL[p.method]} · {fmtDateTime(p.paidAt)}
                </p>
              </div>
              {!disabled && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm print:hidden"
                  disabled={pending}
                  title="Estornar pagamento"
                  onClick={() => {
                    if (confirm("Estornar este pagamento?")) {
                      startTransition(async () => {
                        const res = await deletePayment(p.id);
                        if (!res.ok) setError(res.error);
                      });
                    }
                  }}
                >
                  <Undo2 className="size-3.5" />
                  Estornar
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {!disabled && balance > 0 && (
        <div className="mt-4 print:hidden">
          {!adding ? (
            <button
              type="button"
              className="btn btn-primary w-full"
              onClick={() => {
                setAmount(centsToInput(balance));
                setAdding(true);
              }}
            >
              <Plus className="size-4" />
              Registrar pagamento
            </button>
          ) : (
            <div className="space-y-3 rounded-xl bg-stone-50 p-3.5 ring-1 ring-inset ring-line">
              <div className="grid grid-cols-2 gap-3">
                <Field label="Valor (R$)">
                  <input
                    className="input"
                    inputMode="decimal"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    autoFocus
                  />
                </Field>
                <Field label="Forma">
                  <select className="input" value={method} onChange={(e) => setMethod(e.target.value as PaymentMethod)}>
                    {PAYMENT_METHODS.map((m) => (
                      <option key={m} value={m}>
                        {PAYMENT_METHOD_LABEL[m]}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>
              <div className="flex gap-2">
                <button type="button" className="btn btn-success btn-sm" disabled={pending} onClick={submit}>
                  {pending && <Loader2 className="size-3.5 animate-spin" />}
                  Confirmar recebimento
                </button>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setAdding(false)}>
                  Cancelar
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {error && (
        <p className="mt-3 flex items-start gap-2 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700 ring-1 ring-inset ring-rose-200">
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          {error}
        </p>
      )}
    </div>
  );
}
