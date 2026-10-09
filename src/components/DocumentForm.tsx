"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Loader2, Plus, Trash2, UserPlus } from "lucide-react";
import { createQuote } from "@/actions/quotes";
import { createWorkOrder } from "@/actions/orders";
import { quickCreateCustomer } from "@/actions/registry";
import { Modal } from "@/components/Modal";
import { Card, Field, cn } from "@/components/ui";
import { ITEM_TYPE_LABEL, type ItemType } from "@/lib/domain";
import { centsToInput, money, parseMoney } from "@/lib/format";

export type FormVehicle = {
  id: number;
  customerId: number;
  plate: string;
  brand: string;
  model: string;
  year: number | null;
  mileage: number;
};
export type FormCustomer = { id: number; name: string; phone: string; vehicles: FormVehicle[] };
export type FormMechanic = { id: number; name: string; specialty: string };
export type FormCatalogItem = {
  id: number;
  type: ItemType;
  name: string;
  price: number;
  cost: number;
  stock: number;
};

type Row = {
  key: string;
  catalogItemId: number | null;
  type: ItemType;
  description: string;
  quantity: number;
  price: string;
};

let rowSeq = 0;
const newKey = () => `r${++rowSeq}`;

export function DocumentForm({
  mode,
  customers: initialCustomers,
  mechanics,
  catalog,
  defaults,
}: {
  mode: "orcamento" | "os";
  customers: FormCustomer[];
  mechanics: FormMechanic[];
  catalog: FormCatalogItem[];
  defaults: {
    customerId?: number;
    vehicleId?: number;
    validUntil: string;
    promisedAt: string;
  };
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const [customers, setCustomers] = useState(initialCustomers);
  const initialCustomer = initialCustomers.find((c) => c.id === defaults.customerId);
  const [customerId, setCustomerId] = useState<number | "">(initialCustomer?.id ?? "");
  const [vehicleId, setVehicleId] = useState<number | "">(
    initialCustomer
      ? (initialCustomer.vehicles.find((v) => v.id === defaults.vehicleId)?.id ??
          (initialCustomer.vehicles.length === 1 ? initialCustomer.vehicles[0].id : ""))
      : "",
  );
  const [complaint, setComplaint] = useState("");
  const [notes, setNotes] = useState("");
  const [rows, setRows] = useState<Row[]>([]);
  const [discount, setDiscount] = useState("");
  const [validUntil, setValidUntil] = useState(defaults.validUntil);
  const [promisedAt, setPromisedAt] = useState(defaults.promisedAt);
  const [mechanicId, setMechanicId] = useState<number | "">("");
  const [mileage, setMileage] = useState(() => {
    const v = initialCustomer?.vehicles.find((x) => x.id === defaults.vehicleId);
    return v ? String(v.mileage) : "";
  });
  const [fuelLevel, setFuelLevel] = useState("1/2");
  const [checklist, setChecklist] = useState<Record<string, boolean>>({
    estepe: true,
    macaco: true,
    chaveRoda: true,
    documento: true,
    pertencesPessoais: false,
    riscosAmassados: false,
    arCondicionadoOk: true,
    luzesOk: true,
  });

  const [quickOpen, setQuickOpen] = useState(false);

  const customer = customers.find((c) => c.id === customerId);
  const vehicle = customer?.vehicles.find((v) => v.id === vehicleId);

  const subtotal = useMemo(
    () => rows.reduce((s, r) => s + r.quantity * parseMoney(r.price), 0),
    [rows],
  );
  const discountCents = Math.min(parseMoney(discount), subtotal);
  const total = subtotal - discountCents;

  function pickCustomer(id: number | "") {
    setCustomerId(id);
    const c = customers.find((x) => x.id === id);
    if (c && c.vehicles.length === 1) {
      setVehicleId(c.vehicles[0].id);
      setMileage(String(c.vehicles[0].mileage || ""));
    } else {
      setVehicleId("");
      setMileage("");
    }
  }

  function pickVehicle(id: number | "") {
    setVehicleId(id);
    const v = customer?.vehicles.find((x) => x.id === id);
    if (v) setMileage(String(v.mileage || ""));
  }

  function addFromCatalog(id: number) {
    const item = catalog.find((c) => c.id === id);
    if (!item) return;
    setRows((prev) => {
      const existing = prev.find((r) => r.catalogItemId === id);
      if (existing) return prev.map((r) => (r === existing ? { ...r, quantity: r.quantity + 1 } : r));
      return [
        ...prev,
        {
          key: newKey(),
          catalogItemId: item.id,
          type: item.type,
          description: item.name,
          quantity: 1,
          price: centsToInput(item.price),
        },
      ];
    });
  }

  const addBlank = () =>
    setRows((prev) => [
      ...prev,
      { key: newKey(), catalogItemId: null, type: "servico", description: "", quantity: 1, price: "" },
    ]);

  const patchRow = (key: string, patch: Partial<Row>) =>
    setRows((prev) => prev.map((r) => (r.key === key ? { ...r, ...patch } : r)));

  function submit() {
    setError(null);
    if (!customerId) return setError("Selecione o cliente.");
    if (!vehicleId) return setError("Selecione o veículo.");
    const items = rows
      .filter((r) => r.description.trim())
      .map((r) => ({
        catalogItemId: r.catalogItemId,
        type: r.type,
        description: r.description,
        quantity: r.quantity,
        unitPrice: parseMoney(r.price),
      }));
    if (mode === "orcamento" && items.length === 0) return setError("Adicione ao menos um item ao orçamento.");

    startTransition(async () => {
      if (mode === "orcamento") {
        const res = await createQuote({
          customerId: Number(customerId),
          vehicleId: Number(vehicleId),
          complaint,
          notes,
          discount: discountCents,
          validUntil,
          items,
        });
        if (!res.ok) return setError(res.error);
        router.push(`/orcamentos/${res.id}`);
      } else {
        const res = await createWorkOrder({
          customerId: Number(customerId),
          vehicleId: Number(vehicleId),
          mechanicId: mechanicId ? Number(mechanicId) : null,
          complaint,
          notes,
          discount: discountCents,
          promisedAt,
          mileageIn: Number(mileage) || 0,
          fuelLevel,
          checklist: JSON.stringify(checklist),
          items,
        });
        if (!res.ok) return setError(res.error);
        router.push(`/ordens/${res.id}`);
      }
    });
  }

  const parts = catalog.filter((c) => c.type === "peca");
  const services = catalog.filter((c) => c.type === "servico");

  return (
    <div className="grid items-start gap-5 xl:grid-cols-[1fr_22rem]">
      <div className="space-y-5">
        <Card
          title="Cliente e veículo"
          action={
            <button type="button" onClick={() => setQuickOpen(true)} className="btn btn-secondary btn-sm">
              <UserPlus className="size-3.5" />
              Cadastro rápido
            </button>
          }
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Cliente *">
              <select
                className="input"
                value={customerId}
                onChange={(e) => pickCustomer(e.target.value ? Number(e.target.value) : "")}
              >
                <option value="">Selecione o cliente…</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Veículo *">
              <select
                className="input"
                value={vehicleId}
                disabled={!customer}
                onChange={(e) => pickVehicle(e.target.value ? Number(e.target.value) : "")}
              >
                <option value="">{customer ? "Selecione o veículo…" : "Escolha o cliente primeiro"}</option>
                {customer?.vehicles.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.plate} · {v.brand} {v.model}
                    {v.year ? ` ${v.year}` : ""}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          {customer && customer.vehicles.length === 0 && (
            <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800 ring-1 ring-inset ring-amber-200">
              Este cliente ainda não tem veículos. Use o &quot;Cadastro rápido&quot; ou cadastre em Clientes e veículos.
            </p>
          )}
          <div className="mt-4">
            <Field label="Queixa do cliente / serviço solicitado">
              <textarea
                className="input min-h-20 resize-y"
                placeholder="Ex.: barulho na suspensão dianteira ao passar em lombadas…"
                value={complaint}
                onChange={(e) => setComplaint(e.target.value)}
              />
            </Field>
          </div>
        </Card>

        {mode === "os" && (
          <Card
            title="Checklist de entrada do veículo"
            description="Inspeção e conferência de itens no ato do recebimento para garantia e segurança."
          >
            <div className="space-y-4">
              <Field label="Nível de combustível">
                <div className="grid grid-cols-5 gap-2">
                  {["Reserva", "1/4", "1/2", "3/4", "Cheio"].map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setFuelLevel(lvl)}
                      className={cn(
                        "rounded-lg border py-2 text-xs font-semibold transition-all",
                        fuelLevel === lvl
                          ? "border-brand-500 bg-brand-50 text-brand-700 ring-2 ring-brand-500/20"
                          : "border-line bg-white text-muted hover:border-stone-300",
                      )}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </Field>

              <div className="border-t border-line/70 pt-3">
                <p className="mb-2.5 text-xs font-medium text-ink">Itens conferidos na chegada:</p>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 text-xs">
                  {[
                    { key: "estepe", label: "Estepe" },
                    { key: "macaco", label: "Macaco" },
                    { key: "chaveRoda", label: "Chave de roda" },
                    { key: "documento", label: "Doc. no veículo" },
                    { key: "arCondicionadoOk", label: "Ar gelando" },
                    { key: "luzesOk", label: "Faróis/Lanternas" },
                    { key: "riscosAmassados", label: "Avarias/Riscos" },
                    { key: "pertencesPessoais", label: "Pertences deixados" },
                  ].map((item) => (
                    <label
                      key={item.key}
                      className={cn(
                        "flex items-center gap-2 rounded-lg border p-2.5 cursor-pointer select-none transition-colors",
                        checklist[item.key]
                          ? "border-emerald-200 bg-emerald-50/50 text-emerald-900 font-medium"
                          : "border-line bg-white text-muted",
                      )}
                    >
                      <input
                        type="checkbox"
                        checked={!!checklist[item.key]}
                        onChange={(e) =>
                          setChecklist((prev) => ({ ...prev, [item.key]: e.target.checked }))
                        }
                        className="rounded border-stone-300 text-brand-600 focus:ring-brand-500 size-4"
                      />
                      <span>{item.label}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </Card>
        )}

        <Card
          title="Serviços e peças"
          description={mode === "orcamento" ? "Monte o orçamento com itens do catálogo ou avulsos." : "Opcional — itens também podem ser adicionados depois, após o diagnóstico."}
        >
          <div className="flex flex-wrap items-center gap-2">
            <select
              className="input !w-auto min-w-64 flex-1 sm:flex-none"
              value=""
              onChange={(e) => {
                if (e.target.value) addFromCatalog(Number(e.target.value));
              }}
              aria-label="Adicionar item do catálogo"
            >
              <option value="">+ Adicionar do catálogo…</option>
              <optgroup label="Serviços">
                {services.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} — {money(c.price)}
                  </option>
                ))}
              </optgroup>
              <optgroup label="Peças">
                {parts.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} — {money(c.price)} ({c.stock} em estoque)
                  </option>
                ))}
              </optgroup>
            </select>
            <button type="button" onClick={addBlank} className="btn btn-secondary">
              <Plus className="size-4" />
              Item avulso
            </button>
          </div>

          {rows.length === 0 ? (
            <div className="mt-4 rounded-xl border border-dashed border-line px-4 py-8 text-center text-sm text-muted">
              Nenhum item adicionado ainda.
            </div>
          ) : (
            <div className="mt-4 overflow-x-auto rounded-xl border border-line">
              <table className="tbl min-w-[680px]">
                <thead>
                  <tr>
                    <th>Descrição</th>
                    <th className="w-28">Tipo</th>
                    <th className="w-20">Qtd.</th>
                    <th className="w-32">Valor unit.</th>
                    <th className="w-32 text-right">Subtotal</th>
                    <th className="w-10" />
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => {
                    const cat = r.catalogItemId ? catalog.find((c) => c.id === r.catalogItemId) : null;
                    const lowStock = cat && cat.type === "peca" && r.quantity > cat.stock;
                    return (
                      <tr key={r.key}>
                        <td>
                          <input
                            className="input"
                            placeholder="Descrição do item"
                            value={r.description}
                            onChange={(e) => patchRow(r.key, { description: e.target.value })}
                          />
                          {lowStock && (
                            <p className="mt-1 flex items-center gap-1 text-[11px] font-medium text-amber-700">
                              <AlertCircle className="size-3" />
                              Estoque atual: {cat.stock} un. — será necessário comprar.
                            </p>
                          )}
                        </td>
                        <td>
                          <select
                            className="input"
                            value={r.type}
                            onChange={(e) => patchRow(r.key, { type: e.target.value as ItemType })}
                          >
                            <option value="servico">{ITEM_TYPE_LABEL.servico}</option>
                            <option value="peca">{ITEM_TYPE_LABEL.peca}</option>
                          </select>
                        </td>
                        <td>
                          <input
                            className="input text-center"
                            type="number"
                            min={1}
                            value={r.quantity}
                            onChange={(e) => patchRow(r.key, { quantity: Math.max(1, Number(e.target.value) || 1) })}
                          />
                        </td>
                        <td>
                          <input
                            className="input"
                            inputMode="decimal"
                            placeholder="0,00"
                            value={r.price}
                            onChange={(e) => patchRow(r.key, { price: e.target.value })}
                          />
                        </td>
                        <td className="text-right font-medium tabular-nums">
                          {money(r.quantity * parseMoney(r.price))}
                        </td>
                        <td>
                          <button
                            type="button"
                            onClick={() => setRows((prev) => prev.filter((x) => x.key !== r.key))}
                            className="btn btn-ghost !p-1.5 hover:!text-rose-600"
                            aria-label="Remover item"
                          >
                            <Trash2 className="size-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card title="Observações">
          <textarea
            className="input min-h-20 resize-y"
            placeholder="Condições, garantia, prazos, recomendações ao cliente…"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </Card>
      </div>

      <div className="space-y-5 xl:sticky xl:top-20">
        <Card title={mode === "orcamento" ? "Resumo do orçamento" : "Resumo da OS"}>
          {vehicle && customer && (
            <div className="mb-4 rounded-xl bg-stone-50 px-3.5 py-3 text-sm">
              <p className="font-medium text-ink">{customer.name}</p>
              <p className="text-muted">
                {vehicle.brand} {vehicle.model}
                {vehicle.year ? ` ${vehicle.year}` : ""} · {vehicle.plate}
              </p>
            </div>
          )}

          <div className="space-y-4">
            {mode === "orcamento" ? (
              <Field label="Válido até">
                <input type="date" className="input" value={validUntil} onChange={(e) => setValidUntil(e.target.value)} />
              </Field>
            ) : (
              <>
                <Field label="Mecânico responsável">
                  <select
                    className="input"
                    value={mechanicId}
                    onChange={(e) => setMechanicId(e.target.value ? Number(e.target.value) : "")}
                  >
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
                    <input
                      className="input"
                      inputMode="numeric"
                      placeholder="0"
                      value={mileage}
                      onChange={(e) => setMileage(e.target.value.replace(/\D/g, ""))}
                    />
                  </Field>
                </div>
              </>
            )}
            <Field label="Desconto (R$)">
              <input
                className="input"
                inputMode="decimal"
                placeholder="0,00"
                value={discount}
                onChange={(e) => setDiscount(e.target.value)}
              />
            </Field>
          </div>

          <dl className="mt-5 space-y-2 border-t border-line pt-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted">Subtotal</dt>
              <dd className="tabular-nums">{money(subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">Desconto</dt>
              <dd className="tabular-nums text-rose-600">− {money(discountCents)}</dd>
            </div>
            <div className="flex items-baseline justify-between border-t border-line pt-3">
              <dt className="font-semibold">Total</dt>
              <dd className="text-2xl font-semibold tracking-tight tabular-nums">{money(total)}</dd>
            </div>
          </dl>

          {error && (
            <p className="mt-4 flex items-start gap-2 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700 ring-1 ring-inset ring-rose-200">
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              {error}
            </p>
          )}

          <button type="button" onClick={submit} disabled={pending} className={cn("btn btn-primary mt-5 w-full !py-2.5")}>
            {pending && <Loader2 className="size-4 animate-spin" />}
            {mode === "orcamento" ? "Salvar orçamento" : "Abrir ordem de serviço"}
          </button>
        </Card>
      </div>

      <QuickCustomerModal
        open={quickOpen}
        onClose={() => setQuickOpen(false)}
        onCreated={(c) => {
          setCustomers((prev) => [...prev, c].sort((a, b) => a.name.localeCompare(b.name)));
          setCustomerId(c.id);
          setVehicleId(c.vehicles[0].id);
          setMileage("");
          setQuickOpen(false);
        }}
      />
    </div>
  );
}

function QuickCustomerModal({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: (c: FormCustomer) => void;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [f, setF] = useState({ name: "", phone: "", plate: "", brand: "", model: "", year: "" });
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setF((p) => ({ ...p, [k]: e.target.value }));

  async function handlePlateBlur() {
    const clean = f.plate.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (clean.length < 7 || f.brand || f.model) return;
    setLookupLoading(true);
    try {
      const res = await fetch(`/api/plate-lookup?plate=${clean}`);
      const data = await res.json();
      if (data.found) {
        setF((prev) => ({
          ...prev,
          plate: data.plate || prev.plate,
          brand: data.brand || prev.brand,
          model: data.model || prev.model,
          year: data.year ? String(data.year) : prev.year,
        }));
      }
    } catch {
      // silencioso
    } finally {
      setLookupLoading(false);
    }
  }

  function save() {
    setError(null);
    startTransition(async () => {
      const res = await quickCreateCustomer({
        name: f.name,
        phone: f.phone,
        plate: f.plate,
        brand: f.brand,
        model: f.model,
        year: f.year ? Number(f.year) : null,
      });
      if (!res.ok) return setError(res.error);
      onCreated(res.customer);
      setF({ name: "", phone: "", plate: "", brand: "", model: "", year: "" });
    });
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Cadastro rápido"
      description="Cadastre o cliente e o veículo de uma só vez."
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancelar
          </button>
          <button type="button" className="btn btn-primary" onClick={save} disabled={pending}>
            {pending && <Loader2 className="size-4 animate-spin" />}
            Cadastrar e selecionar
          </button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Nome do cliente *" className="sm:col-span-2">
          <input className="input" value={f.name} onChange={set("name")} autoFocus />
        </Field>
        <Field label="Telefone / WhatsApp" className="sm:col-span-2">
          <input className="input" placeholder="(11) 90000-0000" value={f.phone} onChange={set("phone")} />
        </Field>
        <Field label={lookupLoading ? "Placa (buscando dados...)" : "Placa *"}>
          <input
            className="input uppercase font-semibold tracking-wider"
            maxLength={8}
            placeholder="ABC1D23"
            value={f.plate}
            onChange={set("plate")}
            onBlur={handlePlateBlur}
          />
        </Field>
        <Field label="Ano">
          <input className="input" inputMode="numeric" maxLength={4} placeholder="2020" value={f.year} onChange={set("year")} />
        </Field>
        <Field label="Marca *">
          <input className="input" placeholder="Fiat" value={f.brand} onChange={set("brand")} />
        </Field>
        <Field label="Modelo *">
          <input className="input" placeholder="Argo" value={f.model} onChange={set("model")} />
        </Field>
      </div>
      {error && <p className="mt-4 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700 ring-1 ring-inset ring-rose-200">{error}</p>}
    </Modal>
  );
}
