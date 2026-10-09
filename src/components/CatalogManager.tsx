"use client";

import { useState, useTransition } from "react";
import { Loader2, Minus, Pencil, Plus } from "lucide-react";
import { adjustStock, saveCatalogItem } from "@/actions/registry";
import { Modal } from "@/components/Modal";
import { Badge, Field, cn } from "@/components/ui";
import { ITEM_TYPE_LABEL, type ItemType } from "@/lib/domain";
import { centsToInput, money, parseMoney, pct } from "@/lib/format";

export type CatalogRow = {
  id: number;
  type: ItemType;
  name: string;
  sku: string;
  unit: string;
  price: number;
  cost: number;
  stock: number;
  minStock: number;
  active: boolean;
};

export function CatalogItemModal({
  open,
  onClose,
  item,
}: {
  open: boolean;
  onClose: () => void;
  item?: CatalogRow;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [f, setF] = useState(() => ({
    type: item?.type ?? ("peca" as ItemType),
    name: item?.name ?? "",
    sku: item?.sku ?? "",
    unit: item?.unit ?? "un",
    price: item ? centsToInput(item.price) : "",
    cost: item ? centsToInput(item.cost) : "",
    stock: String(item?.stock ?? 0),
    minStock: String(item?.minStock ?? 0),
    active: item?.active ?? true,
  }));
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setF((p) => ({ ...p, [k]: e.target.value }));

  const price = parseMoney(f.price);
  const cost = parseMoney(f.cost);
  const margin = price > 0 ? ((price - cost) / price) * 100 : 0;

  function save() {
    setError(null);
    startTransition(async () => {
      const res = await saveCatalogItem(item?.id ?? null, {
        type: f.type,
        name: f.name,
        sku: f.sku,
        unit: f.unit,
        price,
        cost,
        stock: Number(f.stock) || 0,
        minStock: Number(f.minStock) || 0,
        active: f.active,
      });
      if (!res.ok) return setError(res.error);
      onClose();
    });
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={item ? "Editar item" : "Novo item do catálogo"}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancelar
          </button>
          <button type="button" className="btn btn-primary" disabled={pending} onClick={save}>
            {pending && <Loader2 className="size-4 animate-spin" />}
            Salvar
          </button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Tipo">
          <select className="input" value={f.type} onChange={set("type")}>
            <option value="peca">Peça (controla estoque)</option>
            <option value="servico">Serviço (mão de obra)</option>
          </select>
        </Field>
        <Field label="Código / SKU">
          <input className="input" value={f.sku} onChange={set("sku")} />
        </Field>
        <Field label="Nome *" className="sm:col-span-2">
          <input className="input" value={f.name} onChange={set("name")} autoFocus />
        </Field>
        <Field label="Preço de venda (R$)">
          <input className="input" inputMode="decimal" value={f.price} onChange={set("price")} />
        </Field>
        <Field label="Custo (R$)" hint={price > 0 ? `Margem de ${pct(margin)}` : undefined}>
          <input className="input" inputMode="decimal" value={f.cost} onChange={set("cost")} />
        </Field>
        {f.type === "peca" && (
          <>
            <Field label="Estoque atual">
              <input className="input" type="number" min={0} value={f.stock} onChange={set("stock")} />
            </Field>
            <Field label="Estoque mínimo" hint="Abaixo disso o item aparece como estoque baixo.">
              <input className="input" type="number" min={0} value={f.minStock} onChange={set("minStock")} />
            </Field>
            <Field label="Unidade">
              <input className="input" maxLength={10} value={f.unit} onChange={set("unit")} />
            </Field>
          </>
        )}
        <label className="flex items-center gap-2.5 self-end pb-2 text-sm">
          <input
            type="checkbox"
            className="size-4 accent-brand-500"
            checked={f.active}
            onChange={(e) => setF((p) => ({ ...p, active: e.target.checked }))}
          />
          Item ativo (disponível nos orçamentos)
        </label>
      </div>
      {error && <p className="mt-4 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700 ring-1 ring-inset ring-rose-200">{error}</p>}
    </Modal>
  );
}

export function NewCatalogItemButton() {
  const [open, setOpen] = useState(false);
  const [version, setVersion] = useState(0);
  return (
    <>
      <button
        type="button"
        className="btn btn-primary"
        onClick={() => {
          setVersion((v) => v + 1);
          setOpen(true);
        }}
      >
        <Plus className="size-4" />
        Novo item
      </button>
      <CatalogItemModal key={version} open={open} onClose={() => setOpen(false)} />
    </>
  );
}

function StockAdjuster({ item }: { item: CatalogRow }) {
  const [pending, startTransition] = useTransition();
  const adjust = (d: number) => startTransition(async () => void (await adjustStock(item.id, d)));
  return (
    <div className="inline-flex items-center rounded-lg border border-line bg-white">
      <button
        type="button"
        disabled={pending || item.stock <= 0}
        onClick={() => adjust(-1)}
        className="grid size-7 place-items-center rounded-l-lg text-muted hover:bg-stone-100 hover:text-ink disabled:opacity-40"
        aria-label={`Diminuir estoque de ${item.name}`}
      >
        <Minus className="size-3.5" />
      </button>
      <span className="min-w-9 px-1 text-center text-sm font-semibold tabular-nums">{item.stock}</span>
      <button
        type="button"
        disabled={pending}
        onClick={() => adjust(1)}
        className="grid size-7 place-items-center rounded-r-lg text-muted hover:bg-stone-100 hover:text-ink"
        aria-label={`Aumentar estoque de ${item.name}`}
      >
        <Plus className="size-3.5" />
      </button>
    </div>
  );
}

export function CatalogTable({ items }: { items: CatalogRow[] }) {
  const [editing, setEditing] = useState<CatalogRow | null>(null);

  return (
    <>
      <div className="overflow-x-auto">
        <table className="tbl">
          <thead>
            <tr>
              <th>Item</th>
              <th>Tipo</th>
              <th className="text-right">Preço</th>
              <th className="text-right">Custo</th>
              <th className="text-right">Margem</th>
              <th className="text-center">Estoque</th>
              <th>Situação</th>
              <th className="w-10" />
            </tr>
          </thead>
          <tbody>
            {items.map((i) => {
              const margin = i.price > 0 ? ((i.price - i.cost) / i.price) * 100 : 0;
              const isPart = i.type === "peca";
              const out = isPart && i.stock <= 0;
              const low = isPart && !out && i.stock <= i.minStock;
              return (
                <tr key={i.id} className={cn("row-hover", !i.active && "opacity-55")}>
                  <td>
                    <p className="font-medium">{i.name}</p>
                    <p className="text-xs text-muted">{i.sku || "Sem código"}</p>
                  </td>
                  <td>
                    <Badge tone={isPart ? "orange" : "sky"}>{ITEM_TYPE_LABEL[i.type]}</Badge>
                  </td>
                  <td className="text-right font-medium tabular-nums">{money(i.price)}</td>
                  <td className="text-right tabular-nums text-muted">{money(i.cost)}</td>
                  <td className="text-right tabular-nums text-muted">{pct(margin)}</td>
                  <td className="text-center">
                    {isPart ? (
                      <div className="flex flex-col items-center gap-0.5">
                        <StockAdjuster item={i} />
                        <span className="text-[11px] text-muted">mín. {i.minStock}</span>
                      </div>
                    ) : (
                      <span className="text-muted">—</span>
                    )}
                  </td>
                  <td>
                    {!i.active ? (
                      <Badge tone="slate">Inativo</Badge>
                    ) : out ? (
                      <Badge tone="rose" dot>
                        Sem estoque
                      </Badge>
                    ) : low ? (
                      <Badge tone="amber" dot>
                        Estoque baixo
                      </Badge>
                    ) : (
                      <Badge tone="emerald" dot>
                        {isPart ? "Em estoque" : "Disponível"}
                      </Badge>
                    )}
                  </td>
                  <td>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => setEditing(i)}
                      aria-label={`Editar ${i.name}`}
                    >
                      <Pencil className="size-3.5" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {editing && <CatalogItemModal key={editing.id} open onClose={() => setEditing(null)} item={editing} />}
    </>
  );
}
