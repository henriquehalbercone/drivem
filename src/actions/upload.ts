"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { workOrderAttachments, workshopSettings } from "@/db/schema";
import { getSession } from "@/lib/auth";
import { deleteFromR2, isCloudflareR2Configured } from "@/lib/storage";
import { fail, ok, type ActionResult } from "@/lib/server-utils";

export async function deleteWorkOrderAttachmentAction(
  attachmentId: number,
): Promise<ActionResult<{ deletedId: number }>> {
  try {
    const session = await getSession();
    if (!session) {
      return fail("Não autorizado.");
    }

    const [attachment] = await db
      .select({
        id: workOrderAttachments.id,
        fileKey: workOrderAttachments.fileKey,
        workOrderId: workOrderAttachments.workOrderId,
        workshopId: workOrderAttachments.workshopId,
      })
      .from(workOrderAttachments)
      .where(
        and(
          eq(workOrderAttachments.id, attachmentId),
          eq(workOrderAttachments.workshopId, session.workshop.id),
        ),
      )
      .limit(1);

    if (!attachment) {
      return fail("Anexo não encontrado ou sem permissão.");
    }

    // Se R2 estiver configurado, remove do bucket
    if (isCloudflareR2Configured() && attachment.fileKey) {
      try {
        await deleteFromR2(attachment.fileKey);
      } catch (err) {
        console.warn("[mecora] Aviso ao excluir arquivo do Cloudflare R2:", err);
      }
    }

    await db
      .delete(workOrderAttachments)
      .where(eq(workOrderAttachments.id, attachment.id));

    revalidatePath(`/ordens/${attachment.workOrderId}`);
    return ok({ deletedId: attachment.id });
  } catch (error) {
    console.error("[mecora] Erro ao excluir anexo:", error);
    return fail("Não foi possível excluir o anexo.");
  }
}

export async function updateWorkshopLogoAction(
  logoUrl: string | null,
): Promise<ActionResult<{ logoUrl: string | null }>> {
  try {
    const session = await getSession();
    if (!session) {
      return fail("Não autorizado.");
    }

    await db
      .update(workshopSettings)
      .set({
        logoUrl: logoUrl ? logoUrl.trim() : null,
        updatedAt: new Date(),
      })
      .where(eq(workshopSettings.workshopId, session.workshop.id));

    revalidatePath("/configuracoes");
    return ok({ logoUrl });
  } catch (error) {
    console.error("[mecora] Erro ao atualizar logo da oficina:", error);
    return fail("Não foi possível salvar a logomarca da oficina.");
  }
}
