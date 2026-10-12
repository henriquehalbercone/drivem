import { and, asc, desc, eq, gte, ilike, inArray, lt, lte, or, sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import {
  catalogItems,
  customers,
  followups,
  mechanics,
  payments,
  quoteItems,
  quotes,
  vehicles,
  workOrderAttachments,
  workOrderEvents,
  workOrderItems,
  workOrders,
  workOrderTimeEntries,
} from "@/db/schema";
import {
  OS_ACTIVE_STATUSES,
  QUOTE_STATUSES,
  type QuoteStatus,
} from "@/lib/domain";
import { brParts, dayDiff, DAY_MS } from "@/lib/format";
import { getSession } from "@/lib/auth";

/* ----------------------------- fragmentos SQL ----------------------------- */
// Importante: usar nomes de tabela literais (e não colunas interpoladas) para
// evitar ambiguidade dentro das subconsultas.

const quoteSubtotal = sql<number>`coalesce((select sum(round(qi.quantity * qi.unit_price)) from quote_items qi where qi.quote_id = quotes.id), 0)`.mapWith(
  Number,
);
const osSubtotal = sql<number>`coalesce((select sum(round(oi.quantity * oi.unit_price)) from work_order_items oi where oi.work_order_id = work_orders.id), 0)`.mapWith(
  Number,
);
const osCost = sql<number>`coalesce((select sum(round(oi.quantity * oi.unit_cost)) from work_order_items oi where oi.work_order_id = work_orders.id), 0)`.mapWith(
  Number,
);
const osPaid = sql<number>`coalesce((select sum(p.amount) from payments p where p.work_order_id = work_orders.id), 0)`.mapWith(
  Number,
);

const vehicleLabel = sql<string>`${vehicles.brand} || ' ' || ${vehicles.model}`;

function like(q: string) {
  const sanitized = q.trim().slice(0, 80).replace(/[%_]/g, "");
  return `%${sanitized}%`;
}

function idFromSearch(q: string): number | null {
  const m = q.trim().match(/^(?:orc|os)?-?\s*0*(\d+)$/i);
  return m ? Number(m[1]) : null;
}

/* -------------------------------- Orçamentos ------------------------------ */

export async function listQuotes(opts: { status?: string; q?: string } = {}) {
  const session = await getSession();
  const workshopId = session?.workshop.id ?? 0;

  const conds: SQL[] = [eq(quotes.workshopId, workshopId)];
  const now = new Date();
  if (opts.status === "expirado") {
    conds.push(eq(quotes.status, "enviado"));
    conds.push(lt(quotes.validUntil, now));
  } else if (opts.status && (QUOTE_STATUSES as readonly string[]).includes(opts.status)) {
    conds.push(eq(quotes.status, opts.status as QuoteStatus));
  }
  if (opts.q?.trim()) {
    const q = opts.q.trim();
    const id = idFromSearch(q);
    const search = or(
      ilike(customers.name, like(q)),
      ilike(vehicles.plate, like(q)),
      ilike(vehicles.model, like(q)),
      ilike(vehicles.brand, like(q)),
      id ? eq(quotes.id, id) : undefined,
    );
    if (search) conds.push(search);
  }

  const rows = await db
    .select({
      id: quotes.id,
      status: quotes.status,
      complaint: quotes.complaint,
      createdAt: quotes.createdAt,
      validUntil: quotes.validUntil,
      discount: quotes.discount,
      customerId: customers.id,
      customerName: customers.name,
      customerPhone: customers.phone,
      vehicleId: vehicles.id,
      plate: vehicles.plate,
      vehicle: vehicleLabel,
      subtotal: quoteSubtotal,
    })
    .from(quotes)
    .innerJoin(customers, eq(quotes.customerId, customers.id))
    .innerJoin(vehicles, eq(quotes.vehicleId, vehicles.id))
    .where(and(...conds))
    .orderBy(desc(quotes.createdAt))
    .limit(300);

  return rows.map((r) => ({ ...r, total: r.subtotal - r.discount }));
}

export async function getQuoteStatusCounts() {
  const session = await getSession();
  const workshopId = session?.workshop.id ?? 0;

  const rows = await db
    .select({ status: quotes.status, n: sql<number>`count(*)`.mapWith(Number) })
    .from(quotes)
    .where(eq(quotes.workshopId, workshopId))
    .groupBy(quotes.status);
  const [{ n: expired }] = await db
    .select({ n: sql<number>`count(*)`.mapWith(Number) })
    .from(quotes)
    .where(
      and(
        eq(quotes.workshopId, workshopId),
        eq(quotes.status, "enviado"),
        lt(quotes.validUntil, new Date())
      ),
    );
  const counts: Record<string, number> = { todos: 0, expirado: expired };
  for (const r of rows) {
    counts[r.status] = r.n;
    counts.todos += r.n;
  }
  return counts;
}

export async function getQuote(idOrToken: number | string) {
  const isNumeric = typeof idOrToken === "number" || /^\d+$/.test(String(idOrToken).trim());
  const whereCondition = isNumeric
    ? or(eq(quotes.id, Number(idOrToken)), eq(quotes.publicToken, String(idOrToken).trim()))
    : eq(quotes.publicToken, String(idOrToken).trim());

  const [q] = await db
    .select({
      id: quotes.id,
      publicToken: quotes.publicToken,
      status: quotes.status,
      complaint: quotes.complaint,
      notes: quotes.notes,
      discount: quotes.discount,
      validUntil: quotes.validUntil,
      sentAt: quotes.sentAt,
      approvedAt: quotes.approvedAt,
      createdAt: quotes.createdAt,
      customerId: customers.id,
      customerName: customers.name,
      customerPhone: customers.phone,
      customerEmail: customers.email,
      customerDocument: customers.document,
      vehicleId: vehicles.id,
      plate: vehicles.plate,
      brand: vehicles.brand,
      model: vehicles.model,
      year: vehicles.year,
      color: vehicles.color,
      mileage: vehicles.mileage,
    })
    .from(quotes)
    .innerJoin(customers, eq(quotes.customerId, customers.id))
    .innerJoin(vehicles, eq(quotes.vehicleId, vehicles.id))
    .where(whereCondition)
    .limit(1);
  if (!q) return null;

  const [items, orders] = await Promise.all([
    db.select().from(quoteItems).where(eq(quoteItems.quoteId, q.id)).orderBy(asc(quoteItems.id)),
    db
      .select({ id: workOrders.id, status: workOrders.status, publicToken: workOrders.publicToken })
      .from(workOrders)
      .where(eq(workOrders.quoteId, q.id))
      .limit(1),
  ]);
  const subtotal = items.reduce((s, i) => s + i.quantity * i.unitPrice, 0);
  return { ...q, items, subtotal, total: subtotal - q.discount, order: orders[0] ?? null };
}

/* ----------------------------- Ordens de serviço -------------------------- */

const osListSelect = {
  id: workOrders.id,
  status: workOrders.status,
  complaint: workOrders.complaint,
  openedAt: workOrders.openedAt,
  promisedAt: workOrders.promisedAt,
  readyAt: workOrders.readyAt,
  deliveredAt: workOrders.deliveredAt,
  discount: workOrders.discount,
  customerId: customers.id,
  customerName: customers.name,
  customerPhone: customers.phone,
  vehicleId: vehicles.id,
  plate: vehicles.plate,
  vehicle: vehicleLabel,
  mechanicId: mechanics.id,
  mechanicName: mechanics.name,
  subtotal: osSubtotal,
  paid: osPaid,
};

export type OrderRow = Awaited<ReturnType<typeof listWorkOrders>>[number];

export async function listWorkOrders(opts: { q?: string; active?: boolean; limit?: number } = {}) {
  const session = await getSession();
  const workshopId = session?.workshop.id ?? 0;

  const conds: SQL[] = [eq(workOrders.workshopId, workshopId)];
  if (opts.active) conds.push(inArray(workOrders.status, OS_ACTIVE_STATUSES));
  if (opts.q?.trim()) {
    const q = opts.q.trim();
    const id = idFromSearch(q);
    const search = or(
      ilike(customers.name, like(q)),
      ilike(vehicles.plate, like(q)),
      ilike(vehicles.model, like(q)),
      ilike(vehicles.brand, like(q)),
      ilike(workOrders.complaint, like(q)),
      id ? eq(workOrders.id, id) : undefined,
    );
    if (search) conds.push(search);
  }
  const rows = await db
    .select(osListSelect)
    .from(workOrders)
    .innerJoin(customers, eq(workOrders.customerId, customers.id))
    .innerJoin(vehicles, eq(workOrders.vehicleId, vehicles.id))
    .leftJoin(mechanics, eq(workOrders.mechanicId, mechanics.id))
    .where(and(...conds))
    .orderBy(desc(workOrders.openedAt))
    .limit(opts.limit ?? 400);
  return rows.map((r) => {
    const total = r.subtotal - r.discount;
    return { ...r, total, balance: Math.max(total - r.paid, 0) };
  });
}

export async function getWorkOrder(idOrToken: number | string) {
  const isNumeric = typeof idOrToken === "number" || /^\d+$/.test(String(idOrToken).trim());
  const whereCondition = isNumeric
    ? or(eq(workOrders.id, Number(idOrToken)), eq(workOrders.publicToken, String(idOrToken).trim()))
    : eq(workOrders.publicToken, String(idOrToken).trim());

  const [o] = await db
    .select({
      id: workOrders.id,
      publicToken: workOrders.publicToken,
      quoteId: workOrders.quoteId,
      status: workOrders.status,
      complaint: workOrders.complaint,
      diagnosis: workOrders.diagnosis,
      notes: workOrders.notes,
      mileageIn: workOrders.mileageIn,
      fuelLevel: workOrders.fuelLevel,
      checklist: workOrders.checklist,
      discount: workOrders.discount,
      signatureUrl: workOrders.signatureUrl,
      signedAt: workOrders.signedAt,
      signedBy: workOrders.signedBy,
      openedAt: workOrders.openedAt,
      promisedAt: workOrders.promisedAt,
      readyAt: workOrders.readyAt,
      deliveredAt: workOrders.deliveredAt,
      customerId: customers.id,
      customerName: customers.name,
      customerPhone: customers.phone,
      customerEmail: customers.email,
      customerDocument: customers.document,
      vehicleId: vehicles.id,
      plate: vehicles.plate,
      brand: vehicles.brand,
      model: vehicles.model,
      year: vehicles.year,
      color: vehicles.color,
      mechanicId: workOrders.mechanicId,
      mechanicName: mechanics.name,
    })
    .from(workOrders)
    .innerJoin(customers, eq(workOrders.customerId, customers.id))
    .innerJoin(vehicles, eq(workOrders.vehicleId, vehicles.id))
    .leftJoin(mechanics, eq(workOrders.mechanicId, mechanics.id))
    .where(whereCondition)
    .limit(1);
  if (!o) return null;

  const [items, events, pays, fups, atts, times] = await Promise.all([
    db.select().from(workOrderItems).where(eq(workOrderItems.workOrderId, o.id)).orderBy(asc(workOrderItems.id)),
    db.select().from(workOrderEvents).where(eq(workOrderEvents.workOrderId, o.id)).orderBy(desc(workOrderEvents.createdAt), desc(workOrderEvents.id)),
    db.select().from(payments).where(eq(payments.workOrderId, o.id)).orderBy(asc(payments.paidAt)),
    db.select().from(followups).where(eq(followups.workOrderId, o.id)).orderBy(asc(followups.dueAt)),
    db.select().from(workOrderAttachments).where(eq(workOrderAttachments.workOrderId, o.id)).orderBy(desc(workOrderAttachments.createdAt)),
    db
      .select({
        id: workOrderTimeEntries.id,
        workOrderId: workOrderTimeEntries.workOrderId,
        mechanicId: workOrderTimeEntries.mechanicId,
        mechanicName: mechanics.name,
        serviceName: workOrderTimeEntries.serviceName,
        startedAt: workOrderTimeEntries.startedAt,
        endedAt: workOrderTimeEntries.endedAt,
        durationSeconds: workOrderTimeEntries.durationSeconds,
        status: workOrderTimeEntries.status,
        notes: workOrderTimeEntries.notes,
        createdAt: workOrderTimeEntries.createdAt,
      })
      .from(workOrderTimeEntries)
      .leftJoin(mechanics, eq(workOrderTimeEntries.mechanicId, mechanics.id))
      .where(eq(workOrderTimeEntries.workOrderId, o.id))
      .orderBy(desc(workOrderTimeEntries.startedAt)),
  ]);
  const subtotal = items.reduce((s, i) => s + i.quantity * i.unitPrice, 0);
  const total = subtotal - o.discount;
  const paid = pays.reduce((s, p) => s + p.amount, 0);
  return {
    ...o,
    items,
    events,
    payments: pays,
    followups: fups,
    attachments: atts,
    timeEntries: times,
    subtotal,
    total,
    paid,
    balance: Math.max(total - paid, 0),
  };
}

export async function listCustomers(q?: string) {
  const session = await getSession();
  const workshopId = session?.workshop.id ?? 0;

  const conds: SQL[] = [eq(customers.workshopId, workshopId)];
  if (q?.trim()) {
    conds.push(
      or(
        ilike(customers.name, like(q.trim())),
        ilike(customers.phone, like(q.trim())),
        ilike(customers.document, like(q.trim())),
        sql`exists (select 1 from vehicles v where v.customer_id = customers.id and (v.plate ilike ${like(q.trim())} or v.model ilike ${like(q.trim())}))`,
      )!
    );
  }

  return db
    .select({
      id: customers.id,
      name: customers.name,
      phone: customers.phone,
      email: customers.email,
      createdAt: customers.createdAt,
      vehicleCount: sql<number>`(select count(*) from vehicles v where v.customer_id = customers.id)`.mapWith(Number),
      orderCount: sql<number>`(select count(*) from work_orders w where w.customer_id = customers.id and w.status <> 'cancelada')`.mapWith(Number),
      totalSpent: sql<number>`coalesce((select sum(p.amount) from payments p join work_orders w on w.id = p.work_order_id where w.customer_id = customers.id), 0)`.mapWith(Number),
      lastVisit: sql<Date | null>`(select max(w.opened_at) from work_orders w where w.customer_id = customers.id)`.mapWith(workOrders.openedAt),
    })
    .from(customers)
    .where(and(...conds))
    .orderBy(asc(customers.name))
    .limit(300);
}

export async function getCustomer(id: number) {
  const session = await getSession();
  const workshopId = session?.workshop.id ?? 0;

  const [c] = await db
    .select()
    .from(customers)
    .where(and(eq(customers.id, id), eq(customers.workshopId, workshopId)))
    .limit(1);
  if (!c) return null;
  const [vehs, orders, qs] = await Promise.all([
    db.select().from(vehicles).where(eq(vehicles.customerId, id)).orderBy(asc(vehicles.id)),
    db
      .select({
        id: workOrders.id,
        status: workOrders.status,
        complaint: workOrders.complaint,
        openedAt: workOrders.openedAt,
        plate: vehicles.plate,
        vehicle: vehicleLabel,
        discount: workOrders.discount,
        subtotal: osSubtotal,
        paid: osPaid,
      })
      .from(workOrders)
      .innerJoin(vehicles, eq(workOrders.vehicleId, vehicles.id))
      .where(and(eq(workOrders.customerId, id), eq(workOrders.workshopId, workshopId)))
      .orderBy(desc(workOrders.openedAt)),
    db
      .select({
        id: quotes.id,
        status: quotes.status,
        complaint: quotes.complaint,
        createdAt: quotes.createdAt,
        plate: vehicles.plate,
        vehicle: vehicleLabel,
        discount: quotes.discount,
        subtotal: quoteSubtotal,
      })
      .from(quotes)
      .innerJoin(vehicles, eq(quotes.vehicleId, vehicles.id))
      .where(and(eq(quotes.customerId, id), eq(quotes.workshopId, workshopId)))
      .orderBy(desc(quotes.createdAt)),
  ]);
  const orderRows = orders.map((o) => ({ ...o, total: o.subtotal - o.discount }));
  const quoteRows = qs.map((q) => ({ ...q, total: q.subtotal - q.discount }));
  const spent = orderRows.reduce((s, o) => s + o.paid, 0);
  const valid = orderRows.filter((o) => o.status !== "cancelada");
  return {
    ...c,
    vehicles: vehs,
    orders: orderRows,
    quotes: quoteRows,
    stats: {
      spent,
      visits: valid.length,
      avgTicket: valid.length ? Math.round(valid.reduce((s, o) => s + o.total, 0) / valid.length) : 0,
      lastVisit: valid[0]?.openedAt ?? null,
    },
  };
}

/* --------------------------------- Catálogo ------------------------------- */

export async function listCatalog(opts: { type?: string; q?: string; low?: boolean } = {}) {
  const session = await getSession();
  const workshopId = session?.workshop.id ?? 0;

  const conds: SQL[] = [eq(catalogItems.workshopId, workshopId)];
  if (opts.type === "servico" || opts.type === "peca") conds.push(eq(catalogItems.type, opts.type));
  if (opts.low) conds.push(sql`${catalogItems.type} = 'peca' and ${catalogItems.stock} <= ${catalogItems.minStock}`);
  if (opts.q?.trim()) {
    conds.push(
      or(ilike(catalogItems.name, like(opts.q.trim())), ilike(catalogItems.sku, like(opts.q.trim())))!,
    );
  }
  return db
    .select()
    .from(catalogItems)
    .where(and(...conds))
    .orderBy(asc(catalogItems.type), asc(catalogItems.name));
}

export async function getCatalogSummary() {
  const session = await getSession();
  const workshopId = session?.workshop.id ?? 0;

  const rows = await db.select().from(catalogItems).where(eq(catalogItems.workshopId, workshopId));
  const parts = rows.filter((r) => r.type === "peca");
  return {
    total: rows.length,
    services: rows.length - parts.length,
    parts: parts.length,
    stockValue: parts.reduce((s, p) => s + p.cost * p.stock, 0),
    low: parts.filter((p) => p.active && p.stock <= p.minStock && p.stock > 0).length,
    out: parts.filter((p) => p.active && p.stock <= 0).length,
  };
}

/* -------------------------- Opções para formulários ----------------------- */

export async function getFormOptions() {
  const session = await getSession();
  const workshopId = session?.workshop.id ?? 0;

  const [custs, vehs, mechs, cat] = await Promise.all([
    db
      .select({ id: customers.id, name: customers.name, phone: customers.phone })
      .from(customers)
      .where(eq(customers.workshopId, workshopId))
      .orderBy(asc(customers.name)),
    db
      .select({
        id: vehicles.id,
        customerId: vehicles.customerId,
        plate: vehicles.plate,
        brand: vehicles.brand,
        model: vehicles.model,
        year: vehicles.year,
        mileage: vehicles.mileage,
      })
      .from(vehicles)
      .innerJoin(customers, eq(vehicles.customerId, customers.id))
      .where(eq(customers.workshopId, workshopId))
      .orderBy(asc(vehicles.id)),
    db
      .select({ id: mechanics.id, name: mechanics.name, specialty: mechanics.specialty, commissionRate: mechanics.commissionRate })
      .from(mechanics)
      .where(and(eq(mechanics.workshopId, workshopId), eq(mechanics.active, true)))
      .orderBy(asc(mechanics.name)),
    db
      .select({
        id: catalogItems.id,
        type: catalogItems.type,
        name: catalogItems.name,
        unit: catalogItems.unit,
        price: catalogItems.price,
        cost: catalogItems.cost,
        stock: catalogItems.stock,
      })
      .from(catalogItems)
      .where(and(eq(catalogItems.workshopId, workshopId), eq(catalogItems.active, true)))
      .orderBy(asc(catalogItems.type), asc(catalogItems.name)),
  ]);
  return {
    customers: custs.map((c) => ({ ...c, vehicles: vehs.filter((v) => v.customerId === c.id) })),
    mechanics: mechs,
    catalog: cat,
  };
}

/* ------------------------------ Pós-atendimento --------------------------- */

export function npsStats(ratings: number[]) {
  const total = ratings.length;
  const promoters = ratings.filter((r) => r >= 9).length;
  const passives = ratings.filter((r) => r >= 7 && r <= 8).length;
  const detractors = ratings.filter((r) => r <= 6).length;
  return {
    total,
    promoters,
    passives,
    detractors,
    nps: total ? Math.round(((promoters - detractors) / total) * 100) : null,
    avg: total ? ratings.reduce((s, r) => s + r, 0) / total : null,
  };
}

export async function getFollowups() {
  const session = await getSession();
  const workshopId = session?.workshop.id ?? 0;

  const rows = await db
    .select({
      id: followups.id,
      type: followups.type,
      status: followups.status,
      dueAt: followups.dueAt,
      completedAt: followups.completedAt,
      rating: followups.rating,
      feedback: followups.feedback,
      workOrderId: followups.workOrderId,
      publicToken: workOrders.publicToken,
      deliveredAt: workOrders.deliveredAt,
      customerId: customers.id,
      customerName: customers.name,
      customerPhone: customers.phone,
      vehicleId: vehicles.id,
      plate: vehicles.plate,
      vehicle: vehicleLabel,
    })
    .from(followups)
    .innerJoin(customers, eq(followups.customerId, customers.id))
    .innerJoin(vehicles, eq(followups.vehicleId, vehicles.id))
    .innerJoin(workOrders, eq(followups.workOrderId, workOrders.id))
    .where(eq(workOrders.workshopId, workshopId))
    .orderBy(asc(followups.dueAt));

  const pending = rows.filter((r) => r.status === "pendente");
  const done = rows
    .filter((r) => r.status === "concluido")
    .sort((a, b) => +new Date(b.completedAt ?? 0) - +new Date(a.completedAt ?? 0));

  const due = pending.filter((r) => dayDiff(r.dueAt) <= 0);
  const upcoming = pending.filter((r) => dayDiff(r.dueAt) > 0 && dayDiff(r.dueAt) <= 45);
  const later = pending.filter((r) => dayDiff(r.dueAt) > 45);

  const ratings = done.filter((r) => r.type === "satisfacao" && r.rating !== null).map((r) => r.rating as number);
  const distribution = Array.from({ length: 11 }, (_, i) => ratings.filter((r) => r === i).length);
  const warranty = rows.filter(
    (r) => r.type === "retorno" && r.deliveredAt && dayDiff(new Date(+new Date(r.deliveredAt) + 90 * DAY_MS)) >= 0,
  ).length;

  return {
    due,
    upcoming,
    later,
    done,
    stats: { ...npsStats(ratings), distribution, warranty, doneCount: done.length },
    detractors: done.filter((r) => r.type === "satisfacao" && r.rating !== null && (r.rating as number) <= 6).slice(0, 5),
  };
}

/* -------------------------------- Financeiro ------------------------------ */

function monthStartUTC(monthsBack: number) {
  const { y, m } = brParts(new Date());
  // início do mês em Brasília (UTC-3)
  return new Date(Date.UTC(y, m - 1 - monthsBack, 1, 3, 0, 0));
}

function monthBuckets(rows: { amount: number; paidAt: Date }[]) {
  const { y, m } = brParts(new Date());
  const buckets: { key: string; y: number; m: number; total: number }[] = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(Date.UTC(y, m - 1 - i, 1));
    buckets.push({ key: `${d.getUTCFullYear()}-${d.getUTCMonth() + 1}`, y: d.getUTCFullYear(), m: d.getUTCMonth(), total: 0 });
  }
  for (const r of rows) {
    const p = brParts(r.paidAt);
    const b = buckets.find((x) => x.key === `${p.y}-${p.m}`);
    if (b) b.total += r.amount;
  }
  return buckets;
}

