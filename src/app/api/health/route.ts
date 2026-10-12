import { db } from "@/db";
import { sql } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const res = await db.execute(sql`select 1 as ok, current_database() as db, current_user as usr`);
    return Response.json({
      ok: true,
      status: "healthy",
      database: "connected",
      rows: res.rows || res,
    });
  } catch (error: any) {
    console.error("[health] Erro ao verificar banco de dados:", error);
    return Response.json(
      {
        ok: false,
        error: error?.message || String(error),
      },
      { status: 500 },
    );
  }
}
