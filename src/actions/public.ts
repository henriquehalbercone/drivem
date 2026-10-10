"use server";

import { eq, or } from "drizzle-orm";
import { db } from "@/db";
import { quoteItems, quotes } from "@/db/schema";
import { fail, refreshAll, type ActionResult } from "@/lib/server-utils";

export async function approveQuoteByClient(
  quoteIdOrToken: number | string,
): Promise<ActionResult<{ approvedAt: string }>> {
  try {
    const isNumeric = typeof quoteIdOrToken === "number" || /^\d+$/.test(String(quoteIdOrToken).trim());
    const [q] = await db
      .select({
        id: quotes.id,
        status: quotes.status,
        validUntil: quotes.validUntil,
        approvedAt: quotes.approvedAt,
        publicToken: quotes.publicToken,
      })
      .from(quotes)
      .where(
        isNumeric
          ? or(eq(quotes.id, Number(quoteIdOrToken)), eq(quotes.publicToken, String(quoteIdOrToken).trim()))
          : eq(quotes.publicToken, String(quoteIdOrToken).trim()),
      )
      .limit(1);

    if (!q) {
      return fail("Orçamento não encontrado.");
    }

    if (q.status === "convertido") {
      return fail("Este orçamento já foi convertido em Ordem de Serviço.");
    }

    if (q.status === "aprovado") {
      return { ok: true, approvedAt: (q.approvedAt ?? new Date()).toISOString() };
    }

    if (q.status === "recusado") {
      return fail("Este orçamento consta como recusado. Entre em contato com a oficina para renegociar.");
    }

    if (q.validUntil && new Date(q.validUntil).getTime() < Date.now()) {
      return fail("A validade desta proposta expirou. Solicite a renovação para a oficina antes de aprovar.");
    }

    const items = await db
      .select({ id: quoteItems.id })
      .from(quoteItems)
      .where(eq(quoteItems.quoteId, q.id));

    if (items.length === 0) {
      return fail("Não é possível aprovar uma proposta sem itens ou serviços cadastrados.");
    }

    const now = new Date();
    await db
      .update(quotes)
      .set({
        status: "aprovado",
        approvedAt: now,
      })
      .where(eq(quotes.id, q.id));

    refreshAll();
    return { ok: true, approvedAt: now.toISOString() };
  } catch (error) {
    console.error("[mecora] Erro ao aprovar orçamento pelo cliente:", error);
    return fail("Não foi possível confirmar a aprovação no momento.");
  }
}
