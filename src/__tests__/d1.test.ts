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

  it("recupera clientes e veículos no D1 sem erros", async () => {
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

    expect(Array.isArray(quotes)).toBe(true);
    expect(Array.isArray(orders)).toBe(true);
    expect(Array.isArray(customers)).toBe(true);
    expect(catalog.length).toBeGreaterThan(0);
    expect(finance).toBeDefined();
    expect(followups).toBeDefined();
    expect(config).toBeDefined();
    expect(counts.orders).toBeGreaterThanOrEqual(0);
  });
});
