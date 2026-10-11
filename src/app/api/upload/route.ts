import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { isCloudflareR2Configured, uploadToR2, deleteFromR2 } from "@/lib/storage";
import { db } from "@/db";
import { workOrderAttachments, workOrders } from "@/db/schema";
import { and, eq } from "drizzle-orm";

const MAX_FILE_SIZE = 15 * 1024 * 1024; // 15MB

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/svg+xml",
  "application/pdf",
  "text/csv",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
]);

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    const workshopId = session?.workshop.id ?? 1;

    if (!isCloudflareR2Configured()) {
      return NextResponse.json(
        {
          ok: false,
          error: "Cloudflare R2 ainda não está configurado. Insira as credenciais no arquivo .env.local para habilitar o upload.",
          code: "R2_NOT_CONFIGURED",
        },
        { status: 503 },
      );
    }

    const formData = await req.formData();
    const file = formData.get("file");
    const category = (formData.get("category") as string) || "geral";
    const workOrderIdRaw = formData.get("workOrderId") as string | null;
    const workOrderId = workOrderIdRaw ? parseInt(workOrderIdRaw, 10) : null;

    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { ok: false, error: "Nenhum arquivo enviado ou formato inválido." },
        { status: 400 },
      );
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { ok: false, error: "Tamanho do arquivo excede o limite permitido de 15MB." },
        { status: 400 },
      );
    }

    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      return NextResponse.json(
        { ok: false, error: `Tipo de arquivo não permitido (${file.type || "desconhecido"}).` },
        { status: 400 },
      );
    }

    const fileBuffer = Buffer.from(await file.arrayBuffer());
    const sanitizedName = file.name.replace(/[^a-zA-Z0-9.-]/g, "_");
    const uniqueKey = `workshops/${workshopId}/${category}/${Date.now()}-${sanitizedName}`;

    const uploadRes = await uploadToR2({
      key: uniqueKey,
      body: fileBuffer,
      contentType: file.type,
      metadata: {
        originalName: sanitizedName,
        category,
        workshopId: String(workshopId),
      },
    });

    let attachmentId: number | null = null;

    if (workOrderId && !isNaN(workOrderId)) {
      const [order] = await db
        .select({ id: workOrders.id })
        .from(workOrders)
        .where(eq(workOrders.id, workOrderId))
        .limit(1);

      if (order) {
        const [inserted] = await db
          .insert(workOrderAttachments)
          .values({
            workshopId,
            workOrderId: order.id,
            fileUrl: uploadRes.url,
            fileName: sanitizedName,
            fileKey: uniqueKey,
            fileType: file.type,
            fileSize: file.size,
            category: (category as "checklist" | "avaria" | "assinatura" | "nota_fiscal" | "outro") || "avaria",
          })
          .returning({ id: workOrderAttachments.id });

        attachmentId = inserted?.id ?? null;
      }
    }

    return NextResponse.json({
      ok: true,
      url: uploadRes.url,
      key: uploadRes.key,
      fileName: sanitizedName,
      fileSize: file.size,
      fileType: file.type,
      attachmentId,
    });
  } catch (error) {
    console.error("[mecora-upload] Erro ao processar upload:", error);
    return NextResponse.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : "Erro interno ao enviar arquivo para o Cloudflare R2.",
      },
      { status: 500 },
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const session = await getSession();
    const workshopId = session?.workshop.id ?? 1;

    const { searchParams } = new URL(req.url);
    const attachmentIdRaw = searchParams.get("id");
    const attachmentId = attachmentIdRaw ? parseInt(attachmentIdRaw, 10) : null;

    if (!attachmentId || isNaN(attachmentId)) {
      return NextResponse.json({ ok: false, error: "ID do anexo inválido." }, { status: 400 });
    }

    const [att] = await db
      .select()
      .from(workOrderAttachments)
      .where(
        and(
          eq(workOrderAttachments.id, attachmentId),
          eq(workOrderAttachments.workshopId, workshopId),
        ),
      )
      .limit(1);

    if (!att) {
      return NextResponse.json({ ok: false, error: "Anexo não encontrado." }, { status: 404 });
    }

    // Tenta remover do Cloudflare R2 se configurado
    if (att.fileKey && isCloudflareR2Configured()) {
      try {
        await deleteFromR2(att.fileKey);
      } catch (r2Err) {
        console.warn("[mecora-upload] Aviso ao remover objeto do R2:", r2Err);
      }
    }

    // Remove do banco de dados D1
    await db.delete(workOrderAttachments).where(eq(workOrderAttachments.id, attachmentId));

    return NextResponse.json({ ok: true, deletedId: attachmentId });
  } catch (error) {
    console.error("[mecora-upload] Erro ao excluir anexo:", error);
    return NextResponse.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : "Erro ao excluir anexo.",
      },
      { status: 500 },
    );
  }
}
