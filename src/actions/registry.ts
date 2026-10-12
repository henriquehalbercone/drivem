"use server";

import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { catalogItems, customers, followups, mechanics, vehicles } from "@/db/schema";
import { ITEM_TYPES, type ItemType } from "@/lib/domain";
import { addDays, normalizePlate } from "@/lib/format";
import { fail, refreshAll, toInt, type ActionResult } from "@/lib/server-utils";
import { getSession } from "@/lib/auth";

/* -------------------------------- Clientes -------------------------------- */

type CustomerInput = {
  name: string;
  phone: string;
  email: string;
  document: string;
  notes: string;
};

function cleanCustomer(i: CustomerInput) {
  return {
    name: String(i.name ?? "").trim().slice(0, 120),
    phone: String(i.phone ?? "").trim().slice(0, 30),
    email: String(i.email ?? "").trim().slice(0, 120),
    document: String(i.document ?? "").trim().slice(0, 30),
    notes: String(i.notes ?? "").trim().slice(0, 1000),
  };
}

export async function saveCustomer(
  id: number | null,
  input: CustomerInput,
): Promise<ActionResult<{ id: number }>> {
  const session = await getSession();
  const workshopId = session?.workshop.id ?? 1;

  const data = cleanCustomer(input);
  if (data.name.length < 2) return fail("Informe o nome do cliente.");
  if (id) {
    await db.update(customers).set(data).where(and(eq(customers.id, id), eq(customers.workshopId, workshopId)));
    refreshAll();
    return { ok: true, id };
  }
  const [c] = await db
    .insert(customers)
    .values({ ...data, workshopId, createdAt: new Date() })
    .returning({ id: customers.id });
  refreshAll();
  return { ok: true, id: c.id };
}

type VehicleInput = {
  plate: string;
  brand: string;
  model: string;
  year: number | null;
  color: string;
  mileage: number;
};

function cleanVehicle(i: VehicleInput) {
  const year = i.year ? toInt(i.year) : null;
  return {
    plate: normalizePlate(i.plate),
    brand: String(i.brand ?? "").trim().slice(0, 40),
    model: String(i.model ?? "").trim().slice(0, 60),
    year: year && year > 1950 && year < 2100 ? year : null,
    color: String(i.color ?? "").trim().slice(0, 30),
    mileage: Math.max(0, toInt(i.mileage)),
  };
}

export async function saveVehicle(
  id: number | null,
  customerId: number,
  input: VehicleInput,
): Promise<ActionResult<{ id: number }>> {
  const data = cleanVehicle(input);
  if (data.plate.length < 7) return fail("Informe uma placa válida (7 caracteres).");
  if (!data.brand || !data.model) return fail("Informe marca e modelo do veículo.");
  if (id) {
    await db.update(vehicles).set(data).where(eq(vehicles.id, id));
    refreshAll();
    return { ok: true, id };
  }
  const [v] = await db
    .insert(vehicles)
    .values({ ...data, customerId, createdAt: new Date() })
    .returning({ id: vehicles.id });
  refreshAll();
  return { ok: true, id: v.id };
}

/** Cadastro rápido (balcão): cliente + veículo em um único passo. */
export async function quickCreateCustomer(input: {
  name: string;
  phone: string;
  plate: string;
  brand: string;
  model: string;
  year: number | null;
}): Promise<
  ActionResult<{
    customer: {
      id: number;
      name: string;
      phone: string;
      vehicles: { id: number; customerId: number; plate: string; brand: string; model: string; year: number | null; mileage: number }[];
    };
  }>
