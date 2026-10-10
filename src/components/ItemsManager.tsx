"use client";

import { useState, useTransition } from "react";
import { AlertCircle, Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { addItem, removeItem, setDiscount } from "@/actions/orders";
import { Badge, cn } from "@/components/ui";
import { ITEM_TYPE_LABEL, type ItemType } from "@/lib/domain";
import { centsToInput, fmtQty, money, parseMoney } from "@/lib/format";
import type { FormCatalogItem } from "@/components/DocumentForm";

type Item = {
  id: number;
  type: ItemType;
  description: string;
  unit?: string;
  quantity: number;
  unitPrice: number;
};

export function ItemsManager({
  kind,
  parentId,
  items,
  catalog,
  discount,
  editable,
}: {
  kind: "quote" | "os";
  parentId: number;
  items: Item[];
  catalog: FormCatalogItem[];
  discount: number;
  editable: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [editingDiscount, setEditingDiscount] = useState(false);
  const [discountMode, setDiscountMode] = useState<"brl" | "pct">("brl");
  const [discountInput, setDiscountInput] = useState(centsToInput(discount));

  const [form, setForm] = useState<{
    catalogItemId: number | null;
    type: ItemType;
    description: string;
    unit: string;
    quantity: string;
    price: string;
  }>({
    catalogItemId: null,
    type: "servico",
    description: "",
    unit: "un",
    quantity: "1",
    price: "",
  });

  const partsSubtotal = items
    .filter((i) => i.type === "peca")
    .reduce((s, i) => s + Math.round(i.quantity * i.unitPrice), 0);
  const servicesSubtotal = items
    .filter((i) => i.type === "servico")
    .reduce((s, i) => s + Math.round(i.quantity * i.unitPrice), 0);
  const subtotal = partsSubtotal + servicesSubtotal;
  const total = subtotal - discount;

  function run(fn: () => Promise<{ ok: boolean; error?: string }>, after?: () => void) {
    setError(null);
    startTransition(async () => {
      const res = await fn();
      if (!res.ok) return setError(res.error ?? "Não foi possível concluir a ação.");
      after?.();
    });
  }

  function pickCatalog(id: number | null) {
    if (!id) return;
    const hit = catalog.find((c) => c.id === id);
    if (!hit) return;
    setForm({
      catalogItemId: hit.id,
      type: hit.type,
      description: hit.name,
      unit: hit.unit || (hit.type === "servico" ? "h" : "un"),
      quantity: "1",
      price: centsToInput(hit.price),
    });
  }

  function submit() {
    const desc = form.description.trim();
    if (!desc) return setError("Informe a descrição do item.");
    const priceCents = parseMoney(form.price);
    const qty = Math.max(0.01, Number(form.quantity.replace(",", ".")) || 1);

    run(
      () =>
        addItem(kind, parentId, {
          catalogItemId: form.catalogItemId,
          type: form.type,
          description: desc,
          unit: form.unit.trim() || "un",
          quantity: qty,
          unitPrice: priceCents,
        }),
      () => {
        setAdding(false);
        setForm({
          catalogItemId: null,
          type: "servico",
          description: "",
          unit: "un",
          quantity: "1",
          price: "",
        });
      },
    );
  }

  return (
    <div>
      {items.length === 0 ? (
        <div className="px-5 py-10 text-center text-sm text-muted">
          Nenhum item lançado ainda.
          {editable && " Adicione serviços e peças após o diagnóstico."}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="tbl min-w-[560px]">
            <thead>
              <tr>
                <th>Descrição</th>
                <th className="w-24">Tipo</th>
                <th className="w-24 text-center">Qtd.</th>
                <th className="w-28 text-right">Unitário</th>
                <th className="w-28 text-right">Subtotal</th>
                {editable && <th className="w-10" />}
              </tr>
            </thead>
            <tbody>
              {items.map((i) => (
                <tr key={i.id}>
                  <td className="font-medium">{i.description}</td>
                  <td>
                    <Badge tone={i.type === "peca" ? "orange" : "sky"}>{ITEM_TYPE_LABEL[i.type]}</Badge>
                  </td>
                  <td className="text-center tabular-nums">
                    {fmtQty(i.quantity)}{" "}
                    <span className="text-[10px] text-muted font-mono uppercase">
                      {i.unit || (i.type === "servico" ? "h" : "un")}
                    </span>
                  </td>
                  <td className="text-right tabular-nums text-muted">{money(i.unitPrice)}</td>
                  <td className="text-right font-medium tabular-nums font-mono">
                    {money(Math.round(i.quantity * i.unitPrice))}
                  </td>
                  {editable && (
                    <td>
                      <button
                        type="button"
                        disabled={pending}
                        onClick={() => {
                          if (confirm(`Remover "${i.description}" deste registro?`)) {
                            run(() => removeItem(kind, i.id));
                          }
                        }}
                        className="btn btn-ghost !p-1.5 hover:!text-rose-600"
                        aria-label={`Remover ${i.description}`}
                        title="Remover item"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editable && (
        <div className="border-t border-line bg-stone-50/50 px-5 py-4">
          {!adding ? (
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setAdding(true)}>
              <Plus className="size-3.5" />
              Adicionar item
            </button>
          ) : (
            <div className="space-y-3">
              <div className="grid gap-3 md:grid-cols-12">
                <select
                  className="input md:col-span-12"
                  value={form.catalogItemId ?? ""}
                  onChange={(e) => pickCatalog(e.target.value ? Number(e.target.value) : null)}
                  aria-label="Item do catálogo"
                >
                  <option value="">Item avulso (preencha abaixo) ou escolha do catálogo…</option>
                  <optgroup label="Serviços">
                    {catalog
                      .filter((c) => c.type === "servico")
                      .map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} — {money(c.price)} ({c.unit || "un"})
                        </option>
                      ))}
                  </optgroup>
                  <optgroup label="Peças">
                    {catalog
                      .filter((c) => c.type === "peca")
                      .map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} — {money(c.price)} ({c.stock} em estoque · {c.unit || "un"})
                        </option>
                      ))}
                  </optgroup>
                </select>
                <input
                  className="input md:col-span-4"
                  placeholder="Descrição do serviço ou peça"
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                />
                <select
                  className="input md:col-span-2"
                  value={form.type}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      type: e.target.value as ItemType,
                      unit: e.target.value === "servico" ? "h" : "un",
                    }))
                  }
                >
                  <option value="servico">Serviço</option>
                  <option value="peca">Peça</option>
                </select>
                <div className="md:col-span-3 grid grid-cols-2 gap-2">
                  <input
                    className="input text-center"
                    type="number"
                    step="any"
                    min="0.01"
                    placeholder="Qtd."
                    value={form.quantity}
                    onChange={(e) => setForm((f) => ({ ...f, quantity: e.target.value }))}
                    aria-label="Quantidade"
                  />
                  <input
                    className="input text-center uppercase font-mono text-xs"
                    placeholder="Unid. (un, h, L)"
                    value={form.unit}
                    onChange={(e) => setForm((f) => ({ ...f, unit: e.target.value }))}
                    aria-label="Unidade de medida"
                  />
                </div>
                <input
                  className="input md:col-span-3 text-right"
                  inputMode="decimal"
                  placeholder="Valor unit. (0,00)"
                  value={form.price}
                  onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
                />
              </div>
              <div className="flex gap-2">
                <button type="button" className="btn btn-primary btn-sm" disabled={pending} onClick={submit}>
                  {pending && <Loader2 className="size-3.5 animate-spin" />}
                  Lançar item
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
        <p className="mx-5 mb-3 flex items-center gap-2 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700 ring-1 ring-inset ring-rose-200">
          <AlertCircle className="size-4 shrink-0" />
          {error}
        </p>
      )}

      <div className="flex justify-end border-t border-line px-5 py-4">
        <dl className="w-full max-w-sm space-y-2 text-sm">
          <div className="flex justify-between text-stone-600">
            <dt className="text-muted">Peças & Insumos</dt>
            <dd className="tabular-nums font-mono">{money(partsSubtotal)}</dd>
          </div>
          <div className="flex justify-between text-stone-600">
            <dt className="text-muted">Mão de Obra / Serviços</dt>
            <dd className="tabular-nums font-mono">{money(servicesSubtotal)}</dd>
          </div>
          <div className="flex justify-between border-t border-line/60 pt-2 font-medium">
            <dt className="text-stone-700">Subtotal Bruto</dt>
            <dd className="tabular-nums font-mono">{money(subtotal)}</dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="flex items-center gap-1.5 text-muted">
              Desconto Comercial
              {editable && !editingDiscount && (
                <button
                  type="button"
                  className="rounded p-0.5 text-stone-400 hover:bg-stone-100 hover:text-ink print:hidden"
                  onClick={() => {
                    setDiscountMode("brl");
                    setDiscountInput(centsToInput(discount));
                    setEditingDiscount(true);
                  }}
                  aria-label="Editar desconto"
                >
                  <Pencil className="size-3" />
                </button>
              )}
            </dt>
            <dd className="tabular-nums text-rose-600 font-mono">
              {editingDiscount ? (
                <div className="flex items-center gap-1.5">
                  <div className="flex items-center gap-0.5 bg-stone-100 p-0.5 rounded-lg text-[10px]">
                    <button
                      type="button"
                      onClick={() => {
                        setDiscountMode("brl");
                        setDiscountInput(centsToInput(discount));
                      }}
                      className={cn(
                        "px-1.5 py-0.5 rounded font-bold transition-all",
                        discountMode === "brl" ? "bg-white text-ink shadow-2xs" : "text-muted hover:text-ink",
                      )}
                    >
                      R$
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDiscountMode("pct");
                        const currentPct =
                          subtotal > 0 && discount > 0 ? ((discount / subtotal) * 100).toFixed(1).replace(".", ",") : "5";
                        setDiscountInput(currentPct);
                      }}
                      className={cn(
                        "px-1.5 py-0.5 rounded font-bold transition-all",
                        discountMode === "pct" ? "bg-white text-ink shadow-2xs" : "text-muted hover:text-ink",
                      )}
                    >
                      %
                    </button>
                  </div>
                  <input
                    className="input !w-20 !py-1 text-right text-xs"
                    inputMode="decimal"
                    placeholder={discountMode === "brl" ? "0,00" : "10"}
                    value={discountInput}
                    onChange={(e) => setDiscountInput(e.target.value)}
                    autoFocus
                  />
                  <button
                    type="button"
                    className="btn btn-primary btn-sm !py-1"
                    disabled={pending}
                    onClick={() => {
                      let finalCents = 0;
                      if (discountMode === "pct") {
                        const pctVal = Number(discountInput.replace(",", ".")) || 0;
                        finalCents = Math.round(subtotal * (pctVal / 100));
                      } else {
                        finalCents = parseMoney(discountInput);
                      }
                      run(
                        () => setDiscount(kind, parentId, finalCents),
                        () => setEditingDiscount(false),
                      );
                    }}
                  >
                    OK
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm !py-1"
                    onClick={() => setEditingDiscount(false)}
                  >
                    ✕
                  </button>
                </div>
              ) : discount > 0 ? (
                <>
                  − {money(discount)}
                  {subtotal > 0 && (
                    <span className="text-xs font-normal text-rose-500 ml-1">
                      ({((discount / subtotal) * 100).toFixed(1).replace(".", ",")}%)
                    </span>
                  )}
                </>
              ) : (
                <>R$ 0,00</>
              )}
            </dd>
          </div>
          <div className="flex items-baseline justify-between border-t-2 border-stone-800 pt-3">
            <dt className="font-bold text-ink">Total Líquido</dt>
            <dd className="text-xl font-extrabold tracking-tight tabular-nums text-ink font-mono">{money(total)}</dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
