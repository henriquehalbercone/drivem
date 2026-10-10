"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Car,
  CheckCircle2,
  ExternalLink,
  Loader2,
  MessageCircle,
  Plus,
  Printer,
  Search,
  Sparkles,
  Trash2,
  UserCheck,
  UserPlus,
} from "lucide-react";
import { createQuote } from "@/actions/quotes";
import { createWorkOrder } from "@/actions/orders";
import { quickCreateCustomer } from "@/actions/registry";
import { Modal } from "@/components/Modal";
import { Card, Field, Plate, cn } from "@/components/ui";
import { ITEM_TYPE_LABEL, type ItemType } from "@/lib/domain";
import { centsToInput, fmtDateShort, money, orderNumber, parseMoney } from "@/lib/format";
import { formatPhone, formatPlate, useFetchVehicleByPlate } from "@/hooks/useFetchVehicleByPlate";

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
  unit?: string;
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
  unit: string;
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

  // Busca Primária por Placa
  const [plateQuery, setPlateQuery] = useState("");
  const [plateAutoMatch, setPlateAutoMatch] = useState<{
    customer: FormCustomer;
    vehicle: FormVehicle;
  } | null>(null);
  const [unregisteredPlate, setUnregisteredPlate] = useState<string | null>(null);

  const [complaint, setComplaint] = useState("");
  const [notes, setNotes] = useState("");
  const [rows, setRows] = useState<Row[]>([]);
  const [discount, setDiscount] = useState("");
  const [discountMode, setDiscountMode] = useState<"brl" | "pct">("brl");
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

  // Modal de Cadastro Rápido (4 campos essenciais)
  const [quickOpen, setQuickOpen] = useState(false);
  const [initialQuickPlate, setInitialQuickPlate] = useState("");

  // Modal de Sucesso com Disparo de WhatsApp
  const [successOrder, setSuccessOrder] = useState<{
    id: number;
    customerName: string;
    customerPhone: string;
    vehicleName: string;
    plate: string;
    complaint: string;
    promisedAt: string;
    fuelLevel: string;
    mileage: string;
    total: number;
  } | null>(null);

  const customer = customers.find((c) => c.id === customerId);
  const vehicle = customer?.vehicles.find((v) => v.id === vehicleId);

  const subtotal = useMemo(
    () => rows.reduce((s, r) => s + Math.round(r.quantity * parseMoney(r.price)), 0),
    [rows],
  );
  const discountCents = useMemo(() => {
    if (discountMode === "pct") {
      const pct = parseFloat(discount.replace(",", ".")) || 0;
      const clampedPct = Math.min(Math.max(pct, 0), 100);
      return Math.min(Math.round((subtotal * clampedPct) / 100), subtotal);
    }
    return Math.min(parseMoney(discount), subtotal);
  }, [discount, discountMode, subtotal]);
  const total = subtotal - discountCents;

  // Lógica de Busca Primária por Placa
  function handlePlateSearchChange(rawVal: string) {
    const formatted = formatPlate(rawVal);
    setPlateQuery(formatted);

    const clean = formatted.toUpperCase().replace(/[^A-Z0-9]/g, "");

    if (clean.length < 3) {
      setPlateAutoMatch(null);
      setUnregisteredPlate(null);
      return;
    }

    // Busca nas placas existentes
    let matchedC: FormCustomer | undefined;
    let matchedV: FormVehicle | undefined;

    for (const c of customers) {
      const foundVeh = c.vehicles.find(
        (v) => v.plate.toUpperCase().replace(/[^A-Z0-9]/g, "") === clean,
      );
      if (foundVeh) {
        matchedC = c;
        matchedV = foundVeh;
        break;
      }
    }

    if (matchedC && matchedV) {
      setPlateAutoMatch({ customer: matchedC, vehicle: matchedV });
      setUnregisteredPlate(null);
      setCustomerId(matchedC.id);
      setVehicleId(matchedV.id);
      if (matchedV.mileage) setMileage(String(matchedV.mileage));
    } else {
      setPlateAutoMatch(null);
      // Se tiver 7 caracteres válidos (placa completa) e não cadastrada
      if (clean.length === 7) {
        setUnregisteredPlate(clean);
      } else {
        setUnregisteredPlate(null);
      }
    }
  }

  function openQuickModalWithPlate(plate: string) {
    setInitialQuickPlate(plate);
    setQuickOpen(true);
  }

  function pickCustomer(id: number | "") {
    setCustomerId(id);
    const c = customers.find((x) => x.id === id);
    if (c && c.vehicles.length === 1) {
      setVehicleId(c.vehicles[0].id);
      setMileage(String(c.vehicles[0].mileage || ""));
      setPlateQuery(c.vehicles[0].plate);
    } else {
      setVehicleId("");
      setMileage("");
      setPlateQuery("");
    }
    setPlateAutoMatch(null);
    setUnregisteredPlate(null);
  }

  function pickVehicle(id: number | "") {
    setVehicleId(id);
    const v = customer?.vehicles.find((x) => x.id === id);
    if (v) {
      setMileage(String(v.mileage || ""));
      setPlateQuery(v.plate);
    }
    setPlateAutoMatch(null);
    setUnregisteredPlate(null);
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
          unit: item.unit || (item.type === "servico" ? "h" : "un"),
          price: centsToInput(item.price),
        },
      ];
    });
  }

  const addBlank = () =>
    setRows((prev) => [
      ...prev,
      { key: newKey(), catalogItemId: null, type: "servico", description: "", quantity: 1, unit: "h", price: "" },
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
        unit: r.unit || "un",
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

        // Disparo do Modal de Sucesso em vez de redirecionamento direto
        setSuccessOrder({
          id: res.id,
          customerName: customer?.name || "Cliente",
          customerPhone: customer?.phone || "",
          vehicleName: vehicle ? `${vehicle.brand} ${vehicle.model}` : "Veículo",
          plate: vehicle?.plate || "",
          complaint,
          promisedAt,
          fuelLevel,
          mileage,
          total,
        });
      }
    });
  }

  const parts = catalog.filter((c) => c.type === "peca");
  const services = catalog.filter((c) => c.type === "servico");

  return (
    <div className="grid items-start gap-5 xl:grid-cols-[1fr_22rem]">
      <div className="space-y-5">
        {/* CARD 1: CLIENTE E VEÍCULO COM BUSCA PRIMÁRIA POR PLACA */}
        <Card
          title="Cliente e veículo"
          description="Busque rapidamente pela placa do carro ou selecione o cliente cadastrado."
          action={
            <button
              type="button"
              onClick={() => openQuickModalWithPlate(plateQuery)}
              className="btn btn-secondary !rounded-full !px-3.5 !py-1.5 text-xs font-bold"
            >
              <UserPlus className="size-3.5 text-stone-600" />
              <span>+ Cadastro rápido</span>
            </button>
          }
        >
          {/* BUSCA PRIMÁRIA POR PLACA */}
          <div className="mb-4 rounded-2xl bg-stone-50/80 p-3.5 border border-line">
            <label className="mb-1.5 flex items-center justify-between text-xs font-bold text-ink">
              <span className="flex items-center gap-1.5">
                <Car className="size-4 text-stone-500" />
                Busca Rápida por Placa (Mercosul ou antiga)
              </span>
              <span className="text-[11px] text-muted font-normal">Auto-preenchimento instantâneo</span>
            </label>

            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-stone-400" />
              <input
                type="text"
                value={plateQuery}
                onChange={(e) => handlePlateSearchChange(e.target.value)}
                placeholder="Digite a placa (ex: RIO4F21 ou FZK-7H83)..."
                className="w-full rounded-xl border border-line bg-white pl-10 pr-24 py-2.5 text-sm font-semibold uppercase tracking-wider text-ink shadow-2xs placeholder:text-stone-400 placeholder:normal-case placeholder:tracking-normal focus:border-stone-400 focus:outline-none focus:ring-2 focus:ring-[#cbf348]/50"
              />

              {plateQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setPlateQuery("");
                    setPlateAutoMatch(null);
                    setUnregisteredPlate(null);
                  }}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md px-2 py-0.5 text-xs text-muted hover:text-ink"
                >
                  Limpar
                </button>
              )}
            </div>

            {/* FEEDBACK: Placa Encontrada e Auto-selecionada */}
            {plateAutoMatch && (
              <div className="mt-2.5 flex items-center justify-between rounded-xl bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-200">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="size-4 text-emerald-600 shrink-0" />
                  <span>
                    Identificado: <strong>{plateAutoMatch.vehicle.brand} {plateAutoMatch.vehicle.model}</strong> ({plateAutoMatch.vehicle.plate}) · Cliente: <strong>{plateAutoMatch.customer.name}</strong>
                  </span>
                </div>
              </div>
            )}

            {/* FEEDBACK: Placa Não Cadastrada -> Gatilho de Cadastro Rápido */}
            {unregisteredPlate && !plateAutoMatch && (
              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-900 ring-1 ring-amber-200">
                <span>Placa <strong>{formatPlate(unregisteredPlate)}</strong> não cadastrada no sistema.</span>
                <button
                  type="button"
                  onClick={() => openQuickModalWithPlate(unregisteredPlate)}
                  className="btn btn-primary !rounded-lg !px-3 !py-1 text-xs font-bold shadow-xs"
                >
                  <Plus className="size-3.5 stroke-[2.5]" />
                  Cadastrar veículo {formatPlate(unregisteredPlate)}
                </button>
              </div>
            )}
          </div>

          {/* Seletores Tradicionais (sincronizados) */}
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
                    {c.name} {c.phone ? `(${c.phone})` : ""}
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
                    {v.year ? ` (${v.year})` : ""}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          {customer && customer.vehicles.length === 0 && (
            <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-800 ring-1 ring-inset ring-amber-200">
              Este cliente ainda não tem veículos cadastrados. Use o &quot;+ Cadastro rápido&quot; para adicionar.
            </p>
          )}

          <div className="mt-4">
            <Field label="Queixa do cliente / serviço solicitado">
              <textarea
                className="input min-h-20 resize-y"
                placeholder="Ex.: barulho na suspensão dianteira ao passar em lombadas, freio chiando…"
                value={complaint}
                onChange={(e) => setComplaint(e.target.value)}
              />
            </Field>
          </div>
        </Card>

        {/* CARD 2: CHECKLIST DE ENTRADA (somente OS) */}
        {mode === "os" && (
          <Card
            title="Checklist de entrada do veículo"
            description="Inspeção e conferência rápida no ato do recebimento para garantia da oficina."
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
                        "rounded-xl border py-2 text-xs font-bold transition-all",
                        fuelLevel === lvl
                          ? "border-[#14151b] bg-[#14151b] text-white shadow-xs"
                          : "border-line bg-white text-muted hover:border-stone-300",
                      )}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </Field>

              <div className="border-t border-line/70 pt-3">
                <p className="mb-2.5 text-xs font-bold text-ink">Itens conferidos no pátio:</p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 text-xs">
                  {[
                    { k: "estepe", l: "Estepe no porta-malas" },
                    { k: "macaco", l: "Macaco e chave roda" },
                    { k: "chaveRoda", l: "Triângulo de sinalização" },
                    { k: "documento", l: "Documento no veículo" },
                    { k: "pertencesPessoais", l: "Sem pertences de valor" },
                    { k: "riscosAmassados", l: "Avarias pré-existentes" },
                    { k: "arCondicionadoOk", l: "Ar-condicionado gelando" },
                    { k: "luzesOk", l: "Faróis e luzes ok" },
                  ].map((item) => (
                    <label
                      key={item.k}
                      className={cn(
                        "flex cursor-pointer items-center gap-2 rounded-xl border p-2.5 transition-colors select-none font-medium",
                        checklist[item.k] ? "border-stone-400 bg-stone-50/80 text-ink" : "border-line bg-white text-muted",
                      )}
                    >
                      <input
                        type="checkbox"
                        checked={checklist[item.k] || false}
                        onChange={(e) => setChecklist((prev) => ({ ...prev, [item.k]: e.target.checked }))}
                        className="size-4 rounded text-graphite-900 focus:ring-lime-primary"
                      />
                      <span className="text-[11px] leading-tight">{item.l}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </Card>
        )}

        {/* CARD 3: ITENS, PEÇAS E SERVIÇOS */}
        <Card
          title="Peças e serviços"
          description="Lance os itens manualmente ou adicione direto do catálogo."
          action={
            <button type="button" onClick={addBlank} className="btn btn-secondary !rounded-full !px-3.5 !py-1.5 text-xs font-bold">
              <Plus className="size-3.5" />
              Linha em branco
            </button>
          }
        >
          {/* Adição rápida por catálogo */}
          <div className="mb-4 flex flex-wrap gap-2 text-xs">
            <span className="font-bold text-muted self-center">Adicionar rápido:</span>
            {services.slice(0, 4).map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => addFromCatalog(s.id)}
                className="rounded-full border border-line bg-white px-3 py-1 font-semibold text-stone-700 hover:border-stone-400 hover:bg-stone-50 transition-colors shadow-2xs"
              >
                + {s.name} ({money(s.price)})
              </button>
            ))}
          </div>

          {rows.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-stone-200 p-8 text-center text-xs text-muted">
              Nenhum item adicionado ainda. Adicione uma linha em branco ou escolha do catálogo acima.
            </div>
          ) : (
            <div className="space-y-2">
              {rows.map((r) => (
                <div key={r.key} className="flex flex-wrap items-center gap-2 rounded-2xl border border-line bg-stone-50/40 p-2.5">
                  <select
                    className="input !w-auto !py-1.5 text-xs font-semibold"
                    value={r.type}
                    onChange={(e) => {
                      const nextType = e.target.value as ItemType;
                      patchRow(r.key, {
                        type: nextType,
                        unit: r.unit === "un" && nextType === "servico" ? "h" : r.unit === "h" && nextType === "peca" ? "un" : r.unit,
                      });
                    }}
                  >
                    <option value="servico">Serviço</option>
                    <option value="peca">Peça</option>
                  </select>

                  <input
                    className="input !flex-1 min-w-44 !py-1.5 text-xs"
                    placeholder="Descrição do serviço ou peça…"
                    value={r.description}
                    onChange={(e) => patchRow(r.key, { description: e.target.value })}
                  />

                  <div className="flex items-center gap-1.5">
                    <span className="text-xs text-muted font-bold">Qtd</span>
                    <input
                      type="number"
                      step="any"
                      min="0.1"
                      className="input !w-16 !py-1.5 text-xs text-center"
                      value={r.quantity || ""}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value.replace(",", "."));
                        patchRow(r.key, { quantity: isNaN(val) ? 0 : val });
                      }}
                    />
                    <select
                      className="input !w-16 !py-1.5 text-xs font-semibold px-1"
                      value={r.unit}
                      onChange={(e) => patchRow(r.key, { unit: e.target.value })}
                    >
                      <option value="un">un</option>
                      <option value="h">h</option>
                      <option value="L">L</option>
                      <option value="jg">jg</option>
                      <option value="kit">kit</option>
                      <option value="par">par</option>
                      <option value="m">m</option>
                      <option value="kg">kg</option>
                    </select>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span className="text-xs text-muted font-bold">R$ un.</span>
                    <input
                      className="input !w-24 !py-1.5 text-xs text-right"
                      placeholder="0,00"
                      value={r.price}
                      onChange={(e) => patchRow(r.key, { price: e.target.value })}
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => setRows((prev) => prev.filter((x) => x.key !== r.key))}
                    className="grid size-8 place-items-center rounded-xl text-stone-400 hover:bg-rose-50 hover:text-rose-600 transition-colors"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* CARD 4: OBSERVAÇÕES */}
        <Card title="Observações internas e laudo">
          <textarea
            className="input min-h-20 resize-y"
            placeholder="Anotações para o mecânico, histórico prévio ou instruções de faturamento…"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </Card>
      </div>

      {/* COLUNA LATERAL: PRAZOS, RESPONSÁVEL E TOTAIS */}
      <div className="space-y-5">
        <Card title="Dados operacionais e totais">
          <div className="space-y-4">
            {mode === "os" && (
              <>
                <Field label="Mecânico responsável">
                  <select
                    className="input"
                    value={mechanicId}
                    onChange={(e) => setMechanicId(e.target.value ? Number(e.target.value) : "")}
                  >
                    <option value="">A definir / Sem mecânico</option>
                    {mechanics.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} · {m.specialty}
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

            {mode === "orcamento" && (
              <Field label="Validade do orçamento">
                <input type="date" className="input" value={validUntil} onChange={(e) => setValidUntil(e.target.value)} />
              </Field>
            )}

            <Field
              label={
                <div className="flex items-center justify-between">
                  <span>Desconto</span>
                  <div className="inline-flex rounded-lg border border-line bg-stone-100 p-0.5 text-[11px] font-bold">
                    <button
                      type="button"
                      onClick={() => setDiscountMode("brl")}
                      className={cn(
                        "rounded-md px-2 py-0.5 transition-colors",
                        discountMode === "brl" ? "bg-white text-ink shadow-2xs" : "text-muted hover:text-ink",
                      )}
                    >
                      R$
                    </button>
                    <button
                      type="button"
                      onClick={() => setDiscountMode("pct")}
                      className={cn(
                        "rounded-md px-2 py-0.5 transition-colors",
                        discountMode === "pct" ? "bg-white text-ink shadow-2xs" : "text-muted hover:text-ink",
                      )}
                    >
                      %
                    </button>
                  </div>
                </div>
              }
            >
              <div className="relative">
                <input
                  className="input pr-12"
                  inputMode="decimal"
                  placeholder={discountMode === "pct" ? "0%" : "0,00"}
                  value={discount}
                  onChange={(e) => setDiscount(e.target.value)}
                />
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-muted">
                  {discountMode === "pct" ? "%" : "BRL"}
                </span>
              </div>
              {discountMode === "pct" && subtotal > 0 && discountCents > 0 && (
                <p className="mt-1 text-[11px] font-semibold text-emerald-700">
                  Equivale a {money(discountCents)} de desconto
                </p>
              )}
              {discountMode === "brl" && subtotal > 0 && discountCents > 0 && (
                <p className="mt-1 text-[11px] font-semibold text-stone-500">
                  Equivale a {((discountCents / subtotal) * 100).toFixed(1).replace(".", ",")}% de desconto
                </p>
              )}
            </Field>
          </div>

          <dl className="mt-5 space-y-2 border-t border-line pt-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted">Subtotal</dt>
              <dd className="tabular-nums font-semibold">{money(subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">Desconto</dt>
              <dd className="tabular-nums text-rose-600 font-semibold">
                − {money(discountCents)}
                {subtotal > 0 && discountCents > 0 && (
                  <span className="ml-1 text-xs text-rose-500 font-normal">
                    ({((discountCents / subtotal) * 100).toFixed(1).replace(".", ",")}%)
                  </span>
                )}
              </dd>
            </div>
            <div className="flex items-baseline justify-between border-t border-line pt-3">
              <dt className="font-bold text-ink">Total</dt>
              <dd className="text-2xl font-extrabold tracking-tight tabular-nums text-ink">{money(total)}</dd>
            </div>
          </dl>

          {error && (
            <p className="mt-4 flex items-start gap-2 rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 ring-1 ring-inset ring-rose-200">
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              {error}
            </p>
          )}

          <button
            type="button"
            onClick={submit}
            disabled={pending}
            className={cn("btn btn-primary mt-5 w-full !py-3 !rounded-2xl font-bold shadow-md hover:shadow-lg transition-all text-sm")}
          >
            {pending && <Loader2 className="size-4 animate-spin" />}
            {mode === "orcamento" ? "Salvar orçamento" : "Abrir ordem de serviço"}
          </button>
        </Card>
      </div>

      {/* MODAL DE CADASTRO RÁPIDO (EXATAMENTE 4 CAMPOS ESSENCIAIS + CONSULTA AUTOMÁTICA) */}
      {quickOpen && (
        <QuickCustomerModal
          open={quickOpen}
          initialPlate={initialQuickPlate}
          onClose={() => setQuickOpen(false)}
          onCreated={(c) => {
            setCustomers((prev) => [...prev, c].sort((a, b) => a.name.localeCompare(b.name)));
            setCustomerId(c.id);
            setVehicleId(c.vehicles[0].id);
            setPlateQuery(c.vehicles[0].plate);
            setMileage("");
            setQuickOpen(false);
            setPlateAutoMatch({ customer: c, vehicle: c.vehicles[0] });
            setUnregisteredPlate(null);
          }}
        />
      )}

      {/* MODAL DE SUCESSO COM DISPARO RÁPIDO PARA WHATSAPP */}
      {successOrder && (
        <OrderSuccessModal
          order={successOrder}
          onClose={() => router.push(`/ordens/${successOrder.id}`)}
        />
      )}
    </div>
  );
}

/**
 * MODAL DE CADASTRO RÁPIDO (EXATAMENTE 4 CAMPOS ESSENCIAIS)
 * 1. Placa do Veículo (input mascarado + auto-lookup API)
 * 2. Modelo/Marca do Carro
 * 3. Nome do Cliente
 * 4. WhatsApp do Cliente (input mascarado)
 */
function QuickCustomerModal({
  open,
  initialPlate = "",
  onClose,
  onCreated,
}: {
  open: boolean;
  initialPlate?: string;
  onClose: () => void;
  onCreated: (c: FormCustomer) => void;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const [plate, setPlate] = useState(() => formatPlate(initialPlate));
  const [vehicleModel, setVehicleModel] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [whatsapp, setWhatsapp] = useState("");

  const { lookup, loading: lookupLoading, data: apiData } = useFetchVehicleByPlate();

  useEffect(() => {
    const clean = initialPlate.toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (clean.length === 7) {
      lookup(clean).then((res) => {
        if (res && res.found) {
          const full = `${res.brand || ""} ${res.model || ""}`.trim();
          if (full) {
            setVehicleModel((prev) => (prev ? prev : full));
          }
        }
      });
    }
  }, [initialPlate, lookup]);

  async function handlePlateChange(val: string) {
    const formatted = formatPlate(val);
    setPlate(formatted);
    const clean = formatted.toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (clean.length === 7) {
      const res = await lookup(clean);
      if (res && res.found) {
        const full = `${res.brand || ""} ${res.model || ""}`.trim();
        if (full) setVehicleModel(full);
      }
    }
  }

  function handleSave() {
    setError(null);
    const cleanPlate = plate.toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (cleanPlate.length < 7) {
      setError("Informe uma placa válida com 7 caracteres.");
      return;
    }
    if (!vehicleModel.trim()) {
      setError("Informe o modelo ou marca do carro.");
      return;
    }
    if (!customerName.trim()) {
      setError("Informe o nome do cliente.");
      return;
    }

    // Separa marca e modelo de forma inteligente
    const parts = vehicleModel.trim().split(" ").filter(Boolean);
    const brand = apiData?.brand || parts[0] || "Oficina";
    const model = apiData?.model || (parts.length > 1 ? parts.slice(1).join(" ") : parts[0] || "Carro");

    startTransition(async () => {
      const res = await quickCreateCustomer({
        name: customerName.trim(),
        phone: whatsapp.trim(),
        plate: cleanPlate,
        brand,
        model,
        year: apiData?.year ?? null,
      });

      if (!res.ok) {
        setError(res.error);
        return;
      }

      onCreated(res.customer);
      setPlate("");
      setVehicleModel("");
      setCustomerName("");
      setWhatsapp("");
    });
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Cadastro rápido (Balcão)"
      description="Cadastre cliente e veículo em segundos sem sair da tela da OS."
      footer={
        <>
          <button type="button" className="btn btn-secondary !rounded-full" onClick={onClose} disabled={pending}>
            Cancelar
          </button>
          <button
            type="button"
            className="btn btn-primary !rounded-full !px-5 font-bold shadow-md"
            onClick={handleSave}
            disabled={pending}
          >
            {pending && <Loader2 className="size-4 animate-spin" />}
            Salvar e Continuar OS
          </button>
        </>
      }
    >
      <div className="space-y-4">
        {error && (
          <p className="flex items-center gap-2 rounded-xl bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 ring-1 ring-inset ring-rose-200">
            <AlertCircle className="size-4 shrink-0" />
            {error}
          </p>
        )}

        {/* CAMPO 1: PLACA DO VEÍCULO COM MÁSCARA E AUTO-LOOKUP */}
        <Field label={
          <span className="flex items-center justify-between">
            <span>1. Placa do Veículo *</span>
            {lookupLoading && (
              <span className="text-emerald-700 font-bold flex items-center gap-1 text-[11px]">
                <Loader2 className="size-3 animate-spin" /> Consultando dados do veículo...
              </span>
            )}
            {!lookupLoading && apiData?.found && (
              <span className="text-emerald-700 font-semibold text-[11px] flex items-center gap-1">
                <Sparkles className="size-3" /> Dados localizados via API
              </span>
            )}
          </span>
        }>
          <div className="relative">
            <input
              className="input uppercase font-bold tracking-wider !text-base"
              maxLength={8}
              placeholder="ABC1D23 ou AAA-1234"
              value={plate}
              onChange={(e) => handlePlateChange(e.target.value)}
              autoFocus
            />
          </div>
        </Field>

        {/* CAMPO 2: MODELO / MARCA DO CARRO */}
        <Field label="2. Modelo / Marca do Carro *">
          <input
            className="input"
            placeholder="Ex.: Fiat Strada 1.3 ou Toyota Corolla"
            value={vehicleModel}
            onChange={(e) => setVehicleModel(e.target.value)}
          />
          {apiData?.found && apiData.color && (
            <p className="mt-1 text-[11px] text-muted">
              Cor sugerida: {apiData.color} · Ano: {apiData.year || "N/I"}
            </p>
          )}
        </Field>

        {/* CAMPO 3: NOME DO CLIENTE */}
        <Field label="3. Nome do Cliente *">
          <input
            className="input"
            placeholder="Ex.: Carlos Eduardo Mendes"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
          />
        </Field>

        {/* CAMPO 4: WHATSAPP DO CLIENTE COM MÁSCARA */}
        <Field label="4. WhatsApp do Cliente">
          <input
            className="input"
            inputMode="tel"
            placeholder="(11) 98765-4321"
            value={whatsapp}
            onChange={(e) => setWhatsapp(formatPhone(e.target.value))}
          />
        </Field>
      </div>
    </Modal>
  );
}

/**
 * MODAL DE SUCESSO COM DISPARO RÁPIDO PARA WHATSAPP
 */
function OrderSuccessModal({
  order,
  onClose,
}: {
  order: {
    id: number;
    customerName: string;
    customerPhone: string;
    vehicleName: string;
    plate: string;
    complaint: string;
    promisedAt: string;
    fuelLevel: string;
    mileage: string;
    total: number;
  };
  onClose: () => void;
}) {
  const router = useRouter();
  const cleanPhone = order.customerPhone.replace(/\D/g, "");

  // Mensagem padronizada e profissional de comprovante de entrada
  const messageText = `Olá *${order.customerName}*! 🚗

Confirmamos a entrada do seu veículo na *Oficina Central*.

📋 *Ordem de Serviço:* #${orderNumber(order.id)}
🚘 *Veículo:* ${order.vehicleName} (Placa ${order.plate})
🔧 *Serviço/Queixa:* ${order.complaint || "Revisão geral / diagnóstico"}
⏱️ *Previsão de entrega:* ${order.promisedAt ? fmtDateShort(new Date(order.promisedAt)) : "A combinar"}
⛽ *Combustível:* ${order.fuelLevel} | *Km:* ${order.mileage || "N/I"}

Avisaremos assim que os diagnósticos e serviços avançarem. Qualquer dúvida, estamos à disposição!`;

  const waUrl = cleanPhone
    ? `https://wa.me/55${cleanPhone}?text=${encodeURIComponent(messageText)}`
    : `https://wa.me/?text=${encodeURIComponent(messageText)}`;

  function handleSendWhatsApp() {
    window.open(waUrl, "_blank");
  }

  function handlePrint() {
    window.open(`/ordens/${order.id}`, "_blank");
  }

  return (
    <Modal
      open={true}
      onClose={onClose}
      title="🎉 Ordem de Serviço Aberta com Sucesso!"
      description={`A OS ${orderNumber(order.id)} foi criada e já está no fluxo do pátio.`}
    >
      <div className="space-y-4">
        {/* Resumo do Atendimento */}
        <div className="rounded-2xl border border-line bg-stone-50/70 p-4 text-xs space-y-2">
          <div className="flex items-center justify-between pb-2 border-b border-line">
            <span className="font-bold text-ink text-sm flex items-center gap-2">
              <Plate plate={order.plate} size="sm" />
              {order.vehicleName}
            </span>
            <span className="rounded-full bg-[#14151b] text-white px-2.5 py-0.5 text-xs font-bold">
              {orderNumber(order.id)}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 text-stone-600 pt-1">
            <p><strong>Cliente:</strong> {order.customerName}</p>
            <p><strong>WhatsApp:</strong> {order.customerPhone || "Não informado"}</p>
            <p><strong>Previsão:</strong> {order.promisedAt ? fmtDateShort(new Date(order.promisedAt)) : "A definir"}</p>
            <p><strong>Combustível:</strong> {order.fuelLevel}</p>
          </div>
        </div>

        {/* Ações com Botão Destaque WhatsApp */}
        <div className="space-y-2.5 pt-2">
          <button
            type="button"
            onClick={handleSendWhatsApp}
            className="btn btn-primary w-full !py-3.5 !rounded-2xl text-sm font-extrabold flex items-center justify-center gap-2.5 shadow-md hover:shadow-lg transition-all"
          >
            <MessageCircle className="size-5 fill-current" />
            <span>📱 Enviar Comprovante de Entrada no WhatsApp</span>
          </button>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => router.push(`/ordens/${order.id}`)}
              className="btn btn-secondary !py-2.5 !rounded-xl text-xs font-bold flex items-center justify-center gap-1.5"
            >
              <span>Ver Ordem de Serviço</span>
              <ExternalLink className="size-3.5" />
            </button>

            <button
              type="button"
              onClick={handlePrint}
              className="btn btn-secondary !py-2.5 !rounded-xl text-xs font-bold flex items-center justify-center gap-1.5"
            >
              <Printer className="size-3.5" />
              <span>Imprimir OS</span>
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