> {
  const c = cleanCustomer({ name: input.name, phone: input.phone, email: "", document: "", notes: "" });
  if (c.name.length < 2) return fail("Informe o nome do cliente.");
  const v = cleanVehicle({ plate: input.plate, brand: input.brand, model: input.model, year: input.year, color: "", mileage: 0 });
  if (v.plate.length < 7) return fail("Informe uma placa válida (7 caracteres).");
  if (!v.brand || !v.model) return fail("Informe marca e modelo do veículo.");

  const session = await getSession();
  const workshopId = session?.workshop.id ?? 1;

  const result = await db.transaction(async (tx) => {
    const [cust] = await tx
      .insert(customers)
      .values({ ...c, workshopId, createdAt: new Date() })
      .returning({ id: customers.id });
    const [veh] = await tx
      .insert(vehicles)
      .values({ ...v, customerId: cust.id, createdAt: new Date() })
      .returning();
    return { cust, veh };
  });
  refreshAll();
  return {
    ok: true,
    customer: {
      id: result.cust.id,
      name: c.name,
      phone: c.phone,
      vehicles: [
        {
          id: result.veh.id,
          customerId: result.cust.id,
          plate: result.veh.plate,
          brand: result.veh.brand,
          model: result.veh.model,
          year: result.veh.year,
          mileage: result.veh.mileage,
        },
      ],
    },
  };
}

/* -------------------------------- Catálogo -------------------------------- */

export async function saveCatalogItem(
  id: number | null,
  input: {
    type: ItemType;
    name: string;
    sku: string;
    unit: string;
    price: number;
    cost: number;
    stock: number;
    minStock: number;
    active: boolean;
  },
): Promise<ActionResult> {
  const type = (ITEM_TYPES as readonly string[]).includes(input.type) ? input.type : "servico";
  const name = String(input.name ?? "").trim().slice(0, 150);
  if (name.length < 2) return fail("Informe o nome do item.");
  const data = {
    type,
    name,
    sku: String(input.sku ?? "").trim().slice(0, 30),
    unit: String(input.unit ?? "un").trim().slice(0, 10) || "un",
    price: Math.max(0, toInt(input.price)),
    cost: Math.max(0, toInt(input.cost)),
    stock: type === "peca" ? Math.max(0, toInt(input.stock)) : 0,
    minStock: type === "peca" ? Math.max(0, toInt(input.minStock)) : 0,
    active: !!input.active,
  };
  const session = await getSession();
  const workshopId = session?.workshop.id ?? 1;

  if (id) await db.update(catalogItems).set(data).where(and(eq(catalogItems.id, id), eq(catalogItems.workshopId, workshopId)));
  else await db.insert(catalogItems).values({ ...data, workshopId, createdAt: new Date() });
  refreshAll();
  return { ok: true };
}

export async function adjustStock(id: number, delta: number): Promise<ActionResult> {
  const d = toInt(delta);
  if (!d) return { ok: true };
  await db
    .update(catalogItems)
    .set({ stock: sql`greatest(${catalogItems.stock} + ${d}, 0)` })
    .where(and(eq(catalogItems.id, id), eq(catalogItems.type, "peca")));
  refreshAll();
  return { ok: true };
}

/* ------------------------------- Mecânicos -------------------------------- */

export async function saveMechanic(
  id: number | null,
  input: { name: string; specialty: string; commissionRate: number; active?: boolean },
): Promise<ActionResult<{ id: number }>> {
  const session = await getSession();
  const workshopId = session?.workshop.id ?? 1;

  const name = String(input.name ?? "").trim().slice(0, 100);
  if (name.length < 2) return fail("Informe o nome do mecânico.");
  const specialty = String(input.specialty ?? "").trim().slice(0, 100);
  const commissionRate = Math.min(100, Math.max(0, toInt(input.commissionRate, 10)));
  const active = input.active ?? true;

  if (id) {
    await db.update(mechanics).set({ name, specialty, commissionRate, active }).where(and(eq(mechanics.id, id), eq(mechanics.workshopId, workshopId)));
    refreshAll();
    return { ok: true, id };
  }
  const [m] = await db
    .insert(mechanics)
    .values({ workshopId, name, specialty, commissionRate, active })
    .returning({ id: mechanics.id });
  refreshAll();
  return { ok: true, id: m.id };
}

/* ----------------------------- Pós-atendimento ---------------------------- */

