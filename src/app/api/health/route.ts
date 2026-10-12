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
      envHasDbUrl: Boolean(process.env.DATABASE_URL),
    });
  } catch (error: any) {
    console.error("[health] Erro ao verificar banco de dados:", error);
    return Response.json(
      {
        ok: false,
        error: error?.message || String(error),
        code: error?.code,
        cause: error?.cause ? String(error.cause) : undefined,
        stack: error?.stack,
        envHasDbUrl: Boolean(process.env.DATABASE_URL),
        dbUrlPrefix: process.env.DATABASE_URL ? process.env.DATABASE_URL.slice(0, 25) : "none",
      },
      { status: 500 },
    );
  }
}
