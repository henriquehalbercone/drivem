"use server";

import { and, eq, or } from "drizzle-orm";
import { db } from "@/db";
import { customers, notifications, quoteItems, quotes } from "@/db/schema";
import { fail, refreshAll, type ActionResult } from "@/lib/server-utils";
import { getSession } from "@/lib/auth";

export async function approveQuoteByClient(
  quoteIdOrToken: number | string,
): Promise<ActionResult<{ approvedAt: string }>> {
  try {
    const raw = String(quoteIdOrToken || "").trim();
    if (!raw) return fail("Identificador de orçamento inválido.");

    const isNumeric = /^\d+$/.test(raw);
    let whereClause;

    if (isNumeric) {
      const session = await getSession();
      if (!session?.workshop) {
        return fail("Acesso não autorizado. Para aprovação pública, utilize o link seguro recebido.");
      }
      whereClause = and(eq(quotes.id, Number(raw)), eq(quotes.workshopId, session.workshop.id));
    } else {
      whereClause = eq(quotes.publicToken, raw);
    }

    const [q] = await db
      .select({
        id: quotes.id,
        workshopId: quotes.workshopId,
        customerId: quotes.customerId,
        status: quotes.status,
        validUntil: quotes.validUntil,
        approvedAt: quotes.approvedAt,
        publicToken: quotes.publicToken,
      })
      .from(quotes)
      .where(whereClause)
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

    // Gera notificação automática para o dono da oficina
    try {
      const [c] = await db
        .select({ name: customers.name })
        .from(customers)
        .where(eq(customers.id, q.customerId))
        .limit(1);
      const clientName = c?.name || "Cliente";
      const orcCode = `ORC-${String(q.id).padStart(4, "0")}`;

      await db.insert(notifications).values({
        workshopId: q.workshopId,
        title: "Orçamento Aprovado! 🚀",
        message: `${clientName} acabou de aprovar a proposta ${orcCode} online.`,
        link: `/orcamentos/${q.id}`,
        type: "quote_approved",
        read: false,
        createdAt: now,
      });
    } catch (notifErr) {
      console.warn("[mecora] Aviso: falha ao gerar notificação de orçamento aprovado:", notifErr);
    }

    refreshAll();
    return { ok: true, approvedAt: now.toISOString() };
  } catch (error) {
    console.error("[mecora] Erro ao aprovar orçamento pelo cliente:", error);
    return fail("Não foi possível confirmar a aprovação no momento.");
  }
}

export async function submitPublicRating(
  orderIdOrToken: number | string,
  rating: number,
  feedback?: string,
): Promise<ActionResult<{ recordedAt: string }>> {
  try {
    const raw = String(orderIdOrToken || "").trim();
    if (!raw) return fail("Identificador de OS inválido.");

    const isNumeric = /^\d+$/.test(raw);
    const { workOrders, followups, workOrderEvents } = await import("@/db/schema");

    let whereClause;
    if (isNumeric) {
      const session = await getSession();
      if (!session?.workshop) {
        return fail("Acesso não autorizado. Para avaliação pública, utilize o link seguro recebido.");
      }
      whereClause = and(eq(workOrders.id, Number(raw)), eq(workOrders.workshopId, session.workshop.id));
    } else {
      whereClause = eq(workOrders.publicToken, raw);
    }

    const [order] = await db
      .select({
        id: workOrders.id,
        workshopId: workOrders.workshopId,
        customerId: workOrders.customerId,
        vehicleId: workOrders.vehicleId,
        status: workOrders.status,
      })
      .from(workOrders)
      .where(whereClause)
      .limit(1);

    if (!order) {
      return fail("Ordem de serviço não encontrada.");
    }

    const cleanRating = Math.max(0, Math.min(10, Math.round(Number(rating) || 0)));
    const cleanFeedback = String(feedback ?? "").trim().slice(0, 1000);
    const now = new Date();

    // Atualiza ou insere followup de satisfação
    const [existing] = await db
      .select({ id: followups.id })
      .from(followups)
      .where(and(eq(followups.workOrderId, order.id), eq(followups.type, "satisfacao")))
      .limit(1);

    if (existing) {
      await db
        .update(followups)
        .set({
          rating: cleanRating,
          feedback: cleanFeedback,
          status: "concluido",
          completedAt: now,
        })
        .where(eq(followups.id, existing.id));
    } else {
      await db.insert(followups).values({
        workOrderId: order.id,
        customerId: order.customerId,
        vehicleId: order.vehicleId,
        type: "satisfacao",
        status: "concluido",
        dueAt: now,
        completedAt: now,
        rating: cleanRating,
        feedback: cleanFeedback,
      });
    }

    // Registra na timeline da OS
    await db.insert(workOrderEvents).values({
      workOrderId: order.id,
      kind: "info",
      message: `Avaliação do cliente registrada via portal público: nota ${cleanRating}/10. ${cleanFeedback ? `Comentário: "${cleanFeedback}"` : ""}`,
      createdAt: now,
    });

    // Notificação em tempo real para a oficina
    try {
      const [c] = await db
        .select({ name: customers.name })
        .from(customers)
        .where(eq(customers.id, order.customerId))
        .limit(1);
      const clientName = c?.name || "Cliente";
      const osCode = `OS-${String(order.id).padStart(4, "0")}`;

      await db.insert(notifications).values({
        workshopId: order.workshopId,
        title: `Nova Avaliação de Cliente (${cleanRating}/10) ⭐`,
        message: `${clientName} avaliou a ${osCode}${cleanFeedback ? `: "${cleanFeedback.slice(0, 60)}..."` : "."}`,
        link: `/pos-atendimento`,
        type: "feedback_received",
        read: false,
        createdAt: now,
      });
    } catch (notifErr) {
      console.warn("[mecora] Aviso: falha ao gerar notificação de avaliação:", notifErr);
    }

    refreshAll();
    return { ok: true, recordedAt: now.toISOString() };
  } catch (error) {
    console.error("[mecora] Erro ao registrar avaliação pública:", error);
    return fail("Não foi possível enviar sua avaliação no momento.");
  }
}

