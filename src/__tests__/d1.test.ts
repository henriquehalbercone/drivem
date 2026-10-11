import { describe, it, expect } from "vitest";
import { db } from "@/db";
import { workshops, users, customers, vehicles } from "@/db/schema";
import { eq } from "drizzle-orm";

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
});
