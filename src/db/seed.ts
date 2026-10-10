import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  catalogItems,
  customers,
  followups,
  mechanics,
  payments,
  quoteItems,
  quotes,
  sessions,
  users,
  vehicles,
  workOrderEvents,
  workOrderItems,
  workOrders,
  workshops,
} from "./schema";
import type {
  FollowupType,
  ItemType,
  OsStatus,
  PaymentMethod,
  QuoteStatus,
} from "@/lib/domain";
import { OS_STATUS_META } from "@/lib/domain";

/* -------------------------------------------------------------------------- */
/*  Dados de demonstração — executados automaticamente quando o banco está    */
/*  vazio (primeira visita). Datas são relativas ao momento da execução.      */
/* -------------------------------------------------------------------------- */

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

const globalForSeed = globalThis as typeof globalThis & {
  __mecoraSeeding?: Promise<void>;
  __mecoraSeedDone?: boolean;
};

export function ensureSeed(): Promise<void> {
  if (globalForSeed.__mecoraSeedDone) {
    return Promise.resolve();
  }
  if (!globalForSeed.__mecoraSeeding) {
    globalForSeed.__mecoraSeeding = runSeed()
      .then(() => {
        globalForSeed.__mecoraSeedDone = true;
      })
      .catch((err) => {
        globalForSeed.__mecoraSeeding = undefined;
        throw err;
      });
  }
  return globalForSeed.__mecoraSeeding;
}

