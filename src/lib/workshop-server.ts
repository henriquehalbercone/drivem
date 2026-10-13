import { cache } from "react";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { workshopSettings, workshops } from "@/db/schema";
import { getSession } from "@/lib/auth";
import { WORKSHOP_CONFIG, type WorkshopConfig } from "@/lib/workshop";

export const getWorkshopConfig = cache(async (explicitWorkshopId?: number): Promise<WorkshopConfig> => {
  try {
    const session = await getSession().catch(() => null);
    let workshopId = explicitWorkshopId || session?.workshop?.id;

    if (!workshopId) {
      const [first] = await db.select({ id: workshops.id }).from(workshops).limit(1);
      workshopId = first?.id || 2;
    }

    const finalWorkshopId: number = Number(workshopId || 2);

    let [row] = await db
      .select()
      .from(workshopSettings)
      .where(eq(workshopSettings.workshopId, finalWorkshopId))
      .limit(1);

    if (!row) {
      // Se não houver configurações criadas, busca os dados da tabela workshops
      const [w] = await db
        .select()
        .from(workshops)
        .where(eq(workshops.id, finalWorkshopId))
        .limit(1);

      if (w) {
        const name = w.name || session?.workshop?.name || WORKSHOP_CONFIG.name;
        const email = w.email || session?.user?.email || WORKSHOP_CONFIG.email;
        const phone = w.phone || WORKSHOP_CONFIG.phone;

        // Cria a linha inicial padrão específica para esta oficina
        [row] = await db
          .insert(workshopSettings)
          .values({
            workshopId: w.id,
            name,
            legalName: name,
            phone,
            whatsapp: phone,
            email,
            technician: `${session?.user?.name || "Responsável Técnico"} — Consultor Técnico`,
          })
          .returning();
      }
    }

    if (!row) {
      return {
        name: session?.workshop?.name || "Auto Mecânica Halbercone",
        legalName: "Auto Mecânica Halbercone",
        document: "",
        phone: "",
        whatsapp: "",
        email: "",
        pixKey: "",
        pixKeyType: "Pix",
        pixRecipient: "",
        address: {
          street: "",
          number: "",
          neighborhood: "",
          city: "",
          state: "",
          zipCode: "",
        },
        technician: "Responsável Técnico",
        defaultWarranty: WORKSHOP_CONFIG.defaultWarranty,
        commercialConditions: WORKSHOP_CONFIG.commercialConditions,
      };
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
      name: row.name || session?.workshop?.name || "Auto Mecânica Halbercone",
      legalName: row.legalName || row.name || session?.workshop?.name || "Auto Mecânica Halbercone",
      document: row.document || "",
      stateRegistration: row.stateRegistration || "",
      phone: row.phone || "",
      whatsapp: row.whatsapp || row.phone || "",
      email: row.email || session?.user?.email || "",
      website: row.website || "",
      pixKey: row.pixKey || "",
      pixKeyType: row.pixKeyType || "Pix",
      pixRecipient: row.pixRecipient || "",
      address: {
        street: row.street || "",
        number: row.number || "",
        complement: row.complement || "",
        neighborhood: row.neighborhood || "",
        city: row.city || "",
        state: row.state || "",
        zipCode: row.zipCode || "",
      },
      technician: row.technician || `${session?.user?.name || "Responsável Técnico"} — Consultor Técnico`,
      defaultWarranty: row.defaultWarranty || WORKSHOP_CONFIG.defaultWarranty,
      commercialConditions: conditions,
      logoUrl: row.logoUrl || undefined,
      followupDaysSatisfaction: row.followupDaysSatisfaction ?? 2,
      followupDaysWarranty: row.followupDaysWarranty ?? 30,
      followupDaysReview: row.followupDaysReview ?? 180,
    };
  } catch (error) {
    console.error("[drivem] Erro ao carregar configurações da oficina:", error);
    return {
      name: "Auto Mecânica Halbercone",
      legalName: "Auto Mecânica Halbercone",
      document: "",
      phone: "",
      whatsapp: "",
      email: "",
      pixKey: "",
      pixKeyType: "Pix",
      pixRecipient: "",
      address: {
        street: "",
        number: "",
        neighborhood: "",
        city: "",
        state: "",
        zipCode: "",
      },
      technician: "Responsável Técnico",
      defaultWarranty: WORKSHOP_CONFIG.defaultWarranty,
      commercialConditions: WORKSHOP_CONFIG.commercialConditions,
    };
  }
});
