import { db } from "@/db";
import { workshopSettings } from "@/db/schema";
import { WORKSHOP_CONFIG, type WorkshopConfig } from "@/lib/workshop";

export async function getWorkshopConfig(): Promise<WorkshopConfig> {

  try {
    const rows = await db.select().from(workshopSettings).limit(1);
    if (!rows || rows.length === 0) {
      // Cria a linha inicial padrão
      await db.insert(workshopSettings).values({
        name: WORKSHOP_CONFIG.name,
        legalName: WORKSHOP_CONFIG.legalName,
        document: WORKSHOP_CONFIG.document,
        stateRegistration: WORKSHOP_CONFIG.stateRegistration || "109.876.543.110",
        phone: WORKSHOP_CONFIG.phone,
        whatsapp: WORKSHOP_CONFIG.whatsapp,
        email: WORKSHOP_CONFIG.email,
        website: WORKSHOP_CONFIG.website || "www.oficinacentral.com.br",
        pixKey: WORKSHOP_CONFIG.pixKey,
        pixKeyType: WORKSHOP_CONFIG.pixKeyType,
        pixRecipient: WORKSHOP_CONFIG.pixRecipient,
        street: WORKSHOP_CONFIG.address.street,
        number: WORKSHOP_CONFIG.address.number,
        complement: WORKSHOP_CONFIG.address.complement || "Galpão A",
        neighborhood: WORKSHOP_CONFIG.address.neighborhood,
        city: WORKSHOP_CONFIG.address.city,
        state: WORKSHOP_CONFIG.address.state,
        zipCode: WORKSHOP_CONFIG.address.zipCode,
        technician: WORKSHOP_CONFIG.technician,
        defaultWarranty: WORKSHOP_CONFIG.defaultWarranty,
        commercialConditions: JSON.stringify(WORKSHOP_CONFIG.commercialConditions),
      });
      return WORKSHOP_CONFIG;
    }

    const row = rows[0];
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
