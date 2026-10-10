"use server";

import { eq } from "drizzle-orm";
import { db } from "@/db";
import { quotes } from "@/db/schema";
import { fail, refreshAll, type ActionResult } from "@/lib/server-utils";

export async function approveQuoteByClient(
  quoteId: number,
): Promise<ActionResult<{ approvedAt: string }>> {
  try {
    const [q] = await db
      .select({ id: quotes.id, status: quotes.status })
      .from(quotes)
      .where(eq(quotes.id, quoteId))
      .limit(1);

    if (!q) {
      return fail("Orçamento não encontrado.");
    }

    if (q.status === "convertido") {
      return fail("Este orçamento já foi convertido em Ordem de Serviço.");
    }

    const now = new Date();
    await db
      .update(quotes)
      .set({
        status: "aprovado",
        approvedAt: now,
      })
      .where(eq(quotes.id, quoteId));

    refreshAll();
    return { ok: true, approvedAt: now.toISOString() };
  } catch (error) {
    console.error("[mecora] Erro ao aprovar orçamento pelo cliente:", error);
    return fail("Não foi possível confirmar a aprovação no momento.");
  }
}
