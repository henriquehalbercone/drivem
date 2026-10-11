import {
  boolean,
  doublePrecision,
  index,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import type {
  FollowupStatus,
  FollowupType,
  ItemType,
  OsStatus,
  PaymentMethod,
  QuoteStatus,
} from "@/lib/domain";

// Todos os valores monetários são armazenados em centavos (integer).

/* -------------------------- Multi-Tenancy & Auth -------------------------- */

export const workshops = pgTable("workshops", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().default("Oficina Central"),
  legalName: text("legal_name").notNull().default("Oficina Central Auto Mecânica & Serviços Ltda."),
  document: text("document").notNull().default("24.891.432/0001-85"),
  phone: text("phone").notNull().default("(11) 3456-7890"),
  email: text("email").notNull().default("contato@oficinacentral.com.br"),
  slug: text("slug").notNull().default("oficina-central"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  workshopId: integer("workshop_id")
    .notNull()
    .default(1)
    .references(() => workshops.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: text("role").$type<"admin" | "operador" | "mecanico">().notNull().default("admin"),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const sessions = pgTable(
  "sessions",
  {
    id: serial("id").primaryKey(),
    token: text("token").notNull().unique(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    workshopId: integer("workshop_id")
      .notNull()
      .default(1)
      .references(() => workshops.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at").notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("sessions_token_idx").on(t.token)],
);

/* ----------------------------- Cadastros Base ----------------------------- */

export const customers = pgTable("customers", {
  id: serial("id").primaryKey(),
  workshopId: integer("workshop_id")
    .notNull()
    .default(1)
    .references(() => workshops.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  phone: text("phone").notNull().default(""),
  email: text("email").notNull().default(""),
  document: text("document").notNull().default(""),
  notes: text("notes").notNull().default(""),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const vehicles = pgTable(
  "vehicles",
  {
    id: serial("id").primaryKey(),
    customerId: integer("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "cascade" }),
    plate: text("plate").notNull(),
    brand: text("brand").notNull(),
    model: text("model").notNull(),
    year: integer("year"),
    color: text("color").notNull().default(""),
    mileage: integer("mileage").notNull().default(0),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [
    index("vehicles_customer_idx").on(t.customerId),
    uniqueIndex("vehicles_plate_unique").on(t.plate),
  ],
);

export const mechanics = pgTable("mechanics", {
  id: serial("id").primaryKey(),
  workshopId: integer("workshop_id")
    .notNull()
    .default(1)
    .references(() => workshops.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  specialty: text("specialty").notNull().default(""),
  commissionRate: integer("commission_rate").notNull().default(10), // percentagem (ex: 10 = 10%)
  active: boolean("active").notNull().default(true),
});

export const catalogItems = pgTable("catalog_items", {
  id: serial("id").primaryKey(),
  workshopId: integer("workshop_id")
    .notNull()
    .default(1)
    .references(() => workshops.id, { onDelete: "cascade" }),
  type: text("type").$type<ItemType>().notNull(),
  name: text("name").notNull(),
  sku: text("sku").notNull().default(""),
  unit: text("unit").notNull().default("un"),
  price: integer("price").notNull().default(0),
  cost: integer("cost").notNull().default(0),
  stock: integer("stock").notNull().default(0),
  minStock: integer("min_stock").notNull().default(0),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const quotes = pgTable(
  "quotes",
  {
    id: serial("id").primaryKey(),
    workshopId: integer("workshop_id")
      .notNull()
      .default(1)
      .references(() => workshops.id, { onDelete: "cascade" }),
    publicToken: text("public_token").notNull().$defaultFn(() => crypto.randomUUID()),
    customerId: integer("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "cascade" }),
    vehicleId: integer("vehicle_id")
      .notNull()
      .references(() => vehicles.id, { onDelete: "cascade" }),
    status: text("status").$type<QuoteStatus>().notNull().default("rascunho"),
    complaint: text("complaint").notNull().default(""),
    notes: text("notes").notNull().default(""),
    discount: integer("discount").notNull().default(0),
    validUntil: timestamp("valid_until"),
    sentAt: timestamp("sent_at"),
    approvedAt: timestamp("approved_at"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("quotes_status_idx").on(t.status), index("quotes_public_token_idx").on(t.publicToken)],
);

export const quoteItems = pgTable(
  "quote_items",
  {
    id: serial("id").primaryKey(),
    quoteId: integer("quote_id")
      .notNull()
      .references(() => quotes.id, { onDelete: "cascade" }),
    catalogItemId: integer("catalog_item_id").references(() => catalogItems.id, {
      onDelete: "set null",
    }),
    type: text("type").$type<ItemType>().notNull(),
    description: text("description").notNull(),
    unit: text("unit").notNull().default("un"),
    quantity: doublePrecision("quantity").notNull().default(1),
    unitPrice: integer("unit_price").notNull().default(0),
    unitCost: integer("unit_cost").notNull().default(0),
  },
  (t) => [index("quote_items_quote_idx").on(t.quoteId)],
);

export const workOrders = pgTable(
  "work_orders",
  {
    id: serial("id").primaryKey(),
    workshopId: integer("workshop_id")
      .notNull()
      .default(1)
      .references(() => workshops.id, { onDelete: "cascade" }),
    publicToken: text("public_token").notNull().$defaultFn(() => crypto.randomUUID()),
    quoteId: integer("quote_id").references(() => quotes.id, {
      onDelete: "set null",
    }),
    customerId: integer("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "cascade" }),
    vehicleId: integer("vehicle_id")
      .notNull()
      .references(() => vehicles.id, { onDelete: "cascade" }),
    mechanicId: integer("mechanic_id").references(() => mechanics.id, {
      onDelete: "set null",
    }),
    status: text("status").$type<OsStatus>().notNull().default("aguardando"),
    complaint: text("complaint").notNull().default(""),
    diagnosis: text("diagnosis").notNull().default(""),
    notes: text("notes").notNull().default(""),
    mileageIn: integer("mileage_in").notNull().default(0),
    fuelLevel: text("fuel_level").notNull().default(""), // ex: 'vazio', '1/4', '1/2', '3/4', 'cheio'
    checklist: text("checklist").notNull().default(""), // JSON string dos itens verificados e avarias
    discount: integer("discount").notNull().default(0),
    stockDeducted: boolean("stock_deducted").notNull().default(false),
    signatureUrl: text("signature_url"),
    signedAt: timestamp("signed_at"),
    signedBy: text("signed_by"),
    openedAt: timestamp("opened_at").notNull().defaultNow(),
    promisedAt: timestamp("promised_at"),
    readyAt: timestamp("ready_at"),
    deliveredAt: timestamp("delivered_at"),
  },
  (t) => [
    index("work_orders_status_idx").on(t.status),
    index("work_orders_customer_idx").on(t.customerId),
    index("work_orders_public_token_idx").on(t.publicToken),
  ],
);

export const workOrderItems = pgTable(
  "work_order_items",
  {
    id: serial("id").primaryKey(),
    workOrderId: integer("work_order_id")
      .notNull()
      .references(() => workOrders.id, { onDelete: "cascade" }),
    catalogItemId: integer("catalog_item_id").references(() => catalogItems.id, {
      onDelete: "set null",
    }),
    type: text("type").$type<ItemType>().notNull(),
    description: text("description").notNull(),
    unit: text("unit").notNull().default("un"),
    quantity: doublePrecision("quantity").notNull().default(1),
    unitPrice: integer("unit_price").notNull().default(0),
    unitCost: integer("unit_cost").notNull().default(0),
  },
  (t) => [index("work_order_items_os_idx").on(t.workOrderId)],
);

export const workOrderEvents = pgTable(
  "work_order_events",
  {
    id: serial("id").primaryKey(),
    workOrderId: integer("work_order_id")
      .notNull()
      .references(() => workOrders.id, { onDelete: "cascade" }),
    kind: text("kind").notNull().default("info"),
    message: text("message").notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("work_order_events_os_idx").on(t.workOrderId)],
);

export const payments = pgTable(
  "payments",
  {
    id: serial("id").primaryKey(),
    workOrderId: integer("work_order_id")
      .notNull()
      .references(() => workOrders.id, { onDelete: "cascade" }),
    amount: integer("amount").notNull(),
    method: text("method").$type<PaymentMethod>().notNull().default("pix"),
    paidAt: timestamp("paid_at").notNull().defaultNow(),
  },
  (t) => [index("payments_os_idx").on(t.workOrderId)],
);

export const followups = pgTable(
  "followups",
  {
    id: serial("id").primaryKey(),
    workOrderId: integer("work_order_id")
      .notNull()
      .references(() => workOrders.id, { onDelete: "cascade" }),
    customerId: integer("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "cascade" }),
    vehicleId: integer("vehicle_id")
      .notNull()
      .references(() => vehicles.id, { onDelete: "cascade" }),
    type: text("type").$type<FollowupType>().notNull(),
    status: text("status").$type<FollowupStatus>().notNull().default("pendente"),
    dueAt: timestamp("due_at").notNull(),
    completedAt: timestamp("completed_at"),
    rating: integer("rating"),
    feedback: text("feedback").notNull().default(""),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [
    index("followups_status_due_idx").on(t.status, t.dueAt),
    index("followups_os_idx").on(t.workOrderId),
  ],
);

export const workshopSettings = pgTable("workshop_settings", {
  id: serial("id").primaryKey(),
  workshopId: integer("workshop_id")
    .notNull()
    .default(1)
    .references(() => workshops.id, { onDelete: "cascade" }),
  name: text("name").notNull().default("Oficina Central"),
  legalName: text("legal_name").notNull().default("Oficina Central Auto Mecânica & Serviços Ltda."),
  document: text("document").notNull().default("24.891.432/0001-85"),
  stateRegistration: text("state_registration").notNull().default("109.876.543.110"),
  phone: text("phone").notNull().default("(11) 3456-7890"),
  whatsapp: text("whatsapp").notNull().default("(11) 98765-4321"),
  email: text("email").notNull().default("contato@oficinacentral.com.br"),
  website: text("website").notNull().default("www.oficinacentral.com.br"),
  pixKey: text("pix_key").notNull().default("24.891.432/0001-85"),
  pixKeyType: text("pix_key_type").notNull().default("CNPJ"),
  pixRecipient: text("pix_recipient").notNull().default("Oficina Central Ltda"),
  street: text("street").notNull().default("Av. dos Bandeirantes"),
  number: text("number").notNull().default("2450"),
  complement: text("complement").notNull().default("Galpão A"),
  neighborhood: text("neighborhood").notNull().default("Vila Olímpia"),
  city: text("city").notNull().default("São Paulo"),
  state: text("state").notNull().default("SP"),
  zipCode: text("zip_code").notNull().default("04071-000"),
  technician: text("technician").notNull().default("Henrique Halbercone — Consultor Técnico Responsável"),
  defaultWarranty: text("default_warranty").notNull().default("Garantia legal de 90 (noventa) dias para serviços executados e peças novas aplicadas, conforme estabelece o Art. 26 da Lei Federal nº 8.078/1990 (Código de Defesa do Consumidor)."),
  commercialConditions: text("commercial_conditions").notNull().default(
    JSON.stringify([
      "Orçamento preliminar válido pelo prazo indicado a contar da data de emissão.",
      "Formas de pagamento: Pix, Cartão de Débito ou Cartão de Crédito em até 12x.",
      "Havendo necessidade de substituição de componentes adicionais identificados após a desmontagem técnica, será solicitada nova autorização prévia ao cliente.",
      "As peças substituídas ficarão à disposição do proprietário até a entrega do veículo.",
    ])
  ),
  logoUrl: text("logo_url"),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

/* -------------------- Anexos e Arquivos (Cloudflare R2) ------------------- */

export const workOrderAttachments = pgTable(
  "work_order_attachments",
  {
    id: serial("id").primaryKey(),
    workshopId: integer("workshop_id")
      .notNull()
      .default(1)
      .references(() => workshops.id, { onDelete: "cascade" }),
    workOrderId: integer("work_order_id")
      .notNull()
      .references(() => workOrders.id, { onDelete: "cascade" }),
    fileUrl: text("file_url").notNull(),
    fileName: text("file_name").notNull(),
    fileKey: text("file_key").notNull(),
    fileType: text("file_type").notNull().default("image/jpeg"),
    fileSize: integer("file_size").notNull().default(0),
    category: text("category").$type<"checklist" | "avaria" | "assinatura" | "nota_fiscal" | "outro">().notNull().default("avaria"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [
    index("wo_attachments_os_idx").on(t.workOrderId),
    index("wo_attachments_workshop_idx").on(t.workshopId),
  ],
);

