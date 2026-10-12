import { describe, it, expect } from "vitest";
import { db } from "@/db";
import { workshops, users, customers, vehicles } from "@/db/schema";

describe("Supabase PostgreSQL Database Integration", () => {
  it("conecta ao banco de dados e recupera a oficina cadastrada", async () => {
    const rows = await db.select().from(workshops);
    expect(rows.length).toBeGreaterThan(0);
  });

  it("recupera usuários cadastrados no banco", async () => {
    const rows = await db.select().from(users);
    expect(rows.length).toBeGreaterThan(0);
  });

  it("recupera clientes e veículos sem erros", async () => {
    const custs = await db.select().from(customers);
    expect(Array.isArray(custs)).toBe(true);

    const vecs = await db.select().from(vehicles);
    expect(Array.isArray(vecs)).toBe(true);
  });

  it("executa getDashboard sem erros no estado limpo", async () => {
    const { getDashboard } = await import("@/lib/queries");
    const d = await getDashboard();
    expect(d).toBeDefined();
    expect(Array.isArray(d.active)).toBe(true);
    expect(d.revenue.buckets.length).toBe(6);
  }, 20000);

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

    expect(Array.isArray(quotes)).toBe(true);
    expect(Array.isArray(orders)).toBe(true);
    expect(Array.isArray(customers)).toBe(true);
    expect(Array.isArray(catalog)).toBe(true);
    expect(finance).toBeDefined();
    expect(followups).toBeDefined();
    expect(config).toBeDefined();
    expect(counts.orders).toBeGreaterThanOrEqual(0);
  }, 20000);
});
