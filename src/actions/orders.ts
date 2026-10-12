"use server";

import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  catalogItems,
  followups,
  payments,
  quoteItems,
  quotes,
  vehicles,
  workOrderEvents,
  workOrderItems,
  workOrders,
  workOrderAttachments,
  workshopSettings,
} from "@/db/schema";
import {
  OS_STATUSES,
  OS_STATUS_META,
  PAYMENT_METHODS,
  PAYMENT_METHOD_LABEL,
  type ItemType,
  type OsStatus,
  type PaymentMethod,
} from "@/lib/domain";
import { addDays, fromDateInput, money } from "@/lib/format";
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

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

/* ------------------------------- Criação de OS ---------------------------- */

export async function createWorkOrder(input: {
  customerId: number;
  vehicleId: number;
  mechanicId: number | null;
  complaint: string;
  notes: string;
  discount: number;
  promisedAt: string;
  mileageIn: number;
  fuelLevel?: string;
  checklist?: string;
  items: ItemInput[];
}): Promise<ActionResult<{ id: number }>> {
  const session = await getSession();
  const workshopId = session?.workshop.id ?? 1;

  const customerId = toInt(input.customerId);
  const vehicleId = toInt(input.vehicleId);
  if (!customerId) return fail("Selecione o cliente.");
  if (!vehicleId) return fail("Selecione o veículo.");

  const [veh] = await db
    .select({ id: vehicles.id, mileage: vehicles.mileage })
    .from(vehicles)
    .where(and(eq(vehicles.id, vehicleId), eq(vehicles.customerId, customerId)));
  if (!veh) return fail("O veículo não pertence ao cliente selecionado.");

  const items = await resolveItems(input.items);
  const subtotal = items.reduce((s, i) => s + Math.round(i.quantity * i.unitPrice), 0);
  const discount = Math.min(Math.max(0, parseCents(input.discount)), subtotal);
  const now = new Date();
  const mileageIn = Math.max(0, toInt(input.mileageIn)) || veh.mileage;

  const id = await db.transaction(async (tx) => {
    const [os] = await tx
      .insert(workOrders)
      .values({
        workshopId,
        customerId,
        vehicleId,
        mechanicId: input.mechanicId ? toInt(input.mechanicId) : null,
        publicToken: crypto.randomUUID(),
        status: "aguardando",
        complaint: String(input.complaint ?? "").trim().slice(0, 1000),
        notes: String(input.notes ?? "").trim().slice(0, 2000),
        mileageIn,
        fuelLevel: String(input.fuelLevel ?? "").trim(),
        checklist: String(input.checklist ?? "").trim(),
        discount,
        openedAt: now,
        promisedAt: fromDateInput(input.promisedAt),
      })
      .returning({ id: workOrders.id });
    if (items.length) {
      await tx.insert(workOrderItems).values(items.map((i) => ({ ...i, workOrderId: os.id })));
    }
    await tx.insert(workOrderEvents).values({
      workOrderId: os.id,
      kind: "status",
      message: "OS aberta — veículo recebido na oficina",
      createdAt: now,
    });
    if (mileageIn > veh.mileage) {
      await tx.update(vehicles).set({ mileage: mileageIn }).where(eq(vehicles.id, vehicleId));
    }
    return os.id;
  });

  refreshAll();
  return { ok: true, id };
}

/* -------------------------------- Estoque --------------------------------- */

