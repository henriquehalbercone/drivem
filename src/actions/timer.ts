"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { mechanics, workOrderEvents, workOrders, workOrderTimeEntries } from "@/db/schema";
import { requireAuth } from "@/lib/auth";

export async function startTimeEntry(data: {
  workOrderId: number;
  mechanicId?: number | null;
  serviceName: string;
  notes?: string;
}) {
  const session = await requireAuth();

  try {
    const now = new Date();
    const serviceName = data.serviceName.trim() || "Serviço geral";

    // Insere o apontamento com status 'running'
    const [inserted] = await db
      .insert(workOrderTimeEntries)
      .values({
        workshopId: session.workshop.id,
        workOrderId: data.workOrderId,
        mechanicId: data.mechanicId || null,
        serviceName,
        startedAt: now,
        durationSeconds: 0,
        status: "running",
        notes: data.notes || "",
        createdAt: now,
      })
      .returning();

    // Se a OS estiver em 'aguardando' ou 'diagnostico', avança para 'execucao'
    const osList = await db.select().from(workOrders).where(eq(workOrders.id, data.workOrderId)).limit(1);
    if (osList.length > 0) {
      const os = osList[0];
      if (os.status === "aguardando" || os.status === "diagnostico") {
        await db
          .update(workOrders)
          .set({ status: "execucao" })
          .where(eq(workOrders.id, data.workOrderId));
      }
    }

    // Registra evento no histórico da OS
    let mechName = "Mecânico";
    if (data.mechanicId) {
      const mech = await db.select().from(mechanics).where(eq(mechanics.id, data.mechanicId)).limit(1);
      if (mech.length > 0) mechName = mech[0].name;
    }

    await db.insert(workOrderEvents).values({
      workOrderId: data.workOrderId,
      kind: "status",
      message: `⏱️ Início de execução: ${mechName} iniciou "${serviceName}"`,
      createdAt: now,
    });

    revalidatePath(`/ordens/${data.workOrderId}`);
    revalidatePath("/ordens");
    revalidatePath("/tv");
    return { ok: true, id: inserted?.id };
  } catch (error) {
    console.error("[mecora] Erro ao iniciar apontamento de tempo:", error);
    return { ok: false, error: "Falha ao iniciar cronômetro do serviço." };
  }
}

export async function pauseTimeEntry(id: number) {
  await requireAuth();

  try {
    const rows = await db.select().from(workOrderTimeEntries).where(eq(workOrderTimeEntries.id, id)).limit(1);
    if (rows.length === 0) return { ok: false, error: "Apontamento não encontrado." };

    const entry = rows[0];
    const now = new Date();
    const elapsedSinceStart = entry.startedAt
      ? Math.max(0, Math.floor((now.getTime() - new Date(entry.startedAt).getTime()) / 1000))
      : 0;
    const totalDuration = (entry.durationSeconds || 0) + elapsedSinceStart;

    await db
      .update(workOrderTimeEntries)
      .set({
        endedAt: now,
        durationSeconds: totalDuration,
        status: "paused",
      })
      .where(eq(workOrderTimeEntries.id, id));

    const mins = Math.max(1, Math.round(totalDuration / 60));
    await db.insert(workOrderEvents).values({
      workOrderId: entry.workOrderId,
      kind: "info",
      message: `⏸️ Serviço "${entry.serviceName}" pausado (${mins} min decorridos)`,
      createdAt: now,
    });

    revalidatePath(`/ordens/${entry.workOrderId}`);
    revalidatePath("/ordens");
    revalidatePath("/tv");
    return { ok: true };
  } catch (error) {
    console.error("[mecora] Erro ao pausar apontamento:", error);
    return { ok: false, error: "Falha ao pausar cronômetro." };
  }
}

export async function resumeTimeEntry(id: number) {
  await requireAuth();

  try {
    const rows = await db.select().from(workOrderTimeEntries).where(eq(workOrderTimeEntries.id, id)).limit(1);
    if (rows.length === 0) return { ok: false, error: "Apontamento não encontrado." };

    const entry = rows[0];
    const now = new Date();

    await db
      .update(workOrderTimeEntries)
      .set({
        startedAt: now,
        endedAt: null,
        status: "running",
      })
      .where(eq(workOrderTimeEntries.id, id));

    await db.insert(workOrderEvents).values({
      workOrderId: entry.workOrderId,
      kind: "info",
      message: `▶️ Retomada de serviço: "${entry.serviceName}"`,
      createdAt: now,
    });

    revalidatePath(`/ordens/${entry.workOrderId}`);
    revalidatePath("/ordens");
    revalidatePath("/tv");
    return { ok: true };
  } catch (error) {
    console.error("[mecora] Erro ao retomar apontamento:", error);
    return { ok: false, error: "Falha ao retomar cronômetro." };
  }
}

