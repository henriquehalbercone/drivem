"use server";

import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { mechanics, workshopSettings } from "@/db/schema";
import { getSession } from "@/lib/auth";
import { fail, refreshAll, toInt, type ActionResult } from "@/lib/server-utils";
import type { WorkshopConfig } from "@/lib/workshop";

export async function saveWorkshopSettings(
  input: Partial<WorkshopConfig> & {
    commercialConditionsText?: string;
  },
): Promise<ActionResult> {
  try {
    const session = await getSession();
    const workshopId = session?.workshop.id;
    if (!workshopId) return fail("Sessão expirada. Faça login novamente.");

    const [existing] = await db
      .select()
      .from(workshopSettings)
      .where(eq(workshopSettings.workshopId, workshopId))
      .limit(1);

    const conditions = input.commercialConditionsText
      ? input.commercialConditionsText
          .split("\n")
          .map((l) => l.trim())
          .filter(Boolean)
      : input.commercialConditions || [];

    const data = {
      workshopId,
      name: String(input.name ?? "").trim() || session?.workshop.name || "Minha Oficina",
      legalName: String(input.legalName ?? "").trim(),
      document: String(input.document ?? "").trim(),
      stateRegistration: String(input.stateRegistration ?? "").trim(),
      phone: String(input.phone ?? "").trim(),
      whatsapp: String(input.whatsapp ?? "").trim(),
      email: String(input.email ?? "").trim(),
      website: String(input.website ?? "").trim(),
      pixKey: String(input.pixKey ?? "").trim(),
      pixKeyType: String(input.pixKeyType ?? "Pix").trim(),
      pixRecipient: String(input.pixRecipient ?? "").trim(),
      street: String(input.address?.street ?? "").trim(),
      number: String(input.address?.number ?? "").trim(),
      complement: String(input.address?.complement ?? "").trim(),
      neighborhood: String(input.address?.neighborhood ?? "").trim(),
      city: String(input.address?.city ?? "").trim(),
      state: String(input.address?.state ?? "").trim(),
      zipCode: String(input.address?.zipCode ?? "").trim(),
      technician: String(input.technician ?? "").trim(),
      defaultWarranty: String(input.defaultWarranty ?? "").trim(),
      commercialConditions: JSON.stringify(conditions),
      followupDaysSatisfaction: Math.max(1, Math.min(365, toInt(input.followupDaysSatisfaction, 2))),
      followupDaysWarranty: Math.max(1, Math.min(365, toInt(input.followupDaysWarranty, 30))),
      followupDaysReview: Math.max(1, Math.min(730, toInt(input.followupDaysReview, 180))),
      updatedAt: new Date(),
    };

    if (existing) {
      await db
        .update(workshopSettings)
        .set(data)
        .where(eq(workshopSettings.workshopId, workshopId));
    } else {
      await db.insert(workshopSettings).values(data);
    }

    refreshAll();
    return { ok: true };
  } catch (error) {
    console.error("[mecora] Erro ao salvar configurações:", error);
    return fail("Não foi possível salvar as configurações da oficina.");
  }
}

export type MechanicInput = {
  name: string;
  specialty: string;
  commissionRate: number;
};

export async function saveMechanic(
  id: number | null,
  input: MechanicInput,
): Promise<ActionResult<{ id: number }>> {
  const name = String(input.name ?? "").trim().slice(0, 100);
  const specialty = String(input.specialty ?? "").trim().slice(0, 100);
  const commissionRate = Math.max(0, Math.min(100, toInt(input.commissionRate, 10)));

  if (name.length < 2) {
    return fail("Informe o nome do mecânico.");
  }

  try {
    const session = await getSession();
    const workshopId = session?.workshop.id;
    if (!workshopId) return fail("Sessão expirada. Faça login novamente.");

    if (id) {
      await db
        .update(mechanics)
        .set({ name, specialty, commissionRate })
        .where(and(eq(mechanics.id, id), eq(mechanics.workshopId, workshopId)));
      refreshAll();
      return { ok: true, id };
    }

    const [created] = await db
      .insert(mechanics)
      .values({
        workshopId,
        name,
        specialty,
        commissionRate,
        active: true,
      })
      .returning({ id: mechanics.id });

    refreshAll();
    return { ok: true, id: created.id };
  } catch (error) {
    console.error("[mecora] Erro ao salvar mecânico:", error);
    return fail("Erro ao salvar mecânico.");
  }
}

export async function toggleMechanicActive(id: number, currentActive: boolean): Promise<ActionResult> {
  try {
    const session = await getSession();
    const workshopId = session?.workshop.id;
    if (!workshopId) return fail("Sessão expirada. Faça login novamente.");

    await db
      .update(mechanics)
      .set({ active: !currentActive })
      .where(and(eq(mechanics.id, id), eq(mechanics.workshopId, workshopId)));
    refreshAll();
    return { ok: true };
  } catch (error) {
    console.error("[mecora] Erro ao alterar status do mecânico:", error);
    return fail("Erro ao alterar status.");
  }
}

export async function deleteMechanic(id: number): Promise<ActionResult> {
  try {
    const session = await getSession();
    const workshopId = session?.workshop.id;
    if (!workshopId) return fail("Sessão expirada. Faça login novamente.");

    await db
      .delete(mechanics)
      .where(and(eq(mechanics.id, id), eq(mechanics.workshopId, workshopId)));
    refreshAll();
    return { ok: true };
  } catch (error) {
    console.error("[mecora] Erro ao excluir mecânico:", error);
    return fail("Não foi possível excluir o mecânico.");
  }
}