async function checkAndDeductStock(tx: Tx, orderId: number, direction: 1 | -1): Promise<{ ok: boolean; error?: string }> {
  const parts = await tx
    .select({
      id: workOrderItems.id,
      catalogItemId: workOrderItems.catalogItemId,
      description: workOrderItems.description,
      quantity: workOrderItems.quantity,
    })
    .from(workOrderItems)
    .where(and(eq(workOrderItems.workOrderId, orderId), eq(workOrderItems.type, "peca")));

  if (direction === 1) {
    // 1. Validar disponibilidade de todas as peças antes de aplicar baixa
    const shortages: string[] = [];
    for (const p of parts) {
      if (!p.catalogItemId) continue;
      const [cat] = await tx
        .select({ id: catalogItems.id, name: catalogItems.name, stock: catalogItems.stock })
        .from(catalogItems)
        .where(eq(catalogItems.id, p.catalogItemId));
      if (cat && cat.stock < p.quantity) {
        shortages.push(`"${cat.name}" (saldo: ${cat.stock}, necessário: ${p.quantity})`);
      }
    }
    if (shortages.length > 0) {
      return {
        ok: false,
        error: `Estoque insuficiente para concluir o serviço: ${shortages.join("; ")}. Ajuste o estoque ou altere os itens da OS.`,
      };
    }
  }

  // 2. Aplicar baixa ou estorno atômico
  for (const p of parts) {
    if (!p.catalogItemId) continue;
    await tx
      .update(catalogItems)
      .set({
        stock:
          direction === 1
            ? sql`${catalogItems.stock} - ${p.quantity}`
            : sql`${catalogItems.stock} + ${p.quantity}`,
      })
      .where(eq(catalogItems.id, p.catalogItemId));
  }

  return { ok: true };
}

/* ---------------------------------- Status -------------------------------- */

export async function setOrderStatus(id: number, status: OsStatus): Promise<ActionResult> {
  if (!(OS_STATUSES as readonly string[]).includes(status)) return fail("Status inválido.");
  const [os] = await db.select().from(workOrders).where(eq(workOrders.id, id));
  if (!os) return fail("OS não encontrada.");
  if (os.status === "entregue" || os.status === "cancelada") return fail("Esta OS já foi finalizada.");
  if (os.status === status) return { ok: true };

  const now = new Date();
  try {
    await db.transaction(async (tx) => {
      const patch: Partial<typeof workOrders.$inferInsert> = { status };

      if (status === "pronto") patch.readyAt = now;
      else if (status === "entregue") {
        patch.deliveredAt = now;
        if (!os.readyAt) patch.readyAt = now;
      } else if (os.readyAt) patch.readyAt = null;

      if ((status === "pronto" || status === "entregue") && !os.stockDeducted) {
        const stockRes = await checkAndDeductStock(tx, id, 1);
        if (!stockRes.ok) {
          throw new Error(stockRes.error);
        }
        patch.stockDeducted = true;
      }
      if (status === "cancelada" && os.stockDeducted) {
        await checkAndDeductStock(tx, id, -1);
        patch.stockDeducted = false;
      }

      await tx.update(workOrders).set(patch).where(eq(workOrders.id, id));

      await tx.insert(workOrderEvents).values({
        workOrderId: id,
        kind: "status",
        message:
          status === "entregue"
            ? "Veículo entregue ao cliente"
            : status === "pronto"
              ? "Serviço concluído — veículo pronto para retirada"
              : `Status alterado para ${OS_STATUS_META[status].label}`,
        createdAt: now,
      });

      if (status === "entregue") {
        const existing = await tx
          .select({ id: followups.id })
          .from(followups)
          .where(eq(followups.workOrderId, id))
          .limit(1);
        if (existing.length === 0) {
          const [wSettings] = await tx
            .select({
              sat: workshopSettings.followupDaysSatisfaction,
              war: workshopSettings.followupDaysWarranty,
              rev: workshopSettings.followupDaysReview,
            })
            .from(workshopSettings)
            .where(eq(workshopSettings.workshopId, os.workshopId))
            .limit(1);

          const daysSat = wSettings?.sat ?? 2;
          const daysWar = wSettings?.war ?? 30;
          const daysRev = wSettings?.rev ?? 180;

          const base = { workOrderId: id, customerId: os.customerId, vehicleId: os.vehicleId };
          await tx.insert(followups).values([
            { ...base, type: "satisfacao", dueAt: addDays(now, daysSat) },
            { ...base, type: "retorno", dueAt: addDays(now, daysWar) },
            { ...base, type: "revisao", dueAt: addDays(now, daysRev) },
          ]);
        }
      }
    });
  } catch (err: any) {
    return fail(err.message || "Não foi possível atualizar o status da OS.");
  }

  refreshAll();
  return { ok: true };
}

