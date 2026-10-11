import { sql } from "drizzle-orm";
import { db } from "@/db";
import { workshopSettings } from "@/db/schema";
import { WORKSHOP_CONFIG, type WorkshopConfig } from "@/lib/workshop";

async function ensureTable() {
  try {
    await db.execute(sql.raw(`
      CREATE TABLE IF NOT EXISTS workshop_settings (
        id serial PRIMARY KEY,
        name text NOT NULL DEFAULT 'Oficina Central',
        legal_name text NOT NULL DEFAULT 'Oficina Central Auto Mecânica & Serviços Ltda.',
        document text NOT NULL DEFAULT '24.891.432/0001-85',
        state_registration text DEFAULT '109.876.543.110',
        phone text NOT NULL DEFAULT '(11) 3456-7890',
        whatsapp text NOT NULL DEFAULT '(11) 98765-4321',
        email text NOT NULL DEFAULT 'contato@oficinacentral.com.br',
        website text DEFAULT 'www.oficinacentral.com.br',
        pix_key text NOT NULL DEFAULT '24.891.432/0001-85',
        pix_key_type text NOT NULL DEFAULT 'CNPJ',
        pix_recipient text NOT NULL DEFAULT 'Oficina Central Ltda',
        street text NOT NULL DEFAULT 'Av. dos Bandeirantes',
        number text NOT NULL DEFAULT '2450',
        complement text DEFAULT 'Galpão A',
        neighborhood text NOT NULL DEFAULT 'Vila Olímpia',
        city text NOT NULL DEFAULT 'São Paulo',
        state text NOT NULL DEFAULT 'SP',
        zip_code text NOT NULL DEFAULT '04071-000',
        technician text NOT NULL DEFAULT 'Henrique Halbercone — Consultor Técnico Responsável',
        default_warranty text NOT NULL DEFAULT 'Garantia legal de 90 (noventa) dias para serviços executados e peças novas aplicadas, conforme estabelece o Art. 26 da Lei Federal nº 8.078/1990 (Código de Defesa do Consumidor).',
        commercial_conditions text NOT NULL DEFAULT '["Orçamento preliminar válido pelo prazo indicado a contar da data de emissão.","Formas de pagamento: Pix, Cartão de Débito ou Cartão de Crédito em até 12x.","Havendo necessidade de substituição de componentes adicionais identificados após a desmontagem técnica, será solicitada nova autorização prévia ao cliente.","As peças substituídas ficarão à disposição do proprietário até a entrega do veículo."]',
        updated_at timestamp DEFAULT now() NOT NULL
      )
    `));
  } catch {
    // Tabela já existe ou não pôde ser criada agora
  }
}

export async function getWorkshopConfig(): Promise<WorkshopConfig> {
  await ensureTable();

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