export async function completeFollowup(
  id: number,
  input: { rating: number | null; feedback: string },
): Promise<ActionResult> {
  const [f] = await db.select().from(followups).where(eq(followups.id, id));
  if (!f) return fail("Acompanhamento não encontrado.");
  let rating: number | null = null;
  if (f.type === "satisfacao") {
    if (input.rating === null || input.rating === undefined) return fail("Selecione a nota de 0 a 10 dada pelo cliente.");
    rating = Math.min(10, Math.max(0, toInt(input.rating)));
  }
  await db
    .update(followups)
    .set({
      status: "concluido",
      completedAt: new Date(),
      rating,
      feedback: String(input.feedback ?? "").trim().slice(0, 1000),
    })
    .where(eq(followups.id, id));
  refreshAll();
  return { ok: true };
}

export async function postponeFollowup(id: number, days: number): Promise<ActionResult> {
  const [f] = await db.select().from(followups).where(eq(followups.id, id));
  if (!f) return fail("Acompanhamento não encontrado.");
  const base = f.dueAt.getTime() > Date.now() ? f.dueAt : new Date();
  await db
    .update(followups)
    .set({ dueAt: addDays(base, Math.max(1, toInt(days, 2))) })
    .where(eq(followups.id, id));
  refreshAll();
  return { ok: true };
}

export async function dismissFollowup(id: number): Promise<ActionResult> {
  await db
    .update(followups)
    .set({ status: "dispensado", completedAt: new Date() })
    .where(eq(followups.id, id));
  refreshAll();
  return { ok: true };
}

/* ------------------------ Importação de Dados Excel/CSV ------------------------ */

export type ImportCustomerRow = {
  name: string;
  phone?: string;
  plate?: string;
  vehicle?: string;
  document?: string;
  notes?: string;
};

export async function importCustomersAndVehicles(
  rows: ImportCustomerRow[],
): Promise<ActionResult<{ importedCount: number; vehiclesCount: number }>> {
  if (!rows || rows.length === 0) {
    return fail("Nenhuma linha fornecida para importação.");
  }

  let importedCount = 0;
  let vehiclesCount = 0;

  for (const raw of rows) {
    const name = String(raw.name ?? "").trim().slice(0, 120);
    if (name.length < 2) continue;

    const phone = String(raw.phone ?? "").trim().slice(0, 30);
    const document = String(raw.document ?? "").trim().slice(0, 30);
    const notes = String(raw.notes ?? "").trim().slice(0, 1000);

    let custId: number;
    let existingCust: { id: number } | undefined;

    if (document.length >= 8) {
      const [found] = await db
        .select({ id: customers.id })
        .from(customers)
        .where(eq(customers.document, document))
        .limit(1);
      existingCust = found;
    }

    if (!existingCust && phone.length >= 8) {
      const [found] = await db
        .select({ id: customers.id })
        .from(customers)
        .where(eq(customers.phone, phone))
        .limit(1);
      existingCust = found;
    }

    const session = await getSession();
    const workshopId = session?.workshop.id ?? 1;

    if (existingCust) {
      custId = existingCust.id;
    } else {
      const [cust] = await db
        .insert(customers)
        .values({
          workshopId,
          name,
          phone,
          email: "",
          document,
          notes,
          createdAt: new Date(),
        })
        .returning({ id: customers.id });
      custId = cust.id;
      importedCount++;
    }

    const rawPlate = String(raw.plate ?? "").trim();
    const cleanP = normalizePlate(rawPlate);
    const rawVeh = String(raw.vehicle ?? "").trim();

    if (cleanP.length >= 7 || rawVeh.length >= 2) {
      const plate = cleanP.length >= 7 ? cleanP : `S-PLACA`;

      const [existingVeh] = await db
        .select({ id: vehicles.id })
        .from(vehicles)
        .where(and(eq(vehicles.customerId, custId), eq(vehicles.plate, plate)))
        .limit(1);

      if (!existingVeh) {
        const parts = rawVeh.split(" ").filter(Boolean);
        const brand = parts[0] || "Oficina";
        const model = parts.slice(1).join(" ") || rawVeh || "Veículo";

        await db.insert(vehicles).values({
          customerId: custId,
          plate,
          brand,
          model,
          year: null,
          color: "",
          mileage: 0,
          createdAt: new Date(),
        });

        vehiclesCount++;
      }
    }
  }

  refreshAll();
  return { ok: true, importedCount, vehiclesCount };
}