export async function updateOrderDetails(
  id: number,
  input: {
    diagnosis: string;
    notes: string;
    mechanicId: number | null;
    promisedAt: string;
    mileageIn: number;
    fuelLevel?: string;
    checklist?: string;
  },
): Promise<ActionResult> {
  const [os] = await db.select().from(workOrders).where(eq(workOrders.id, id));
  if (!os) return fail("OS não encontrada.");
  if (os.status === "cancelada") {
    return fail("Não é permitido alterar os detalhes de uma ordem de serviço cancelada.");
  }

  const updateData: Record<string, any> = {
    diagnosis: String(input.diagnosis ?? "").trim().slice(0, 3000),
    notes: String(input.notes ?? "").trim().slice(0, 3000),
    mechanicId: input.mechanicId ? toInt(input.mechanicId) : null,
    promisedAt: fromDateInput(input.promisedAt),
    mileageIn: Math.max(0, toInt(input.mileageIn)),
  };
  if (input.fuelLevel !== undefined) updateData.fuelLevel = String(input.fuelLevel).trim();
  if (input.checklist !== undefined) updateData.checklist = String(input.checklist).trim();

  await db
    .update(workOrders)
    .set(updateData)
    .where(eq(workOrders.id, id));
  refreshAll();
  return { ok: true };
}

/* ----------------------------- Itens (OS/Orçamento) ----------------------- */

type Kind = "quote" | "os";

export async function addItem(kind: Kind, parentId: number, item: ItemInput): Promise<ActionResult> {
  const [resolved] = await resolveItems([item]);
  if (!resolved) return fail("Informe a descrição do item.");

  if (kind === "quote") {
    const [q] = await db.select().from(quotes).where(eq(quotes.id, parentId));
    if (!q) return fail("Orçamento não encontrado.");
    if (q.status !== "rascunho") {
      return fail(
        q.status === "convertido"
          ? "Este orçamento já virou uma OS e não pode ser editado."
          : "Este orçamento já foi compartilhado com o cliente. Reabra para revisão antes de alterar itens.",
      );
    }
    await db.insert(quoteItems).values({ ...resolved, quoteId: parentId });
  } else {
    const [os] = await db.select().from(workOrders).where(eq(workOrders.id, parentId));
    if (!os) return fail("OS não encontrada.");
    if (os.status === "entregue" || os.status === "cancelada") return fail("Esta OS não pode mais ser editada.");

    // Se o estoque desta OS já foi baixado e estamos adicionando uma nova peça, validar saldo disponível
    if (os.stockDeducted && resolved.type === "peca" && resolved.catalogItemId) {
      const [cat] = await db
        .select({ id: catalogItems.id, name: catalogItems.name, stock: catalogItems.stock })
        .from(catalogItems)
        .where(eq(catalogItems.id, resolved.catalogItemId));
      if (cat && cat.stock < resolved.quantity) {
        return fail(`Estoque insuficiente para "${cat.name}": saldo disponível ${cat.stock}, solicitado ${resolved.quantity}.`);
      }
    }

    await db.transaction(async (tx) => {
      await tx.insert(workOrderItems).values({ ...resolved, workOrderId: parentId });
      if (os.stockDeducted && resolved.type === "peca" && resolved.catalogItemId) {
        await tx
          .update(catalogItems)
          .set({ stock: sql`${catalogItems.stock} - ${resolved.quantity}` })
          .where(eq(catalogItems.id, resolved.catalogItemId));
      }
      await tx.insert(workOrderEvents).values({
        workOrderId: parentId,
        kind: "item",
        message: `Item adicionado: ${resolved.quantity}× ${resolved.description}`,
        createdAt: new Date(),
      });
    });
  }
  refreshAll();
  return { ok: true };
}