export async function completeTimeEntry(id: number) {
  await requireAuth();

  try {
    const rows = await db.select().from(workOrderTimeEntries).where(eq(workOrderTimeEntries.id, id)).limit(1);
    if (rows.length === 0) return { ok: false, error: "Apontamento não encontrado." };

    const entry = rows[0];
    const now = new Date();
    
    let totalDuration = entry.durationSeconds || 0;
    if (entry.status === "running" && entry.startedAt) {
      const elapsedSinceStart = Math.max(0, Math.floor((now.getTime() - new Date(entry.startedAt).getTime()) / 1000));
      totalDuration += elapsedSinceStart;
    }

    await db
      .update(workOrderTimeEntries)
      .set({
        endedAt: now,
        durationSeconds: totalDuration,
        status: "completed",
      })
      .where(eq(workOrderTimeEntries.id, id));

    const mins = Math.max(1, Math.round(totalDuration / 60));
    await db.insert(workOrderEvents).values({
      workOrderId: entry.workOrderId,
      kind: "info",
      message: `✓ Conclusão: "${entry.serviceName}" finalizado (${mins} min trabalhados)`,
      createdAt: now,
    });

    revalidatePath(`/ordens/${entry.workOrderId}`);
    revalidatePath("/ordens");
    revalidatePath("/tv");
    return { ok: true };
  } catch (error) {
    console.error("[mecora] Erro ao concluir apontamento:", error);
    return { ok: false, error: "Falha ao concluir apontamento." };
  }
}

export async function addManualTimeEntry(data: {
  workOrderId: number;
  mechanicId?: number | null;
  serviceName: string;
  durationMinutes: number;
  notes?: string;
}) {
  const session = await requireAuth();

  try {
    const now = new Date();
    const durationSeconds = Math.max(60, Math.round(data.durationMinutes * 60));
    const startedAt = new Date(now.getTime() - durationSeconds * 1000);
    const serviceName = data.serviceName.trim() || "Serviço avulso";

    await db.insert(workOrderTimeEntries).values({
      workshopId: session.workshop.id,
      workOrderId: data.workOrderId,
      mechanicId: data.mechanicId || null,
      serviceName,
      startedAt,
      endedAt: now,
      durationSeconds,
      status: "completed",
      notes: data.notes || "Lançamento manual",
      createdAt: now,
    });

    let mechName = "Mecânico";
    if (data.mechanicId) {
      const mech = await db.select().from(mechanics).where(eq(mechanics.id, data.mechanicId)).limit(1);
      if (mech.length > 0) mechName = mech[0].name;
    }

    await db.insert(workOrderEvents).values({
      workOrderId: data.workOrderId,
      kind: "info",
      message: `⏱️ Horas registradas: ${mechName} lançou ${data.durationMinutes} min em "${serviceName}"`,
      createdAt: now,
    });

    revalidatePath(`/ordens/${data.workOrderId}`);
    revalidatePath("/ordens");
    revalidatePath("/tv");
    return { ok: true };
  } catch (error) {
    console.error("[mecora] Erro ao lançar horas manuais:", error);
    return { ok: false, error: "Falha ao salvar lançamento manual." };
  }
}

export async function deleteTimeEntry(id: number) {
  await requireAuth();

  try {
    const rows = await db.select().from(workOrderTimeEntries).where(eq(workOrderTimeEntries.id, id)).limit(1);
    if (rows.length === 0) return { ok: false, error: "Apontamento não encontrado." };

    const entry = rows[0];
    await db.delete(workOrderTimeEntries).where(eq(workOrderTimeEntries.id, id));

    revalidatePath(`/ordens/${entry.workOrderId}`);
    revalidatePath("/ordens");
    revalidatePath("/tv");
    return { ok: true };
  } catch (error) {
    console.error("[mecora] Erro ao excluir apontamento:", error);
    return { ok: false, error: "Falha ao excluir registro." };
  }
}
