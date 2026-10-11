import { describe, it, expect } from "vitest";
import { db } from "@/db";
import { workshops, users, customers, vehicles, workOrders } from "@/db/schema";
import { eq, sql } from "drizzle-orm";

describe("Cloudflare D1 Database Integration", () => {
  it("conecta ao Cloudflare D1 e recupera a oficina padrão", async () => {
    const rows = await db.select().from(workshops).where(eq(workshops.id, 1));
    expect(rows.length).toBeGreaterThan(0);
    expect(rows[0].name).toBe("Oficina Central");
  });

  it("recupera usuários cadastrados no D1", async () => {
    const rows = await db.select().from(users);
    expect(rows.length).toBeGreaterThan(0);
    const admin = rows.find(u => u.email === "admin@oficina.com.br");
    expect(admin).toBeDefined();
    expect(admin?.role).toBe("admin");
  });

  it("recupera clientes e veículos no D1", async () => {
    const custs = await db.select().from(customers);
    expect(custs.length).toBeGreaterThan(0);

    const vecs = await db.select().from(vehicles);
    expect(vecs.length).toBeGreaterThan(0);
  });

  it("executa getDashboard sem erros", async () => {
    const { getDashboard } = await import("@/lib/queries");
    const d = await getDashboard();
    expect(d).toBeDefined();
    expect(d.active.length).toBeGreaterThan(0);
    expect(d.revenue.buckets.length).toBe(6);
  });

  it("executa consultas de todas as subpáginas sem erros", async () => {
    const {
      listQuotes,
      listWorkOrders,
      listCustomers,
      listCatalog,
      getFinance,
      getFollowups,
      getSidebarCounts,
    } = await import("@/lib/queries");
    const { getWorkshopConfig } = await import("@/lib/workshop-server");

    const [quotes, orders, customers, catalog, finance, followups, config, counts] = await Promise.all([
      listQuotes(),
      listWorkOrders(),
      listCustomers(),
      listCatalog(),
      getFinance(),
      getFollowups(),
      getWorkshopConfig(),
      getSidebarCounts(),
    ]);

    expect(quotes.length).toBeGreaterThan(0);
    expect(orders.length).toBeGreaterThan(0);
    expect(customers.length).toBeGreaterThan(0);
    expect(catalog.length).toBeGreaterThan(0);
    expect(finance).toBeDefined();
    expect(followups).toBeDefined();
    expect(config).toBeDefined();
    expect(counts.orders).toBeGreaterThan(0);
  });

  it("testa criacao de nova OS e registro de pagamento", async () => {
    const { createWorkOrder, addPayment } = await import("@/actions/orders");
    const { customers, vehicles } = await import("@/db/schema");

    const [c] = await db.select().from(customers).limit(1);
    const [v] = await db.select().from(vehicles).where(eq(vehicles.customerId, c.id)).limit(1);

    // 1. Criar nova OS
    const orderRes = await createWorkOrder({
      customerId: c.id,
      vehicleId: v.id,
      mechanicId: 1,
      complaint: "Ruído na correia ao ligar pela manhã",
      notes: "Cliente aguardando no balcão",
      discount: 0,
      promisedAt: "2026-10-15",
      mileageIn: 55000,
      items: [
        { type: "servico", description: "Diagnóstico inicial", quantity: 1, unit: "un", unitPrice: 120, unitCost: 30 },
      ],
    });

    console.log("Resultado createWorkOrder:", orderRes);
    expect(orderRes.ok).toBe(true);
    expect((orderRes as any).id).toBeDefined();

    const orderId = (orderRes as any).id;

    // 2. Registrar pagamento para a OS
    const payRes = await addPayment(orderId, {
      amount: 100, // R$ 1,00 (saldo é R$ 1,20)
      method: "pix",
    });

    console.log("Resultado addPayment:", payRes);
    expect(payRes.ok).toBe(true);
  });
});