export async function signOrderDelivery(
  orderIdOrToken: number | string,
  signerName: string,
  signatureBase64?: string,
): Promise<ActionResult<{ signedAt: string; signatureUrl?: string }>> {
  try {
    const raw = String(orderIdOrToken || "").trim();
    if (!raw) return fail("Identificador de OS inválido.");

    const isNumeric = /^\d+$/.test(raw);
    const { workOrders, workOrderEvents, workOrderAttachments } = await import("@/db/schema");

    let whereClause;
    if (isNumeric) {
      const session = await getSession();
      if (!session?.workshop) {
        return fail("Acesso não autorizado. Para assinatura remota, utilize o link seguro recebido.");
      }
      whereClause = and(eq(workOrders.id, Number(raw)), eq(workOrders.workshopId, session.workshop.id));
    } else {
      whereClause = eq(workOrders.publicToken, raw);
    }

    const [order] = await db
      .select({
        id: workOrders.id,
        workshopId: workOrders.workshopId,
        status: workOrders.status,
      })
      .from(workOrders)
      .where(whereClause)
      .limit(1);

    if (!order) {
      return fail("Ordem de serviço não encontrada.");
    }

    const cleanName = String(signerName ?? "").trim().slice(0, 100) || "Cliente";
    const now = new Date();

    let uploadedSignatureUrl: string | undefined = undefined;

    // Se a imagem da assinatura for enviada e o Storage estiver configurado, faz o upload
    if (signatureBase64 && signatureBase64.startsWith("data:image/")) {
      try {
        const { isStorageConfigured, uploadBase64ToStorage } = await import("@/lib/storage");
        if (isStorageConfigured()) {
          const key = `workshops/${order.workshopId}/signatures/os-${order.id}-${Date.now()}.png`;
          const uploadRes = await uploadBase64ToStorage(key, signatureBase64, "assinatura");
          uploadedSignatureUrl = uploadRes.url;

          // Registra na tabela de anexos da OS
          await db.insert(workOrderAttachments).values({
            workshopId: order.workshopId,
            workOrderId: order.id,
            fileUrl: uploadRes.url,
            fileName: `assinatura_os_${order.id}.png`,
            fileKey: key,
            fileType: "image/png",
            fileSize: Math.round((signatureBase64.length * 3) / 4),
            category: "assinatura",
          });
        }
      } catch (uploadErr) {
        console.warn("[drivem] Aviso: Falha ao enviar assinatura para Supabase Storage:", uploadErr);
      }
    }

    // Atualiza a OS com os dados da assinatura
    await db
      .update(workOrders)
      .set({
        signedAt: now,
        signedBy: cleanName,
        signatureUrl: uploadedSignatureUrl ?? null,
      })
      .where(eq(workOrders.id, order.id));

    await db.insert(workOrderEvents).values({
      workOrderId: order.id,
      kind: "info",
      message: `Assinatura de entrega digital confirmada por: ${cleanName}.${uploadedSignatureUrl ? " Comprovante digital armazenado com segurança no Supabase Storage." : ""}`,
      createdAt: now,
    });

    refreshAll();
    return { ok: true, signedAt: now.toISOString(), signatureUrl: uploadedSignatureUrl };
  } catch (error) {
    console.error("[mecora] Erro ao registrar assinatura digital:", error);
    return fail("Não foi possível registrar a assinatura no momento.");
  }
}

export async function approveOrderAdditionalItems(
  orderIdOrToken: number | string,
): Promise<ActionResult<{ approvedAt: string }>> {
  try {
    const raw = String(orderIdOrToken || "").trim();
    if (!raw) return fail("Identificador de OS inválido.");

    const isNumeric = /^\d+$/.test(raw);
    const { workOrders, workOrderEvents } = await import("@/db/schema");

    let whereClause;
    if (isNumeric) {
      const session = await getSession();
      if (!session?.workshop) {
        return fail("Acesso não autorizado. Para confirmação remota, utilize o link seguro recebido.");
      }
      whereClause = and(eq(workOrders.id, Number(raw)), eq(workOrders.workshopId, session.workshop.id));
    } else {
      whereClause = eq(workOrders.publicToken, raw);
    }

    const [order] = await db
      .select({
        id: workOrders.id,
        status: workOrders.status,
      })
      .from(workOrders)
      .where(whereClause)
      .limit(1);

    if (!order) {
      return fail("Ordem de serviço não encontrada.");
    }

    const now = new Date();
    await db.insert(workOrderEvents).values({
      workOrderId: order.id,
      kind: "info",
      message: "Cliente confirmou e aprovou online os novos itens/adicionais da OS via rastreamento em tempo real.",
      createdAt: now,
    });

    refreshAll();
    return { ok: true, approvedAt: now.toISOString() };
  } catch (error) {
    console.error("[mecora] Erro ao aprovar adicionais da OS pelo cliente:", error);
    return fail("Não foi possível confirmar a aprovação no momento.");
  }
}