export async function getFinance() {
  const session = await getSession();
  const workshopId = session?.workshop.id ?? 0;

  const start = monthStartUTC(5);
  const [payRows, receivables, recent, deliveredRows, activeMechanics, timeRows] = await Promise.all([
    db
      .select({ amount: payments.amount, method: payments.method, paidAt: payments.paidAt })
      .from(payments)
      .innerJoin(workOrders, eq(payments.workOrderId, workOrders.id))
      .where(and(eq(workOrders.workshopId, workshopId), gte(payments.paidAt, start))),
    db
      .select({ ...osListSelect, cost: osCost })
      .from(workOrders)
      .innerJoin(customers, eq(workOrders.customerId, customers.id))
      .innerJoin(vehicles, eq(workOrders.vehicleId, vehicles.id))
      .leftJoin(mechanics, eq(workOrders.mechanicId, mechanics.id))
      .where(
        and(
          eq(workOrders.workshopId, workshopId),
          sql`work_orders.status <> 'cancelada' and (coalesce((select sum(oi.quantity * oi.unit_price) from work_order_items oi where oi.work_order_id = work_orders.id), 0) - work_orders.discount - coalesce((select sum(p.amount) from payments p where p.work_order_id = work_orders.id), 0)) > 0`,
        ),
      )
      .orderBy(asc(workOrders.openedAt)),
    db
      .select({
        id: payments.id,
        amount: payments.amount,
        method: payments.method,
        paidAt: payments.paidAt,
        workOrderId: payments.workOrderId,
        customerName: customers.name,
        customerPhone: customers.phone,
        customerDocument: customers.document,
        vehicleBrand: vehicles.brand,
        vehicleModel: vehicles.model,
        plate: vehicles.plate,
        workOrderSubtotal: osSubtotal,
        workOrderDiscount: workOrders.discount,
        workOrderPaid: sql<number>`coalesce((select sum(p.amount) from payments p where p.work_order_id = work_orders.id), 0)`,
      })
      .from(payments)
      .innerJoin(workOrders, eq(payments.workOrderId, workOrders.id))
      .innerJoin(customers, eq(workOrders.customerId, customers.id))
      .innerJoin(vehicles, eq(workOrders.vehicleId, vehicles.id))
      .where(eq(workOrders.workshopId, workshopId))
      .orderBy(desc(payments.paidAt), desc(payments.id))
      .limit(12),
    db
      .select({ id: workOrders.id, mechanicId: workOrders.mechanicId, deliveredAt: workOrders.deliveredAt, discount: workOrders.discount, subtotal: osSubtotal, cost: osCost })
      .from(workOrders)
      .where(and(eq(workOrders.workshopId, workshopId), eq(workOrders.status, "entregue"), gte(workOrders.deliveredAt, monthStartUTC(1)))),
    db
      .select({ id: mechanics.id, name: mechanics.name, specialty: mechanics.specialty, commissionRate: mechanics.commissionRate })
      .from(mechanics)
      .where(and(eq(mechanics.workshopId, workshopId), eq(mechanics.active, true))),
    db
      .select({
        mechanicId: workOrderTimeEntries.mechanicId,
        durationSeconds: workOrderTimeEntries.durationSeconds,
      })
      .from(workOrderTimeEntries)
      .innerJoin(workOrders, eq(workOrderTimeEntries.workOrderId, workOrders.id))
      .where(and(eq(workOrders.workshopId, workshopId), gte(workOrderTimeEntries.startedAt, monthStartUTC(1)))),
  ]);

  const buckets = monthBuckets(payRows);
  const cur = buckets[buckets.length - 1];
  const prev = buckets[buckets.length - 2];

  const methodTotals: Record<string, number> = {};
  for (const p of payRows) {
    const pp = brParts(p.paidAt);
    if (`${pp.y}-${pp.m}` === cur.key) methodTotals[p.method] = (methodTotals[p.method] ?? 0) + p.amount;
  }

  const deliveredThisMonth = deliveredRows.filter((d) => {
    const p = brParts(d.deliveredAt as Date);
    return `${p.y}-${p.m}` === cur.key;
  });
  const revenueOs = deliveredThisMonth.reduce((s, d) => s + d.subtotal - d.discount, 0);
  const costOs = deliveredThisMonth.reduce((s, d) => s + d.cost, 0);

  const recv = receivables.map((r) => {
    const total = r.subtotal - r.discount;
    return { ...r, total, balance: total - r.paid };
  });

  const commissions = activeMechanics.map((m) => {
    const mechOrders = deliveredThisMonth.filter((d) => d.mechanicId === m.id);
    const mechVolume = mechOrders.reduce((s, d) => s + (d.subtotal - d.discount), 0);
    const commissionTotal = Math.round(mechVolume * (m.commissionRate / 100));
    
    // Calcula horas apontadas no cronômetro/box neste mês
    const mechTimes = timeRows.filter((t) => t.mechanicId === m.id);
    const totalSecs = mechTimes.reduce((acc, t) => acc + (t.durationSeconds || 0), 0);
    const hoursLogged = totalSecs > 0 ? (totalSecs / 3600).toFixed(1) : "0.0";

    return {
      id: m.id,
      name: m.name,
      specialty: m.specialty,
      rate: m.commissionRate,
      orderCount: mechOrders.length,
      volume: mechVolume,
      commission: commissionTotal,
      hoursLogged,
    };
  });

  return {
    buckets,
    received: cur.total,
    receivedPrev: prev.total,
    receivable: recv.reduce((s, r) => s + r.balance, 0),
    receivableDelivered: recv.filter((r) => r.status === "entregue").reduce((s, r) => s + r.balance, 0),
    receivables: recv,
    recent,
    methodTotals,
    commissions,
    avgTicket: deliveredThisMonth.length ? Math.round(revenueOs / deliveredThisMonth.length) : 0,
    deliveredCount: deliveredThisMonth.length,
    margin: revenueOs - costOs,
    marginPct: revenueOs > 0 ? ((revenueOs - costOs) / revenueOs) * 100 : 0,
  };
}

