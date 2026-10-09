"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Car, Loader2, Pencil, Plus, UserPlus } from "lucide-react";
import { saveCustomer, saveVehicle } from "@/actions/registry";
import { Modal } from "@/components/Modal";
import { Field } from "@/components/ui";

type CustomerData = {
  id: number;
  name: string;
  phone: string;
  email: string;
  document: string;
  notes: string;
};

export function CustomerModalButton({ customer }: { customer?: CustomerData }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [f, setF] = useState({
    name: customer?.name ?? "",
    phone: customer?.phone ?? "",
    email: customer?.email ?? "",
    document: customer?.document ?? "",
    notes: customer?.notes ?? "",
  });
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setF((p) => ({ ...p, [k]: e.target.value }));

  function save() {
    setError(null);
    startTransition(async () => {
      const res = await saveCustomer(customer?.id ?? null, f);
      if (!res.ok) return setError(res.error);
      setOpen(false);
      if (!customer) router.push(`/clientes/${res.id}`);
    });
  }

  return (
    <>
      {customer ? (
        <button type="button" className="btn btn-secondary" onClick={() => setOpen(true)}>
          <Pencil className="size-4" />
          Editar
        </button>
      ) : (
        <button type="button" className="btn btn-primary" onClick={() => setOpen(true)}>
          <UserPlus className="size-4" />
          Novo cliente
        </button>
      )}
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={customer ? "Editar cliente" : "Novo cliente"}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setOpen(false)}>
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
          <Field label="Nome / razão social *" className="sm:col-span-2">
            <input className="input" value={f.name} onChange={set("name")} autoFocus />
          </Field>
          <Field label="Telefone / WhatsApp">
            <input className="input" placeholder="(11) 90000-0000" value={f.phone} onChange={set("phone")} />
          </Field>
          <Field label="CPF / CNPJ">
            <input className="input" value={f.document} onChange={set("document")} />
          </Field>
          <Field label="E-mail" className="sm:col-span-2">
            <input className="input" type="email" value={f.email} onChange={set("email")} />
          </Field>
          <Field label="Observações" className="sm:col-span-2">
            <textarea className="input min-h-16 resize-y" value={f.notes} onChange={set("notes")} />
          </Field>
        </div>
        {error && <p className="mt-4 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700 ring-1 ring-inset ring-rose-200">{error}</p>}
      </Modal>
    </>
  );
}

type VehicleData = {
  id: number;
  plate: string;
  brand: string;
  model: string;
  year: number | null;
  color: string;
  mileage: number;
};

export function VehicleModalButton({ customerId, vehicle }: { customerId: number; vehicle?: VehicleData }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [f, setF] = useState({
    plate: vehicle?.plate ?? "",
    brand: vehicle?.brand ?? "",
    model: vehicle?.model ?? "",
    year: vehicle?.year ? String(vehicle.year) : "",
    color: vehicle?.color ?? "",
    mileage: vehicle?.mileage ? String(vehicle.mileage) : "",
  });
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
          color: data.color || prev.color,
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
      const res = await saveVehicle(vehicle?.id ?? null, customerId, {
        plate: f.plate,
        brand: f.brand,
        model: f.model,
        year: f.year ? Number(f.year) : null,
        color: f.color,
        mileage: Number(f.mileage) || 0,
      });
      if (!res.ok) return setError(res.error);
      setOpen(false);
      if (!vehicle) setF({ plate: "", brand: "", model: "", year: "", color: "", mileage: "" });
      router.refresh();
    });
  }

  return (
    <>
      {vehicle ? (
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setOpen(true)} aria-label="Editar veículo">
          <Pencil className="size-3.5" />
        </button>
      ) : (
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => setOpen(true)}>
          <Plus className="size-3.5" />
          <Car className="size-3.5" />
          Novo veículo
        </button>
      )}
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={vehicle ? "Editar veículo" : "Novo veículo"}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setOpen(false)}>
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
          <Field label={lookupLoading ? "Placa (buscando dados...)" : "Placa *"}>
            <input
              className="input uppercase font-semibold tracking-wider"
              maxLength={8}
              placeholder="ABC1D23"
              value={f.plate}
              onChange={set("plate")}
              onBlur={handlePlateBlur}
              autoFocus
            />
          </Field>
          <Field label="Ano">
            <input className="input" inputMode="numeric" maxLength={4} value={f.year} onChange={set("year")} />
          </Field>
          <Field label="Marca *">
            <input className="input" value={f.brand} onChange={set("brand")} />
          </Field>
          <Field label="Modelo *">
            <input className="input" value={f.model} onChange={set("model")} />
          </Field>
          <Field label="Cor">
            <input className="input" value={f.color} onChange={set("color")} />
          </Field>
          <Field label="Quilometragem">
            <input className="input" inputMode="numeric" value={f.mileage} onChange={(e) => setF((p) => ({ ...p, mileage: e.target.value.replace(/\D/g, "") }))} />
          </Field>
        </div>
        {error && <p className="mt-4 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700 ring-1 ring-inset ring-rose-200">{error}</p>}
      </Modal>
    </>
  );
}