export async function removeItem(kind: Kind, itemId: number): Promise<ActionResult> {
  if (kind === "quote") {
    const [it] = await db.select().from(quoteItems).where(eq(quoteItems.id, itemId));
    if (!it) return fail("Item não encontrado.");
    const [q] = await db.select().from(quotes).where(eq(quotes.id, it.quoteId));
    if (!q || q.status !== "rascunho") {
      return fail("Este orçamento já foi enviado ou aprovado. Reabra para revisão antes de remover itens.");
    }
    await db.delete(quoteItems).where(eq(quoteItems.id, itemId));
  } else {
    const [it] = await db.select().from(workOrderItems).where(eq(workOrderItems.id, itemId));
    if (!it) return fail("Item não encontrado.");
    const [os] = await db.select().from(workOrders).where(eq(workOrders.id, it.workOrderId));
    if (!os || os.status === "entregue" || os.status === "cancelada") return fail("Esta OS não pode mais ser editada.");
    await db.transaction(async (tx) => {
      await tx.delete(workOrderItems).where(eq(workOrderItems.id, itemId));
      if (os.stockDeducted && it.type === ("peca" satisfies ItemType) && it.catalogItemId) {
        await tx
          .update(catalogItems)
          .set({ stock: sql`${catalogItems.stock} + ${it.quantity}` })
          .where(eq(catalogItems.id, it.catalogItemId));
      }
      await tx.insert(workOrderEvents).values({
        workOrderId: os.id,
        kind: "item",
        message: `Item removido: ${it.quantity}× ${it.description}`,
        createdAt: new Date(),
      });
    });
  }
  refreshAll();
  return { ok: true };
}

export async function setDiscount(kind: Kind, parentId: number, cents: number): Promise<ActionResult> {
  const value = Math.max(0, parseCents(cents));
  if (kind === "quote") {
    const [q] = await db.select().from(quotes).where(eq(quotes.id, parentId));
    if (!q) return fail("Orçamento não encontrado.");
    if (q.status !== "rascunho") {
      return fail("O desconto deste orçamento não pode ser alterado após o envio. Reabra para revisão.");
    }
    const items = await db.select().from(quoteItems).where(eq(quoteItems.quoteId, parentId));
    const subtotal = items.reduce((s, i) => s + i.quantity * i.unitPrice, 0);
    await db.update(quotes).set({ discount: Math.min(value, subtotal) }).where(eq(quotes.id, parentId));
  } else {
    const [os] = await db.select().from(workOrders).where(eq(workOrders.id, parentId));
    if (!os) return fail("OS não encontrada.");
    if (os.status === "entregue" || os.status === "cancelada") {
      return fail("Não é permitido alterar descontos de uma OS finalizada ou cancelada.");
    }
    const items = await db.select().from(workOrderItems).where(eq(workOrderItems.workOrderId, parentId));
    const subtotal = items.reduce((s, i) => s + i.quantity * i.unitPrice, 0);
    await db.update(workOrders).set({ discount: Math.min(value, subtotal) }).where(eq(workOrders.id, parentId));
  }
  refreshAll();
  return { ok: true };
}

/* -------------------------------- Pagamentos ------------------------------ */

export async function addPayment(
  orderId: number,
  input: { amount: number; method: PaymentMethod },
): Promise<ActionResult> {
  const amount = parseCents(input.amount);
  if (amount <= 0) return fail("Informe um valor válido.");
  if (!(PAYMENT_METHODS as readonly string[]).includes(input.method)) return fail("Forma de pagamento inválida.");

  const [os] = await db.select().from(workOrders).where(eq(workOrders.id, orderId));
  if (!os) return fail("OS não encontrada.");
  if (os.status === "cancelada") return fail("OS cancelada não recebe pagamentos.");

  const [items, pays] = await Promise.all([
    db.select().from(workOrderItems).where(eq(workOrderItems.workOrderId, orderId)),
    db.select().from(payments).where(eq(payments.workOrderId, orderId)),
  ]);
  const total = items.reduce((s, i) => s + i.quantity * i.unitPrice, 0) - os.discount;
  const paid = pays.reduce((s, p) => s + p.amount, 0);
  if (amount > total - paid) return fail(`O valor excede o saldo em aberto (${money(Math.max(total - paid, 0))}).`);

  const now = new Date();
  await db.transaction(async (tx) => {
    await tx.insert(payments).values({ workOrderId: orderId, amount, method: input.method, paidAt: now });
    await tx.insert(workOrderEvents).values({
      workOrderId: orderId,
      kind: "payment",
      message: `Pagamento de ${money(amount)} recebido (${PAYMENT_METHOD_LABEL[input.method]})`,
      createdAt: now,
    });
  });
  refreshAll();
  return { ok: true };
}

