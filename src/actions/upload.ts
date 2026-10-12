"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { workOrderAttachments, workshopSettings } from "@/db/schema";
import { getSession } from "@/lib/auth";
import { deleteFromStorage, isStorageConfigured } from "@/lib/storage";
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

    // Se o storage estiver configurado, remove do bucket
    if (isStorageConfigured() && attachment.fileKey) {
      try {
        await deleteFromStorage(attachment.fileKey);
      } catch (err) {
        console.warn("[drivem] Aviso ao excluir arquivo do Supabase Storage:", err);
      }
    }

    await db
      .delete(workOrderAttachments)
      .where(eq(workOrderAttachments.id, attachment.id));

    revalidatePath(`/ordens/${attachment.workOrderId}`);
    return ok({ deletedId: attachment.id });
  } catch (error) {
    console.error("[drivem] Erro ao excluir anexo:", error);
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
    console.error("[drivem] Erro ao atualizar logo da oficina:", error);
    return fail("Não foi possível salvar a logomarca da oficina.");
  }
}
