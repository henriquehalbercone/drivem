import { eq } from "drizzle-orm";
import { db } from "@/db";
import { workshopSettings, workshops } from "@/db/schema";
import { getSession } from "@/lib/auth";
import { WORKSHOP_CONFIG, type WorkshopConfig } from "@/lib/workshop";

export async function getWorkshopConfig(): Promise<WorkshopConfig> {
  try {
    const session = await getSession();
    const workshopId = session?.workshop.id ?? 1;

    let [row] = await db
      .select()
      .from(workshopSettings)
      .where(eq(workshopSettings.workshopId, workshopId))
      .limit(1);

    if (!row) {
      // Se não houver configurações criadas, busca os dados da tabela workshops
      const [w] = await db
        .select()
        .from(workshops)
        .where(eq(workshops.id, workshopId))
        .limit(1);

      const name = w?.name || session?.workshop.name || WORKSHOP_CONFIG.name;
      const email = w?.email || session?.user.email || WORKSHOP_CONFIG.email;
      const phone = w?.phone || WORKSHOP_CONFIG.phone;

      // Cria a linha inicial padrão específica para esta oficina
      [row] = await db
        .insert(workshopSettings)
        .values({
          workshopId,
          name,
          legalName: name,
          phone,
          whatsapp: phone,
          email,
          technician: `${session?.user.name || "Responsável Técnico"} — Consultor Técnico`,
        })
        .returning();
    }
    let conditions: string[] = WORKSHOP_CONFIG.commercialConditions;
    try {
      if (row.commercialConditions) {
        const parsed = JSON.parse(row.commercialConditions);
        if (Array.isArray(parsed)) conditions = parsed;
      }
    } catch {
      // fallback
    }

    return {
      id: row.id,
      name: row.name,
      legalName: row.legalName,
      document: row.document,
      stateRegistration: row.stateRegistration || undefined,
      phone: row.phone,
      whatsapp: row.whatsapp,
      email: row.email,
      website: row.website || undefined,
      pixKey: row.pixKey || WORKSHOP_CONFIG.pixKey,
      pixKeyType: row.pixKeyType || WORKSHOP_CONFIG.pixKeyType,
      pixRecipient: row.pixRecipient || WORKSHOP_CONFIG.pixRecipient,
      address: {
        street: row.street,
        number: row.number,
        complement: row.complement || undefined,
        neighborhood: row.neighborhood,
        city: row.city,
        state: row.state,
        zipCode: row.zipCode,
      },
      technician: row.technician,
      defaultWarranty: row.defaultWarranty,
      commercialConditions: conditions,
      logoUrl: row.logoUrl || undefined,
    };
  } catch (error) {
    console.error("[mecora] Erro ao carregar configurações da oficina, usando fallback:", error);
    return WORKSHOP_CONFIG;
  }
}
