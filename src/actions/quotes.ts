"use server";

import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  quoteItems,
  quotes,
  vehicles,
  workOrderEvents,
  workOrderItems,
  workOrders,
} from "@/db/schema";
import { addDays, fromDateInput, quoteNumber } from "@/lib/format";
import {
  fail,
  parseCents,
  refreshAll,
  resolveItems,
  toInt,
  type ActionResult,
  type ItemInput,
} from "@/lib/server-utils";
import { getSession } from "@/lib/auth";

export async function createQuote(input: {
  customerId: number;
  vehicleId: number;
  complaint: string;
  notes: string;
  discount: number;
  validUntil: string;
  items: ItemInput[];
}): Promise<ActionResult<{ id: number }>> {
  const session = await getSession();
  const workshopId = session?.workshop.id ?? 1;

  const customerId = toInt(input.customerId);
  const vehicleId = toInt(input.vehicleId);
  if (!customerId) return fail("Selecione o cliente.");
  if (!vehicleId) return fail("Selecione o veículo.");

  const [veh] = await db
    .select({ id: vehicles.id })
    .from(vehicles)
    .where(and(eq(vehicles.id, vehicleId), eq(vehicles.customerId, customerId)));
  if (!veh) return fail("O veículo não pertence ao cliente selecionado.");

  const items = await resolveItems(input.items);
  if (items.length === 0) return fail("Adicione ao menos um item ao orçamento.");

  const subtotal = items.reduce((s, i) => s + Math.round(i.quantity * i.unitPrice), 0);
  const discount = Math.min(Math.max(0, parseCents(input.discount)), subtotal);

  const id = await db.transaction(async (tx) => {
    const [q] = await tx
      .insert(quotes)
      .values({
        workshopId,
        customerId,
        vehicleId,
        publicToken: crypto.randomUUID(),
        status: "rascunho",
        complaint: String(input.complaint ?? "").trim().slice(0, 1000),
        notes: String(input.notes ?? "").trim().slice(0, 2000),
        discount,
        validUntil: fromDateInput(input.validUntil) ?? addDays(new Date(), 7),
        createdAt: new Date(),
      })
      .returning({ id: quotes.id });
    await tx.insert(quoteItems).values(items.map((i) => ({ ...i, quoteId: q.id })));
    return q.id;
  });

  refreshAll();
  return { ok: true, id };
}

export async function setQuoteStatus(
  id: number,
  status: "rascunho" | "enviado" | "aprovado" | "recusado",
): Promise<ActionResult> {
  const [q] = await db.select().from(quotes).where(eq(quotes.id, id));
  if (!q) return fail("Orçamento não encontrado.");
  if (q.status === "convertido") return fail("Este orçamento já foi convertido em Ordem de Serviço.");
  if (q.status === status) return { ok: true };

  // 1. Validação centralizada da máquina de estados
  const allowedTransitions: Record<string, string[]> = {
    rascunho: ["enviado", "recusado"],
    enviado: ["aprovado", "recusado", "rascunho"],
    aprovado: ["enviado"], // para converter em OS, usa-se convertQuoteToOrder
    recusado: ["rascunho", "enviado"],
    convertido: [],
  };

  const allowed = allowedTransitions[q.status] ?? [];
  if (!allowed.includes(status)) {
    return fail(`Transição inválida: não é permitido alterar status de "${q.status}" para "${status}".`);
  }

  // 2. Validação de regras para avançar status
  if (status === "enviado" || status === "aprovado") {
    const items = await db.select({ id: quoteItems.id }).from(quoteItems).where(eq(quoteItems.quoteId, id));
    if (items.length === 0) {
      return fail("Adicione ao menos um item ou serviço antes de enviar ou aprovar a proposta.");
    }
  }

  // 3. Validação de vencimento na aprovação
  if (status === "aprovado") {
    if (q.validUntil && new Date(q.validUntil).getTime() < Date.now()) {
      return fail("Este orçamento está com a validade expirada. Renove a validade antes de aprovar.");
    }
  }

  const now = new Date();
  await db
    .update(quotes)
    .set({
      status,
      sentAt: status === "enviado" ? (q.sentAt ?? now) : status === "rascunho" ? null : q.sentAt,
      approvedAt: status === "aprovado" ? now : null,
    })
    .where(eq(quotes.id, id));
  refreshAll();
  return { ok: true };
}

