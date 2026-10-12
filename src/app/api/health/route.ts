import { db } from "@/db";
import { sql } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await db.execute(sql`select 1`);
    return Response.json({ ok: true, status: "healthy", database: "connected" });
  } catch (error) {
    console.error("[health] Erro ao verificar banco de dados:", error);
    return Response.json(
      { ok: false, error: error instanceof Error ? error.message : "Database error" },
      { status: 500 },
    );
  }
}