export async function deletePayment(paymentId: number): Promise<ActionResult> {
  const [p] = await db.select().from(payments).where(eq(payments.id, paymentId));
  if (!p) return fail("Pagamento não encontrado.");
  await db.transaction(async (tx) => {
    await tx.delete(payments).where(eq(payments.id, paymentId));
    await tx.insert(workOrderEvents).values({
      workOrderId: p.workOrderId,
      kind: "payment",
      message: `Pagamento de ${money(p.amount)} estornado`,
      createdAt: new Date(),
    });
  });
  refreshAll();
  return { ok: true };
}

/* ------------------------------- Assinatura de Entrada -------------------- */

export async function signOrderIntake(
  orderId: number,
  signerName: string,
  signatureBase64?: string,
): Promise<ActionResult<{ signedAt: string; signatureUrl?: string }>> {
  try {
    const [order] = await db
      .select({
        id: workOrders.id,
        workshopId: workOrders.workshopId,
        checklist: workOrders.checklist,
      })
      .from(workOrders)
      .where(eq(workOrders.id, orderId))
      .limit(1);

    if (!order) return fail("Ordem de serviço não encontrada.");

    const cleanName = String(signerName ?? "").trim().slice(0, 100) || "Cliente";
    const now = new Date();
    let uploadedSignatureUrl: string | undefined = undefined;

    if (signatureBase64 && signatureBase64.startsWith("data:image/")) {
      try {
        const { isStorageConfigured, uploadBase64ToStorage } = await import("@/lib/storage");
        if (isStorageConfigured()) {
          const key = `workshops/${order.workshopId}/signatures/intake-os-${order.id}-${Date.now()}.png`;
          const uploadRes = await uploadBase64ToStorage(key, signatureBase64, "assinatura");
          uploadedSignatureUrl = uploadRes.url;

          await db.insert(workOrderAttachments).values({
            workshopId: order.workshopId,
            workOrderId: order.id,
            fileUrl: uploadRes.url,
            fileName: `assinatura_entrada_os_${order.id}.png`,
            fileKey: key,
            fileType: "image/png",
            fileSize: Math.round((signatureBase64.length * 3) / 4),
            category: "assinatura",
          });
        }
      } catch (uploadErr) {
        console.warn("[drivem] Falha ao enviar assinatura de entrada para Supabase Storage:", uploadErr);
      }
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let parsedChecklist: Record<string, any> = {};
    try {
      if (order.checklist) parsedChecklist = JSON.parse(order.checklist);
    } catch {
      parsedChecklist = { notes: order.checklist };
    }

    parsedChecklist.intakeSignature = {
      signedBy: cleanName,
      signedAt: now.toISOString(),
      signatureUrl: uploadedSignatureUrl ?? null,
    };

    await db
      .update(workOrders)
      .set({ checklist: JSON.stringify(parsedChecklist) })
      .where(eq(workOrders.id, order.id));

    await db.insert(workOrderEvents).values({
      workOrderId: order.id,
      kind: "info",
      message: `Assinatura de entrada e autorização de vistoria confirmada por: ${cleanName}.${uploadedSignatureUrl ? " Comprovante digital arquivado no Supabase Storage." : ""}`,
      createdAt: now,
    });

    refreshAll();
    return { ok: true, signedAt: now.toISOString(), signatureUrl: uploadedSignatureUrl };
  } catch (error) {
    console.error("[mecora] Erro ao registrar assinatura de entrada:", error);
    return fail("Não foi possível registrar a assinatura de entrada.");
  }
}