export async function reopenQuoteForReview(id: number): Promise<ActionResult> {
  const [q] = await db.select().from(quotes).where(eq(quotes.id, id));
  if (!q) return fail("Orçamento não encontrado.");
  if (q.status === "convertido") return fail("Orçamentos já convertidos em OS não podem ser editados.");

  await db
    .update(quotes)
    .set({
      status: "rascunho",
      approvedAt: null,
    })
    .where(eq(quotes.id, id));
  refreshAll();
  return { ok: true };
}

export async function markQuoteSent(id: number): Promise<ActionResult> {
  const [q] = await db.select().from(quotes).where(eq(quotes.id, id));
  if (!q) return fail("Orçamento não encontrado.");
  if (q.status === "convertido") return fail("Este orçamento já virou uma OS.");
  
  const items = await db.select({ id: quoteItems.id }).from(quoteItems).where(eq(quoteItems.quoteId, id));
  if (items.length === 0) {
    return fail("Adicione ao menos um serviço ou peça antes de marcar como enviado.");
  }

  if (q.status === "rascunho") {
    await db.update(quotes).set({ status: "enviado", sentAt: new Date() }).where(eq(quotes.id, id));
    refreshAll();
  }
  return { ok: true };
}

export async function renewQuote(id: number, days = 7): Promise<ActionResult> {
  const [q] = await db.select().from(quotes).where(eq(quotes.id, id));
  if (!q) return fail("Orçamento não encontrado.");
  if (q.status === "convertido") return fail("Este orçamento já virou uma OS.");
  await db
    .update(quotes)
    .set({ validUntil: addDays(new Date(), Math.max(1, toInt(days, 7))) })
    .where(eq(quotes.id, id));
  refreshAll();
  return { ok: true };
}

export async function deleteQuote(id: number): Promise<ActionResult> {
  const [q] = await db.select().from(quotes).where(eq(quotes.id, id));
  if (!q) return fail("Orçamento não encontrado.");
  if (q.status === "convertido") return fail("Orçamentos convertidos em OS não podem ser excluídos.");
  await db.delete(quotes).where(eq(quotes.id, id));
  refreshAll();
  return { ok: true };
}

export async function convertQuoteToOrder(
  id: number,
  input: { mechanicId: number | null; promisedAt: string; mileageIn: number },
): Promise<ActionResult<{ id: number }>> {
  const [q] = await db.select().from(quotes).where(eq(quotes.id, id));
  if (!q) return fail("Orçamento não encontrado.");
  if (q.status !== "aprovado") return fail("Só é possível gerar OS a partir de orçamentos aprovados.");

  const items = await db.select().from(quoteItems).where(eq(quoteItems.quoteId, id));
  const now = new Date();

  const osId = await db.transaction(async (tx) => {
    const [os] = await tx
      .insert(workOrders)
      .values({
        workshopId: q.workshopId,
        quoteId: q.id,
        customerId: q.customerId,
        vehicleId: q.vehicleId,
        mechanicId: input.mechanicId ? toInt(input.mechanicId) : null,
        publicToken: crypto.randomUUID(),
        status: "aguardando",
        complaint: q.complaint,
        notes: q.notes,
        mileageIn: Math.max(0, toInt(input.mileageIn)),
        discount: q.discount,
        openedAt: now,
        promisedAt: fromDateInput(input.promisedAt),
      })
      .returning({ id: workOrders.id });

    if (items.length) {
      await tx.insert(workOrderItems).values(
        items.map((i) => ({
          workOrderId: os.id,
          catalogItemId: i.catalogItemId,
          type: i.type,
          description: i.description,
          quantity: i.quantity,
          unitPrice: i.unitPrice,
          unitCost: i.unitCost,
        })),
      );
    }
    await tx.insert(workOrderEvents).values({
      workOrderId: os.id,
      kind: "status",
      message: `OS aberta a partir do orçamento ${quoteNumber(q.id)} (aprovado pelo cliente)`,
      createdAt: now,
    });
    await tx.update(quotes).set({ status: "convertido" }).where(eq(quotes.id, id));
    return os.id;
  });

  refreshAll();
  return { ok: true, id: osId };
}