/* -------------------------------- Dashboard ------------------------------- */

export async function getDashboard() {
  const session = await getSession();
  const workshopId = session?.workshop.id ?? 0;

  const now = new Date();
  const start = monthStartUTC(5);
  const thirtyAgo = new Date(now.getTime() - 30 * DAY_MS);

  const [payRows, active, deliveredRows, openQuotes, quoteHistory, lowStock, fups, mechs, ratings, receivableRows] =
    await Promise.all([
      db
        .select({ amount: payments.amount, paidAt: payments.paidAt })
        .from(payments)
        .innerJoin(workOrders, eq(payments.workOrderId, workOrders.id))
        .where(and(eq(workOrders.workshopId, workshopId), gte(payments.paidAt, start))),
      listWorkOrders({ active: true }),
      db
        .select({ id: workOrders.id, deliveredAt: workOrders.deliveredAt, discount: workOrders.discount, subtotal: osSubtotal })
        .from(workOrders)
        .where(and(eq(workOrders.workshopId, workshopId), eq(workOrders.status, "entregue"), gte(workOrders.deliveredAt, thirtyAgo))),
      db
        .select({
          id: quotes.id,
          status: quotes.status,
          validUntil: quotes.validUntil,
          discount: quotes.discount,
          subtotal: quoteSubtotal,
          customerName: customers.name,
          plate: vehicles.plate,
        })
        .from(quotes)
        .innerJoin(customers, eq(quotes.customerId, customers.id))
        .innerJoin(vehicles, eq(quotes.vehicleId, vehicles.id))
        .where(and(eq(quotes.workshopId, workshopId), inArray(quotes.status, ["rascunho", "enviado", "aprovado"]))),
      db
        .select({ status: quotes.status })
        .from(quotes)
        .where(and(eq(quotes.workshopId, workshopId), gte(quotes.createdAt, thirtyAgo))),
      db
        .select({ id: catalogItems.id, name: catalogItems.name, stock: catalogItems.stock, minStock: catalogItems.minStock })
        .from(catalogItems)
        .where(and(eq(catalogItems.workshopId, workshopId), eq(catalogItems.type, "peca"), eq(catalogItems.active, true), sql`${catalogItems.stock} <= ${catalogItems.minStock}`))
        .orderBy(asc(catalogItems.stock)),
      db
        .select({ id: followups.id, type: followups.type, dueAt: followups.dueAt })
        .from(followups)
        .innerJoin(workOrders, eq(followups.workOrderId, workOrders.id))
        .where(and(eq(workOrders.workshopId, workshopId), eq(followups.status, "pendente"))),
      db
        .select({ id: mechanics.id, name: mechanics.name, specialty: mechanics.specialty })
        .from(mechanics)
        .where(and(eq(mechanics.workshopId, workshopId), eq(mechanics.active, true))),
      db
        .select({
          id: followups.id,
          rating: followups.rating,
          feedback: followups.feedback,
          completedAt: followups.completedAt,
          customerName: customers.name,
          vehicle: vehicleLabel,
        })
        .from(followups)
        .innerJoin(workOrders, eq(followups.workOrderId, workOrders.id))
        .innerJoin(customers, eq(followups.customerId, customers.id))
        .innerJoin(vehicles, eq(followups.vehicleId, vehicles.id))
        .where(and(eq(workOrders.workshopId, workshopId), eq(followups.type, "satisfacao"), eq(followups.status, "concluido")))
        .orderBy(desc(followups.completedAt))
        .limit(40),
      db
        .select({ subtotal: osSubtotal, discount: workOrders.discount, paid: osPaid })
        .from(workOrders)
        .where(and(eq(workOrders.workshopId, workshopId), sql`work_orders.status <> 'cancelada'`)),
    ]);

  // Faturamento
  const buckets = monthBuckets(payRows);
  const cur = buckets[buckets.length - 1];
  const today = brParts(now);
  const prevKey = buckets[buckets.length - 2].key;
  const prevSamePeriod = payRows
    .filter((p) => {
      const pp = brParts(p.paidAt);
      return `${pp.y}-${pp.m}` === prevKey && pp.d <= today.d;
    })
    .reduce((s, p) => s + p.amount, 0);
  const delta = prevSamePeriod > 0 ? ((cur.total - prevSamePeriod) / prevSamePeriod) * 100 : null;

  // Pátio
  const lateOrders = active.filter((o) => o.status !== "pronto" && o.promisedAt && dayDiff(o.promisedAt) < 0);
  const byStatus: Record<string, number> = {};
  for (const o of active) byStatus[o.status] = (byStatus[o.status] ?? 0) + 1;

  // Ticket médio (30 dias)
  const avgTicket = deliveredRows.length
    ? Math.round(deliveredRows.reduce((s, d) => s + d.subtotal - d.discount, 0) / deliveredRows.length)
    : 0;

  // Orçamentos
  const qTotal = (r: { subtotal: number; discount: number }) => r.subtotal - r.discount;
  const open = openQuotes.filter((q) => q.status === "rascunho" || q.status === "enviado");
  const approved = openQuotes.filter((q) => q.status === "aprovado");
  const expired = openQuotes.filter((q) => q.status === "enviado" && q.validUntil && dayDiff(q.validUntil) < 0);
  const expiring = openQuotes.filter(
    (q) => q.status === "enviado" && q.validUntil && dayDiff(q.validUntil) >= 0 && dayDiff(q.validUntil) <= 1,
  );
  const decided = quoteHistory.filter((q) => q.status !== "rascunho" && q.status !== "enviado");
  const won = quoteHistory.filter((q) => q.status === "aprovado" || q.status === "convertido").length;
  const conversion = decided.length ? (won / decided.length) * 100 : null;

  // Pós-atendimento
  const dueFollowups = fups.filter((f) => dayDiff(f.dueAt) <= 0);
  const overdueFollowups = fups.filter((f) => dayDiff(f.dueAt) < 0);
  const nps = npsStats(ratings.filter((r) => r.rating !== null).map((r) => r.rating as number));

  const receivable = receivableRows.reduce((s, r) => s + Math.max(r.subtotal - r.discount - r.paid, 0), 0);
  const readyOrders = active.filter((o) => o.status === "pronto");

  return {
    revenue: { current: cur.total, previousSamePeriod: prevSamePeriod, delta, buckets },
    avgTicket,
    deliveredCount: deliveredRows.length,
    active,
    byStatus,
    lateOrders,
    quotes: {
      open: { count: open.length, value: open.reduce((s, q) => s + qTotal(q), 0) },
      approved: { count: approved.length, value: approved.reduce((s, q) => s + qTotal(q), 0) },
      expired,
      expiring,
      conversion,
      sent30: decided.length,
    },
    ready: { count: readyOrders.length },
    receivable,
    followups: { due: dueFollowups.length, overdue: overdueFollowups.length, pending: fups.length },
    nps,
    recentReviews: ratings.filter((r) => r.rating !== null).slice(0, 4),
    lowStock,
    mechanics: mechs.map((m) => ({
      ...m,
      count: active.filter((o) => o.mechanicId === m.id).length,
    })),
  };
}

/* --------------------------------- Sidebar -------------------------------- */

export async function getSidebarCounts() {
  const session = await getSession();
  const workshopId = session?.workshop.id ?? 0;

  const [[a], [f], [q]] = await Promise.all([
    db
      .select({ n: sql<number>`count(*)`.mapWith(Number) })
      .from(workOrders)
      .where(and(eq(workOrders.workshopId, workshopId), inArray(workOrders.status, OS_ACTIVE_STATUSES))),
    db
      .select({ n: sql<number>`count(*)`.mapWith(Number) })
      .from(followups)
      .innerJoin(workOrders, eq(followups.workOrderId, workOrders.id))
      .where(and(eq(workOrders.workshopId, workshopId), eq(followups.status, "pendente"), lte(followups.dueAt, new Date()))),
    db
      .select({ n: sql<number>`count(*)`.mapWith(Number) })
      .from(quotes)
      .where(and(eq(quotes.workshopId, workshopId), inArray(quotes.status, ["enviado", "aprovado"]))),
  ]);
  return { orders: a.n, followups: f.n, quotes: q.n };
}