const DDL_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS "catalog_items" (
    "id" serial PRIMARY KEY NOT NULL,
    "type" text NOT NULL,
    "name" text NOT NULL,
    "sku" text DEFAULT '' NOT NULL,
    "unit" text DEFAULT 'un' NOT NULL,
    "price" integer DEFAULT 0 NOT NULL,
    "cost" integer DEFAULT 0 NOT NULL,
    "stock" integer DEFAULT 0 NOT NULL,
    "min_stock" integer DEFAULT 0 NOT NULL,
    "active" boolean DEFAULT true NOT NULL,
    "created_at" timestamp DEFAULT now() NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "customers" (
    "id" serial PRIMARY KEY NOT NULL,
    "name" text NOT NULL,
    "phone" text DEFAULT '' NOT NULL,
    "email" text DEFAULT '' NOT NULL,
    "document" text DEFAULT '' NOT NULL,
    "notes" text DEFAULT '' NOT NULL,
    "created_at" timestamp DEFAULT now() NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "vehicles" (
    "id" serial PRIMARY KEY NOT NULL,
    "customer_id" integer NOT NULL,
    "plate" text NOT NULL,
    "brand" text NOT NULL,
    "model" text NOT NULL,
    "year" integer,
    "color" text DEFAULT '' NOT NULL,
    "mileage" integer DEFAULT 0 NOT NULL,
    "created_at" timestamp DEFAULT now() NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "mechanics" (
    "id" serial PRIMARY KEY NOT NULL,
    "name" text NOT NULL,
    "specialty" text DEFAULT '' NOT NULL,
    "commission_rate" integer DEFAULT 10 NOT NULL,
    "active" boolean DEFAULT true NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "quotes" (
    "id" serial PRIMARY KEY NOT NULL,
    "public_token" text DEFAULT '' NOT NULL,
    "customer_id" integer NOT NULL,
    "vehicle_id" integer NOT NULL,
    "status" text DEFAULT 'rascunho' NOT NULL,
    "complaint" text DEFAULT '' NOT NULL,
    "notes" text DEFAULT '' NOT NULL,
    "discount" integer DEFAULT 0 NOT NULL,
    "valid_until" timestamp,
    "sent_at" timestamp,
    "approved_at" timestamp,
    "created_at" timestamp DEFAULT now() NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "quote_items" (
    "id" serial PRIMARY KEY NOT NULL,
    "quote_id" integer NOT NULL,
    "catalog_item_id" integer,
    "type" text NOT NULL,
    "description" text NOT NULL,
    "quantity" double precision DEFAULT 1 NOT NULL,
    "unit" text DEFAULT 'un' NOT NULL,
    "unit_price" integer DEFAULT 0 NOT NULL,
    "unit_cost" integer DEFAULT 0 NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "work_orders" (
    "id" serial PRIMARY KEY NOT NULL,
    "public_token" text DEFAULT '' NOT NULL,
    "quote_id" integer,
    "customer_id" integer NOT NULL,
    "vehicle_id" integer NOT NULL,
    "mechanic_id" integer,
    "status" text DEFAULT 'aguardando' NOT NULL,
    "complaint" text DEFAULT '' NOT NULL,
    "diagnosis" text DEFAULT '' NOT NULL,
    "notes" text DEFAULT '' NOT NULL,
    "mileage_in" integer DEFAULT 0 NOT NULL,
    "fuel_level" text DEFAULT '' NOT NULL,
    "checklist" text DEFAULT '' NOT NULL,
    "discount" integer DEFAULT 0 NOT NULL,
    "stock_deducted" boolean DEFAULT false NOT NULL,
    "opened_at" timestamp DEFAULT now() NOT NULL,
    "promised_at" timestamp,
    "ready_at" timestamp,
    "delivered_at" timestamp
  )`,
  `ALTER TABLE "mechanics" ADD COLUMN IF NOT EXISTS "commission_rate" integer DEFAULT 10 NOT NULL`,
  `ALTER TABLE "work_orders" ADD COLUMN IF NOT EXISTS "fuel_level" text DEFAULT '' NOT NULL`,
  `ALTER TABLE "work_orders" ADD COLUMN IF NOT EXISTS "checklist" text DEFAULT '' NOT NULL`,
  `ALTER TABLE "quotes" ADD COLUMN IF NOT EXISTS "public_token" text DEFAULT '' NOT NULL`,
  `ALTER TABLE "work_orders" ADD COLUMN IF NOT EXISTS "public_token" text DEFAULT '' NOT NULL`,
  `CREATE TABLE IF NOT EXISTS "work_order_items" (
    "id" serial PRIMARY KEY NOT NULL,
    "work_order_id" integer NOT NULL,
    "catalog_item_id" integer,
    "type" text NOT NULL,
    "description" text NOT NULL,
    "quantity" double precision DEFAULT 1 NOT NULL,
    "unit" text DEFAULT 'un' NOT NULL,
    "unit_price" integer DEFAULT 0 NOT NULL,
    "unit_cost" integer DEFAULT 0 NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "work_order_events" (
    "id" serial PRIMARY KEY NOT NULL,
    "work_order_id" integer NOT NULL,
    "kind" text DEFAULT 'info' NOT NULL,
    "message" text NOT NULL,
    "created_at" timestamp DEFAULT now() NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "payments" (
    "id" serial PRIMARY KEY NOT NULL,
    "work_order_id" integer NOT NULL,
    "amount" integer NOT NULL,
    "method" text DEFAULT 'pix' NOT NULL,
    "paid_at" timestamp DEFAULT now() NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "followups" (
    "id" serial PRIMARY KEY NOT NULL,
    "work_order_id" integer NOT NULL,
    "customer_id" integer NOT NULL,
    "vehicle_id" integer NOT NULL,
    "type" text NOT NULL,
    "status" text DEFAULT 'pendente' NOT NULL,
    "due_at" timestamp NOT NULL,
    "completed_at" timestamp,
    "rating" integer,
    "feedback" text DEFAULT '' NOT NULL,
    "created_at" timestamp DEFAULT now() NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "workshop_settings" (
    "id" serial PRIMARY KEY NOT NULL,
    "name" text DEFAULT 'Oficina Central' NOT NULL,
    "legal_name" text DEFAULT 'Oficina Central Auto Mecânica & Serviços Ltda.' NOT NULL,
    "document" text DEFAULT '24.891.432/0001-85' NOT NULL,
    "state_registration" text DEFAULT '109.876.543.110',
    "phone" text DEFAULT '(11) 3456-7890' NOT NULL,
    "whatsapp" text DEFAULT '(11) 98765-4321' NOT NULL,
    "email" text DEFAULT 'contato@oficinacentral.com.br' NOT NULL,
    "website" text DEFAULT 'www.oficinacentral.com.br',
    "pix_key" text DEFAULT '24.891.432/0001-85' NOT NULL,
    "pix_key_type" text DEFAULT 'CNPJ' NOT NULL,
    "pix_recipient" text DEFAULT 'Oficina Central Ltda' NOT NULL,
    "street" text DEFAULT 'Av. dos Bandeirantes' NOT NULL,
    "number" text DEFAULT '2450' NOT NULL,
    "complement" text DEFAULT 'Galpão A',
    "neighborhood" text DEFAULT 'Vila Olímpia' NOT NULL,
    "city" text DEFAULT 'São Paulo' NOT NULL,
    "state" text DEFAULT 'SP' NOT NULL,
    "zip_code" text DEFAULT '04071-000' NOT NULL,
    "technician" text DEFAULT 'Henrique Halbercone — Consultor Técnico Responsável' NOT NULL,
    "default_warranty" text DEFAULT 'Garantia legal de 90 (noventa) dias para serviços executados e peças novas aplicadas, conforme estabelece o Art. 26 da Lei Federal nº 8.078/1990 (Código de Defesa do Consumidor).' NOT NULL,
    "commercial_conditions" text DEFAULT '["Orçamento preliminar válido pelo prazo indicado a contar da data de emissão.","Formas de pagamento: Pix, Cartão de Débito ou Cartão de Crédito em até 12x.","Havendo necessidade de substituição de componentes adicionais identificados após a desmontagem técnica, será solicitada nova autorização prévia ao cliente.","As peças substituídas ficarão à disposição do proprietário até a entrega do veículo."]' NOT NULL,
    "updated_at" timestamp DEFAULT now() NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "workshops" (
    "id" serial PRIMARY KEY NOT NULL,
    "name" text DEFAULT 'Oficina Central' NOT NULL,
    "legal_name" text DEFAULT 'Oficina Central Auto Mecânica & Serviços Ltda.' NOT NULL,
    "document" text DEFAULT '24.891.432/0001-85' NOT NULL,
    "phone" text DEFAULT '(11) 3456-7890' NOT NULL,
    "email" text DEFAULT 'contato@oficinacentral.com.br' NOT NULL,
    "slug" text DEFAULT 'oficina-central' NOT NULL,
    "created_at" timestamp DEFAULT now() NOT NULL,
    "updated_at" timestamp DEFAULT now() NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "users" (
    "id" serial PRIMARY KEY NOT NULL,
    "workshop_id" integer DEFAULT 1 NOT NULL,
    "name" text NOT NULL,
    "email" text NOT NULL,
    "password_hash" text NOT NULL,
    "role" text DEFAULT 'admin' NOT NULL,
    "active" boolean DEFAULT true NOT NULL,
    "created_at" timestamp DEFAULT now() NOT NULL,
    "updated_at" timestamp DEFAULT now() NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "sessions" (
    "id" serial PRIMARY KEY NOT NULL,
    "token" text NOT NULL,
    "user_id" integer NOT NULL,
    "workshop_id" integer DEFAULT 1 NOT NULL,
    "expires_at" timestamp NOT NULL,
    "created_at" timestamp DEFAULT now() NOT NULL
  )`,
  `ALTER TABLE "customers" ADD COLUMN IF NOT EXISTS "workshop_id" integer DEFAULT 1 NOT NULL`,
  `ALTER TABLE "catalog_items" ADD COLUMN IF NOT EXISTS "workshop_id" integer DEFAULT 1 NOT NULL`,
  `ALTER TABLE "mechanics" ADD COLUMN IF NOT EXISTS "workshop_id" integer DEFAULT 1 NOT NULL`,
  `ALTER TABLE "quotes" ADD COLUMN IF NOT EXISTS "workshop_id" integer DEFAULT 1 NOT NULL`,
  `ALTER TABLE "work_orders" ADD COLUMN IF NOT EXISTS "workshop_id" integer DEFAULT 1 NOT NULL`,
  `ALTER TABLE "workshop_settings" ADD COLUMN IF NOT EXISTS "workshop_id" integer DEFAULT 1 NOT NULL`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "vehicles_plate_unique" ON "vehicles" ("plate")`,
];

async function ensureSchema() {
  for (const stmt of DDL_STATEMENTS) {
    try {
      await db.execute(sql.raw(stmt));
    } catch (err) {
      console.warn("[mecora] DDL aviso:", err instanceof Error ? err.message : err);
    }
  }
}

async function runSeed() {
  if (!process.env.DATABASE_URL) {
    await ensureSchema();
  }

  try {
    await db.execute(sql`ALTER TABLE quote_items ALTER COLUMN quantity TYPE double precision`);
    await db.execute(sql`ALTER TABLE work_order_items ALTER COLUMN quantity TYPE double precision`);
  } catch {
    // Colunas já atualizadas ou tabela não exige alteração
  }
  try {
    await db.execute(sql`ALTER TABLE quote_items ADD COLUMN IF NOT EXISTS unit text DEFAULT 'un' NOT NULL`);
    await db.execute(sql`ALTER TABLE work_order_items ADD COLUMN IF NOT EXISTS unit text DEFAULT 'un' NOT NULL`);
  } catch {
    // Colunas já presentes
  }
  try {
    await db.execute(sql`ALTER TABLE quotes ADD COLUMN IF NOT EXISTS public_token text DEFAULT '' NOT NULL`);
    await db.execute(sql`ALTER TABLE work_orders ADD COLUMN IF NOT EXISTS public_token text DEFAULT '' NOT NULL`);
    await db.execute(sql`UPDATE quotes SET public_token = md5(random()::text || id::text) WHERE public_token = '' OR public_token IS NULL`);
    await db.execute(sql`UPDATE work_orders SET public_token = md5(random()::text || id::text) WHERE public_token = '' OR public_token IS NULL`);
  } catch {
    // Colunas já presentes
  }
  try {
    const [w] = await db.select({ id: workshops.id }).from(workshops).where(eq(workshops.id, 1)).limit(1);
    if (!w) {
      await db.insert(workshops).values({
        id: 1,
        name: "Oficina Central",
        legalName: "Oficina Central Auto Mecânica & Serviços Ltda.",
        document: "24.891.432/0001-85",
        phone: "(11) 3456-7890",
        email: "contato@oficinacentral.com.br",
        slug: "oficina-central",
      });
    }
    const [u] = await db.select({ id: users.id }).from(users).where(eq(users.email, "admin@oficina.com.br")).limit(1);
    if (!u) {
      const { hashPassword } = await import("@/lib/auth");
      await db.insert(users).values({
        workshopId: 1,
        name: "Administrador Mecora",
        email: "admin@oficina.com.br",
        passwordHash: hashPassword("admin123"),
        role: "admin",
        active: true,
      });
    }

    const [uDemo] = await db.select({ id: users.id }).from(users).where(eq(users.email, "demo@oficinacentral.com.br")).limit(1);
    if (!uDemo) {
      const { hashPassword } = await import("@/lib/auth");
      await db.insert(users).values({
        workshopId: 1,
        name: "Demonstração Oficina Central",
        email: "demo@oficinacentral.com.br",
        passwordHash: hashPassword("mecora123"),
        role: "admin",
        active: true,
      });
    }
  } catch (err) {
    console.warn("[mecora] Aviso ao inicializar usuário/oficina admin:", err);
  }

  const [{ n }] = await db
    .select({ n: sql<number>`count(*)`.mapWith(Number) })
    .from(customers);
  if (n > 0) return;

  await db.transaction(async (tx) => {
    try {
      await tx.execute(sql`select pg_advisory_xact_lock(727401)`);
    } catch {
      // Ignora se não suportar advisory lock
    }
    const [{ n: again }] = await tx
      .select({ n: sql<number>`count(*)`.mapWith(Number) })
      .from(customers);
    if (again > 0) return;
    await seedAll(tx);
  });
}

const customerData = [
  { name: "Ana Beatriz Ferreira", phone: "(11) 98765-4321", email: "ana.ferreira@email.com", document: "123.456.789-01" },
  { name: "Marcos Oliveira", phone: "(11) 97654-3210", email: "marcos.oliveira@email.com", document: "234.567.890-12" },
  { name: "Juliana Costa", phone: "(11) 96543-2109", email: "ju.costa@email.com", document: "345.678.901-23" },
  { name: "Roberto Almeida", phone: "(11) 95432-1098", email: "roberto.almeida@email.com", document: "456.789.012-34" },
  { name: "Fernanda Lima", phone: "(11) 94321-0987", email: "fernanda.lima@email.com", document: "567.890.123-45" },
  { name: "Paulo Henrique Santos", phone: "(11) 93210-9876", email: "paulo.santos@email.com", document: "678.901.234-56" },
  { name: "Camila Rodrigues", phone: "(11) 92109-8765", email: "camila.rodrigues@email.com", document: "789.012.345-67" },
  { name: "Eduardo Martins", phone: "(11) 91098-7654", email: "eduardo.martins@email.com", document: "890.123.456-78" },
  { name: "Patrícia Gomes", phone: "(11) 98877-6655", email: "patricia.gomes@email.com", document: "901.234.567-89" },
  { name: "Lucas Pereira", phone: "(11) 97766-5544", email: "lucas.pereira@email.com", document: "012.345.678-90" },
  { name: "Transportes Rápido Sul Ltda", phone: "(11) 3344-5566", email: "frota@rapidosul.com.br", document: "12.345.678/0001-90", notes: "Cliente corporativo — faturamento mensal com 15 dias." },
  { name: "Mariana Duarte", phone: "(11) 96655-4433", email: "mariana.duarte@email.com", document: "111.222.333-44" },
];

// [clienteIdx, placa, marca, modelo, ano, cor, km]
const vehicleData: [number, string, string, string, number, string, number][] = [
  [0, "RIO4F21", "Honda", "Civic", 2018, "Prata", 78400],
  [1, "BRA2E19", "Toyota", "Corolla", 2020, "Branco", 52300],
  [2, "FZK7H83", "Volkswagen", "Gol", 2015, "Vermelho", 121900],
  [3, "QWE5J47", "Fiat", "Strada", 2021, "Cinza", 38700],
  [4, "GHT3B62", "Chevrolet", "Onix", 2019, "Preto", 64100],
  [5, "PLM8C05", "Hyundai", "HB20", 2017, "Branco", 93500],
  [6, "JKD1A92", "Jeep", "Compass", 2020, "Preto", 57800],
  [7, "MNB6D38", "Renault", "Duster", 2016, "Prata", 108200],
  [8, "ABC9F74", "Ford", "Ka", 2018, "Azul", 71000],
  [9, "TYU2G56", "Volkswagen", "Polo", 2022, "Cinza", 29400],
  [3, "SDF4K19", "Fiat", "Toro", 2021, "Branco", 44800],
  [10, "LOP7M81", "Fiat", "Fiorino", 2019, "Branco", 96300],
  [10, "VBN3N40", "Volkswagen", "Saveiro", 2017, "Branco", 134700],
  [11, "CXZ5P63", "Nissan", "Kicks", 2019, "Vermelho", 61200],
  [0, "HRV8Q27", "Honda", "HR-V", 2018, "Cinza", 69900],
  [7, "HLX1R95", "Toyota", "Hilux", 2019, "Prata", 88600],
];

const mechanicData = [
  { name: "Carlos Mendes", specialty: "Motor e injeção" },
  { name: "Rafael Souza", specialty: "Suspensão e freios" },
  { name: "Bruno Alves", specialty: "Elétrica e diagnóstico" },
  { name: "Diego Lima", specialty: "Revisões e manutenção geral" },
];

type CatSpec = {
  key: string;
  type: ItemType;
  name: string;
  sku: string;
  unit?: string;
  price: number;
  cost: number;
  stock?: number;
  minStock?: number;
};

const catalogData: CatSpec[] = [
  // Serviços
  { key: "troca_oleo", type: "servico", name: "Troca de óleo e filtro (mão de obra)", sku: "SRV-001", price: 8000, cost: 2500 },
  { key: "revisao_10k", type: "servico", name: "Revisão preventiva 10.000 km", sku: "SRV-002", price: 28000, cost: 9000 },
  { key: "revisao_40k", type: "servico", name: "Revisão completa 40.000 km", sku: "SRV-003", price: 65000, cost: 21000 },
  { key: "alinhamento", type: "servico", name: "Alinhamento e balanceamento", sku: "SRV-004", price: 16000, cost: 4500 },
  { key: "diagnostico", type: "servico", name: "Diagnóstico com scanner", sku: "SRV-005", price: 12000, cost: 2000 },
  { key: "pastilhas_mo", type: "servico", name: "Troca de pastilhas de freio (mão de obra)", sku: "SRV-006", price: 14000, cost: 4500 },
  { key: "discos_mo", type: "servico", name: "Troca de discos de freio (mão de obra)", sku: "SRV-007", price: 18000, cost: 6000 },
  { key: "amortecedor_mo", type: "servico", name: "Troca de amortecedores (mão de obra)", sku: "SRV-008", price: 32000, cost: 10000 },
  { key: "correia_mo", type: "servico", name: "Troca de correia dentada (mão de obra)", sku: "SRV-009", price: 48000, cost: 16000 },
  { key: "higienizacao", type: "servico", name: "Higienização do ar-condicionado", sku: "SRV-010", price: 18000, cost: 5000 },
  { key: "carga_gas", type: "servico", name: "Recarga de gás do ar-condicionado", sku: "SRV-011", price: 25000, cost: 7000 },
  { key: "troca_bateria", type: "servico", name: "Instalação de bateria", sku: "SRV-012", price: 5000, cost: 1000 },
  { key: "hora_tecnica", type: "servico", name: "Hora técnica — elétrica", sku: "SRV-013", price: 15000, cost: 4500 },
  // Peças
  { key: "oleo", type: "peca", name: "Óleo 5W30 sintético (litro)", sku: "PEC-001", unit: "L", price: 4800, cost: 2900, stock: 36, minStock: 12 },
  { key: "filtro_oleo", type: "peca", name: "Filtro de óleo", sku: "PEC-002", price: 3800, cost: 1900, stock: 24, minStock: 8 },
  { key: "filtro_ar", type: "peca", name: "Filtro de ar do motor", sku: "PEC-003", price: 5900, cost: 2800, stock: 14, minStock: 6 },
  { key: "filtro_comb", type: "peca", name: "Filtro de combustível", sku: "PEC-004", price: 7200, cost: 3600, stock: 3, minStock: 5 },
  { key: "filtro_cabine", type: "peca", name: "Filtro de cabine (ar-condicionado)", sku: "PEC-005", price: 5400, cost: 2400, stock: 10, minStock: 5 },
  { key: "pastilha", type: "peca", name: "Pastilha de freio dianteira (jogo)", sku: "PEC-006", price: 18900, cost: 10400, stock: 9, minStock: 4 },
  { key: "disco", type: "peca", name: "Disco de freio dianteiro (par)", sku: "PEC-007", price: 42000, cost: 24800, stock: 4, minStock: 3 },
  { key: "amortecedor", type: "peca", name: "Amortecedor dianteiro", sku: "PEC-008", price: 31000, cost: 18800, stock: 6, minStock: 4 },
  { key: "kit_correia", type: "peca", name: "Kit correia dentada + tensor", sku: "PEC-009", price: 69000, cost: 41000, stock: 2, minStock: 3 },
  { key: "vela", type: "peca", name: "Vela de ignição", sku: "PEC-010", price: 4200, cost: 2100, stock: 28, minStock: 12 },
  { key: "bateria", type: "peca", name: "Bateria 60Ah", sku: "PEC-011", price: 52000, cost: 34000, stock: 4, minStock: 2 },
  { key: "fluido", type: "peca", name: "Fluido de freio DOT4", sku: "PEC-012", price: 3400, cost: 1700, stock: 15, minStock: 6 },
  { key: "aditivo", type: "peca", name: "Aditivo de radiador", sku: "PEC-013", price: 3900, cost: 1800, stock: 0, minStock: 6 },
  { key: "lampada", type: "peca", name: "Lâmpada de farol H7", sku: "PEC-014", price: 4800, cost: 2200, stock: 18, minStock: 6 },
  { key: "palheta", type: "peca", name: "Palheta do limpador (par)", sku: "PEC-015", price: 6900, cost: 3300, stock: 8, minStock: 4 },
  { key: "gas", type: "peca", name: "Gás refrigerante R134a", sku: "PEC-016", price: 9000, cost: 4500, stock: 7, minStock: 3 },
];

type ItemSpec = [key: string, qty: number];

const combos: { complaint: string; items: ItemSpec[] }[] = [
  { complaint: "Revisão periódica dos 10.000 km", items: [["revisao_10k", 1], ["oleo", 4], ["filtro_oleo", 1], ["filtro_ar", 1]] },
  { complaint: "Troca de óleo e filtros", items: [["troca_oleo", 1], ["oleo", 4], ["filtro_oleo", 1]] },
  { complaint: "Freios fazendo barulho ao frear", items: [["pastilhas_mo", 1], ["pastilha", 1], ["fluido", 1]] },
  { complaint: "Carro puxando para a direita", items: [["alinhamento", 1]] },
  { complaint: "Ar-condicionado não gela", items: [["higienizacao", 1], ["carga_gas", 1], ["gas", 1], ["filtro_cabine", 1]] },
  { complaint: "Carro não pega pela manhã", items: [["troca_bateria", 1], ["bateria", 1]] },
  { complaint: "Falha no motor e luz de injeção acesa", items: [["diagnostico", 1], ["vela", 4], ["filtro_comb", 1]] },
  { complaint: "Barulho na suspensão dianteira", items: [["amortecedor_mo", 1], ["amortecedor", 2]] },
  { complaint: "Palhetas ressecadas e farol queimado", items: [["hora_tecnica", 1], ["palheta", 1], ["lampada", 1]] },
  { complaint: "Revisão completa dos 40.000 km", items: [["revisao_40k", 1], ["oleo", 4], ["filtro_oleo", 1], ["filtro_ar", 1], ["filtro_cabine", 1], ["vela", 4], ["fluido", 1]] },
  { complaint: "Troca preventiva da correia dentada", items: [["correia_mo", 1], ["kit_correia", 1], ["aditivo", 1]] },
  { complaint: "Vibração no volante em alta velocidade", items: [["alinhamento", 1], ["diagnostico", 1]] },
];

const promoterFeedback = [
  "Atendimento excelente e serviço entregue antes do prazo.",
  "Muito transparentes no orçamento, sem surpresas na hora de pagar.",
  "Recomendo! Preço justo e equipe atenciosa.",
  "Carro ficou perfeito, adorei receber as atualizações pelo WhatsApp.",
  "",
  "",
];
const passiveFeedback = [
  "Bom serviço, mas o valor ficou um pouco acima do esperado.",
  "Atendimento bom, só demorou um dia a mais que o combinado.",
];
const detractorFeedback = [
  "Demorou muito mais do que o combinado e ninguém avisou.",
  "O barulho voltou depois de poucos dias, precisei retornar.",
  "Achei o valor muito alto comparado ao orçamento inicial.",
];
const returnFeedback = [
  "Veículo funcionando bem, sem nenhum problema.",
  "Tudo certo com o serviço, cliente satisfeito.",
  "Cliente informou que está tudo em ordem.",
];

const STATUS_PATH: Record<OsStatus, OsStatus[]> = {
  aguardando: ["aguardando"],
  diagnostico: ["aguardando", "diagnostico"],
  aguardando_peca: ["aguardando", "diagnostico", "aguardando_peca"],
  execucao: ["aguardando", "diagnostico", "execucao"],
  pronto: ["aguardando", "diagnostico", "execucao", "pronto"],
  entregue: ["aguardando", "diagnostico", "execucao", "pronto", "entregue"],
  cancelada: ["aguardando"],
};

const EVENT_MESSAGE: Record<OsStatus, string> = {
  aguardando: "OS aberta — veículo recebido na oficina",
  diagnostico: "Diagnóstico iniciado",
  aguardando_peca: "Serviço pausado — aguardando chegada de peça",
  execucao: "Serviço iniciado",
  pronto: "Serviço concluído — veículo pronto para retirada",
  entregue: "Veículo entregue ao cliente",
  cancelada: "OS cancelada",
};

async function seedAll(tx: Tx) {
  const rand = rng(20240611);
  const now = Date.now();
  const at = (daysAgo: number, hour = 10) => {
    const d = new Date(now - daysAgo * DAY);
    d.setUTCHours(hour + 3, Math.floor(rand() * 50), 0, 0); // hora local de Brasília ≈ UTC-3
    // Datas passadas nunca ficam no futuro (ex.: "hoje às 09h" rodando de madrugada)
    return daysAgo >= 0 && d.getTime() > now ? new Date(now - HOUR) : d;
  };
  const pick = <T,>(arr: T[]) => arr[Math.floor(rand() * arr.length)];

  /* ----------------------------- cadastros base ---------------------------- */
  const custRows = await tx
    .insert(customers)
    .values(
      customerData.map((c, i) => ({
        ...c,
        notes: (c as { notes?: string }).notes ?? "",
        createdAt: at(200 - i * 12),
      })),
    )
    .returning({ id: customers.id });

  const vehRows = await tx
    .insert(vehicles)
    .values(
      vehicleData.map(([ci, plate, brand, model, year, color, mileage]) => ({
        customerId: custRows[ci].id,
        plate,
        brand,
        model,
        year,
        color,
        mileage,
      })),
    )
    .returning({ id: vehicles.id, customerId: vehicles.customerId });

  const mechRows = await tx
    .insert(mechanics)
    .values(mechanicData)
    .returning({ id: mechanics.id });

  const catRows = await tx
    .insert(catalogItems)
    .values(
      catalogData.map((c) => ({
        type: c.type,
        name: c.name,
        sku: c.sku,
        unit: c.unit ?? "un",
        price: c.price,
        cost: c.cost,
        stock: c.stock ?? 0,
        minStock: c.minStock ?? 0,
      })),
    )
    .returning({ id: catalogItems.id });

  const cat: Record<string, CatSpec & { id: number }> = {};
  catalogData.forEach((c, i) => {
    cat[c.key] = { ...c, id: catRows[i].id };
  });

  const itemRows = (items: ItemSpec[]) =>
    items.map(([key, qty]) => ({
      catalogItemId: cat[key].id,
      type: cat[key].type,
      description: cat[key].name,
      quantity: qty,
      unitPrice: cat[key].price,
      unitCost: cat[key].cost,
    }));
  const subtotal = (items: ItemSpec[]) =>
    items.reduce((s, [k, q]) => s + cat[k].price * q, 0);

  /* ------------------------------- helpers -------------------------------- */
  async function addQuote(o: {
    vehicleIdx: number;
    status: QuoteStatus;
    complaint: string;
    items: ItemSpec[];
    createdAt: Date;
    validUntil: Date;
    approvedAt?: Date | null;
    discount?: number;
  }) {
    const v = vehRows[o.vehicleIdx];
    const [q] = await tx
      .insert(quotes)
      .values({
        customerId: v.customerId,
        vehicleId: v.id,
        publicToken: crypto.randomUUID(),
        status: o.status,
        complaint: o.complaint,
        discount: o.discount ?? 0,
        validUntil: o.validUntil,
        sentAt: o.status === "rascunho" ? null : new Date(o.createdAt.getTime() + 2 * HOUR),
        approvedAt: o.approvedAt ?? null,
        createdAt: o.createdAt,
      })
      .returning({ id: quotes.id });
    await tx.insert(quoteItems).values(itemRows(o.items).map((r) => ({ ...r, quoteId: q.id })));
    return q.id;
  }

  async function addOrder(o: {
    vehicleIdx: number;
    mechanicIdx: number;
    status: OsStatus;
    complaint: string;
    diagnosis?: string;
    items: ItemSpec[];
    openedAt: Date;
    promisedAt?: Date | null;
    readyAt?: Date | null;
    deliveredAt?: Date | null;
    discount?: number;
    quoteId?: number | null;
    payments?: { amount: number; method: PaymentMethod; paidAt: Date }[];
    deductStock?: boolean;
  }) {
    const v = vehRows[o.vehicleIdx];
    const veh = vehicleData[o.vehicleIdx];
    const [os] = await tx
      .insert(workOrders)
      .values({
        quoteId: o.quoteId ?? null,
        customerId: v.customerId,
        vehicleId: v.id,
        mechanicId: mechRows[o.mechanicIdx].id,
        publicToken: crypto.randomUUID(),
        status: o.status,
        complaint: o.complaint,
        diagnosis: o.diagnosis ?? "",
        mileageIn: veh[6] - Math.floor(rand() * 800),
        discount: o.discount ?? 0,
        stockDeducted: !!o.deductStock,
        openedAt: o.openedAt,
        promisedAt: o.promisedAt ?? null,
        readyAt: o.readyAt ?? null,
        deliveredAt: o.deliveredAt ?? null,
      })
      .returning({ id: workOrders.id });

    if (o.items.length) {
      await tx.insert(workOrderItems).values(itemRows(o.items).map((r) => ({ ...r, workOrderId: os.id })));
    }

    // Linha do tempo
    const path = STATUS_PATH[o.status];
    const end = (o.deliveredAt ?? o.readyAt ?? new Date(now)).getTime();
    const start = o.openedAt.getTime();
    const events: { workOrderId: number; kind: string; message: string; createdAt: Date }[] = path.map((st, i) => ({
      workOrderId: os.id,
      kind: "status",
      message:
        st === "aguardando"
          ? EVENT_MESSAGE[st]
          : `Status alterado para ${OS_STATUS_META[st].label}`,
      createdAt: new Date(start + ((end - start) * i) / Math.max(path.length - 1, 1)),
    }));
    if (o.quoteId) {
      events[0].message += ` (a partir do orçamento aprovado)`;
    }
    for (const p of o.payments ?? []) {
      events.push({
        workOrderId: os.id,
        kind: "payment",
        message: `Pagamento de ${(p.amount / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })} recebido`,
        createdAt: p.paidAt,
      });
    }
    await tx.insert(workOrderEvents).values(events);

    if (o.payments?.length) {
      await tx.insert(payments).values(o.payments.map((p) => ({ ...p, workOrderId: os.id })));
    }

    // Pós-atendimento para OS entregues
    if (o.status === "entregue" && o.deliveredAt) {
      await addFollowups(os.id, v.customerId, v.id, o.deliveredAt);
    }
    return os.id;
  }

  async function addFollowups(osId: number, customerId: number, vehicleId: number, deliveredAt: Date) {
    const rows: (typeof followups.$inferInsert)[] = [];
    const base = { workOrderId: osId, customerId, vehicleId };

    // Satisfação (D+2)
    const satDue = new Date(deliveredAt.getTime() + 2 * DAY);
    // Só contatos recentes ficam pendentes; os antigos já foram concluídos.
    if (satDue.getTime() <= now - 6 * DAY) {
      const r = rand();
      const rating = r < 0.38 ? 10 : r < 0.66 ? 9 : r < 0.76 ? 8 : r < 0.84 ? 7 : r < 0.9 ? 6 : r < 0.94 ? 5 : r < 0.97 ? 3 : 1;
      const feedback = rating >= 9 ? pick(promoterFeedback) : rating >= 7 ? pick(passiveFeedback) : pick(detractorFeedback);
      rows.push({
        ...base,
        type: "satisfacao",
        status: "concluido",
        dueAt: satDue,
        completedAt: new Date(satDue.getTime() + Math.floor(rand() * 20) * HOUR),
        rating,
        feedback,
      });
    } else {
      rows.push({ ...base, type: "satisfacao", status: "pendente", dueAt: satDue });
    }

    // Garantia / retorno (D+30)
    const retDue = new Date(deliveredAt.getTime() + 30 * DAY);
    if (retDue.getTime() <= now - 10 * DAY) {
      rows.push({
        ...base,
        type: "retorno",
        status: "concluido",
        dueAt: retDue,
        completedAt: new Date(retDue.getTime() + Math.floor(rand() * 30) * HOUR),
        feedback: pick(returnFeedback),
      });
    } else {
      rows.push({ ...base, type: "retorno", status: "pendente", dueAt: retDue });
    }

    // Revisão preventiva (D+180)
    rows.push({
      ...base,
      type: "revisao" as FollowupType,
      status: "pendente",
      dueAt: new Date(deliveredAt.getTime() + 180 * DAY),
    });

    await tx.insert(followups).values(rows);
  }

  const methods: PaymentMethod[] = ["pix", "pix", "pix", "pix", "credito", "credito", "credito", "debito", "debito", "dinheiro", "boleto"];

  /* ------------------------ histórico (OS entregues) ----------------------- */
  const N = 50;
  const history = Array.from({ length: N }, () => {
    const u = rand();
    const daysAgo = 3 + Math.floor(172 * Math.pow(u, 1.2));
    return {
      daysAgo,
      vehicleIdx: Math.floor(rand() * vehicleData.length),
      combo: pick(combos),
      mechanicIdx: Math.floor(rand() * mechRows.length),
      method: pick(methods),
      approvedQuote: rand() < 0.75,
    };
  }).sort((a, b) => b.daysAgo - a.daysAgo);

  for (const h of history) {
    const deliveredAt = at(h.daysAgo, 16);
    const openedAt = new Date(deliveredAt.getTime() - (1 + Math.floor(rand() * 3)) * DAY);
    const discount = rand() < 0.15 ? Math.round(subtotal(h.combo.items) * 0.05 / 100) * 100 : 0;
    let quoteId: number | null = null;
    if (h.approvedQuote) {
      quoteId = await addQuote({
        vehicleIdx: h.vehicleIdx,
        status: "convertido",
        complaint: h.combo.complaint,
        items: h.combo.items,
        createdAt: new Date(openedAt.getTime() - DAY),
        validUntil: new Date(openedAt.getTime() + 6 * DAY),
        approvedAt: new Date(openedAt.getTime() - 12 * HOUR),
        discount,
      });
    }
    await addOrder({
      vehicleIdx: h.vehicleIdx,
      mechanicIdx: h.mechanicIdx,
      status: "entregue",
      complaint: h.combo.complaint,
      diagnosis: "Serviço executado conforme orçamento. Itens testados antes da entrega.",
      items: h.combo.items,
      openedAt,
      promisedAt: new Date(deliveredAt.getTime() + DAY),
      readyAt: new Date(deliveredAt.getTime() - 2 * HOUR),
      deliveredAt,
      discount,
      quoteId,
      deductStock: true,
      payments: [
        {
          amount: subtotal(h.combo.items) - discount,
          method: h.method,
          paidAt: deliveredAt,
        },
      ],
    });
  }

  // Orçamentos recusados ao longo dos últimos meses
  for (let i = 0; i < 9; i++) {
    const combo = pick(combos);
    const created = at(8 + Math.floor(rand() * 160));
    await addQuote({
      vehicleIdx: Math.floor(rand() * vehicleData.length),
      status: "recusado",
      complaint: combo.complaint,
      items: combo.items,
      createdAt: created,
      validUntil: new Date(created.getTime() + 7 * DAY),
    });
  }

  /* ------------------------- OS em andamento (pátio) ----------------------- */
  const diagNote = "Veículo inspecionado. Aguardando aprovação do cliente para itens adicionais.";

  await addOrder({
    vehicleIdx: 0,
    mechanicIdx: 1,
    status: "aguardando",
    complaint: "Barulho na suspensão dianteira ao passar em lombadas",
    items: [],
    openedAt: at(0, 8),
    promisedAt: at(-2, 17),
  });

  await addOrder({
    vehicleIdx: 6,
    mechanicIdx: 2,
    status: "diagnostico",
    complaint: "Luz de injeção acesa e falha em baixa rotação",
    items: [["diagnostico", 1]],
    openedAt: at(1, 9),
    promisedAt: at(-2, 17),
  });

  await addOrder({
    vehicleIdx: 2,
    mechanicIdx: 1,
    status: "diagnostico",
    complaint: "Freio chiando e pedal baixo",
    items: [["diagnostico", 1]],
    openedAt: at(0, 9),
    promisedAt: at(-1, 17),
  });

  const q4 = await addQuote({
    vehicleIdx: 7,
    status: "convertido",
    complaint: "Troca preventiva da correia dentada",
    items: [["correia_mo", 1], ["kit_correia", 1], ["aditivo", 1]],
    createdAt: at(5, 15),
    validUntil: at(-2, 12),
    approvedAt: at(4, 11),
  });
  await addOrder({
    vehicleIdx: 7,
    mechanicIdx: 0,
    status: "aguardando_peca",
    complaint: "Troca preventiva da correia dentada",
    diagnosis: "Correia com sinais de ressecamento. Kit completo recomendado. Aguardando entrega do kit pelo fornecedor.",
    items: [["correia_mo", 1], ["kit_correia", 1], ["aditivo", 1]],
    openedAt: at(3, 9),
    promisedAt: at(-1, 17),
    quoteId: q4,
  });

  const q5 = await addQuote({
    vehicleIdx: 1,
    status: "convertido",
    complaint: "Revisão completa dos 40.000 km",
    items: combos[9].items,
    createdAt: at(3, 14),
    validUntil: at(-4, 12),
    approvedAt: at(2, 10),
  });
  await addOrder({
    vehicleIdx: 1,
    mechanicIdx: 3,
    status: "execucao",
    complaint: "Revisão completa dos 40.000 km",
    diagnosis: "Checklist de 40 itens em andamento. Sem anormalidades até o momento.",
    items: combos[9].items,
    openedAt: at(1, 8),
    promisedAt: at(-1, 17),
    quoteId: q5,
  });

  const q6 = await addQuote({
    vehicleIdx: 3,
    status: "convertido",
    complaint: "Freios com barulho e vibração ao frear",
    items: [["pastilhas_mo", 1], ["discos_mo", 1], ["pastilha", 1], ["disco", 1], ["fluido", 1]],
    createdAt: at(4, 16),
    validUntil: at(-3, 12),
    approvedAt: at(3, 9),
    discount: 8000,
  });
  await addOrder({
    vehicleIdx: 3,
    mechanicIdx: 1,
    status: "execucao",
    complaint: "Freios com barulho e vibração ao frear",
    diagnosis: "Discos empenados e pastilhas no limite. Troca completa do eixo dianteiro.",
    items: [["pastilhas_mo", 1], ["discos_mo", 1], ["pastilha", 1], ["disco", 1], ["fluido", 1]],
    openedAt: at(2, 9),
    promisedAt: at(0, 17),
    discount: 8000,
    quoteId: q6,
  });

  await addOrder({
    vehicleIdx: 4,
    mechanicIdx: 2,
    status: "execucao",
    complaint: "Ar-condicionado sem gelar e com cheiro forte",
    diagnosis: "Vazamento pequeno no condensador, corrigido. Realizando higienização e recarga.",
    items: combos[4].items,
    openedAt: at(2, 10),
    promisedAt: at(1, 17), // atrasada
  });

  await addOrder({
    vehicleIdx: 5,
    mechanicIdx: 3,
    status: "pronto",
    complaint: "Troca de óleo e filtros",
    diagnosis: diagNote,
    items: combos[1].items.concat([["filtro_ar", 1]]),
    openedAt: at(1, 8),
    promisedAt: at(0, 17),
    readyAt: at(0, 9),
    deductStock: true,
  });

  const polo = combos[7].items;
  await addOrder({
    vehicleIdx: 9,
    mechanicIdx: 1,
    status: "pronto",
    complaint: "Barulho na suspensão dianteira",
    diagnosis: "Amortecedores dianteiros vazando. Trocados e alinhamento recomendado.",
    items: polo,
    openedAt: at(3, 9),
    promisedAt: at(1, 17),
    readyAt: at(1, 15),
    deductStock: true,
    payments: [{ amount: 30000, method: "pix", paidAt: at(3, 11) }],
  });

  // Entregues recentemente (pós-atendimento ativo)
  const hilux = combos[2].items;
  await addOrder({
    vehicleIdx: 15,
    mechanicIdx: 1,
    status: "entregue",
    complaint: "Freios fazendo barulho ao frear",
    diagnosis: "Pastilhas trocadas, fluido substituído.",
    items: hilux,
    openedAt: at(3, 8),
    promisedAt: at(1, 17),
    readyAt: at(1, 14),
    deliveredAt: at(1, 17),
    deductStock: true,
    payments: [{ amount: Math.round(subtotal(hilux) / 2 / 100) * 100, method: "credito", paidAt: at(1, 17) }],
  });

  const toro = combos[0].items;
  await addOrder({
    vehicleIdx: 10,
    mechanicIdx: 3,
    status: "entregue",
    complaint: "Revisão periódica dos 10.000 km",
    diagnosis: "Revisão concluída sem pendências.",
    items: toro,
    openedAt: at(2, 8),
    promisedAt: at(2, 17),
    readyAt: at(2, 13),
    deliveredAt: at(2, 15),
    deductStock: true,
    payments: [{ amount: subtotal(toro), method: "pix", paidAt: at(2, 15) }],
  });

  /* --------------------------- orçamentos em aberto ------------------------ */
  await addQuote({
    vehicleIdx: 13,
    status: "rascunho",
    complaint: "Revisão preventiva dos 60.000 km",
    items: [["revisao_10k", 1], ["oleo", 4], ["filtro_oleo", 1], ["filtro_ar", 1], ["filtro_cabine", 1]],
    createdAt: at(0, 9),
    validUntil: at(-7, 12),
  });

  await addQuote({
    vehicleIdx: 11,
    status: "enviado",
    complaint: "Manutenção preventiva da frota — Fiorino",
    items: [["revisao_40k", 1], ["oleo", 4], ["filtro_oleo", 1], ["filtro_ar", 1], ["pastilha", 1], ["pastilhas_mo", 1]],
    createdAt: at(2, 14),
    validUntil: at(-5, 12),
    discount: 15000,
  });

  await addQuote({
    vehicleIdx: 14,
    status: "enviado",
    complaint: "Ar-condicionado com cheiro forte e pouco gelo",
    items: [["higienizacao", 1], ["filtro_cabine", 1], ["carga_gas", 1], ["gas", 1]],
    createdAt: at(6, 11),
    validUntil: at(-1, 12),
  });

  await addQuote({
    vehicleIdx: 12,
    status: "enviado",
    complaint: "Barulho na suspensão traseira",
    items: [["amortecedor_mo", 1], ["amortecedor", 2], ["alinhamento", 1]],
    createdAt: at(10, 10),
    validUntil: at(2, 12), // expirado
  });

  await addQuote({
    vehicleIdx: 8,
    status: "aprovado",
    complaint: "Carro não pega pela manhã — verificar bateria e alternador",
    items: [["diagnostico", 1], ["troca_bateria", 1], ["bateria", 1]],
    createdAt: at(2, 10),
    validUntil: at(-5, 12),
    approvedAt: at(1, 16),
  });

  await addQuote({
    vehicleIdx: 2,
    status: "aprovado",
    complaint: "Revisão geral e troca de velas",
    items: [["revisao_10k", 1], ["vela", 4], ["filtro_comb", 1], ["oleo", 4], ["filtro_oleo", 1]],
    createdAt: at(3, 15),
    validUntil: at(-4, 12),
    approvedAt: at(2, 9),
  });

  await addQuote({
    vehicleIdx: 1,
    status: "recusado",
    complaint: "Troca de discos e pastilhas dianteiros",
    items: [["discos_mo", 1], ["pastilhas_mo", 1], ["disco", 1], ["pastilha", 1]],
    createdAt: at(12, 11),
    validUntil: at(5, 12),
  });
}
