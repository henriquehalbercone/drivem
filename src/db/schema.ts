import {
  index,
  integer,
  real,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";
import type {
  FollowupStatus,
  FollowupType,
  ItemType,
  OsStatus,
  PaymentMethod,
  QuoteStatus,
} from "@/lib/domain";

// Todos os valores monetários são armazenados em centavos (integer).

/* -------------------------- Better Auth Tables -------------------------- */

export const user = sqliteTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: integer("email_verified", { mode: "boolean" }).notNull().default(false),
  image: text("image"),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const session = sqliteTable(
  "session",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    token: text("token").notNull().unique(),
    expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    activeOrganizationId: text("active_organization_id"),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => [index("session_token_idx").on(t.token)],
);

export const account = sqliteTable("account", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: integer("access_token_expires_at", { mode: "timestamp_ms" }),
  refreshTokenExpiresAt: integer("refresh_token_expires_at", { mode: "timestamp_ms" }),
  scope: text("scope"),
  password: text("password"),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const verification = sqliteTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const organization = sqliteTable(
  "organization",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    slug: text("slug").notNull().unique(),
    logo: text("logo"),
    metadata: text("metadata"),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => [index("organization_slug_idx").on(t.slug)],
);

export const member = sqliteTable("member", {
  id: text("id").primaryKey(),
  organizationId: text("organization_id")
    .notNull()
    .references(() => organization.id, { onDelete: "cascade" }),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  role: text("role").notNull().default("member"),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const invitation = sqliteTable(
  "invitation",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    email: text("email").notNull(),
    role: text("role"),
    status: text("status").notNull().default("pending"),
    expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
    inviterId: text("inviter_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => [
    index("invitation_organization_idx").on(t.organizationId),
    index("invitation_email_idx").on(t.email),
  ],
);

/* -------------------------- Multi-Tenancy & Auth Legacy -------------------------- */

export const workshops = sqliteTable("workshops", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  organizationId: text("organization_id"),
  name: text("name").notNull().default("Oficina Central"),
  legalName: text("legal_name").notNull().default("Oficina Central Auto Mecânica & Serviços Ltda."),
  document: text("document").notNull().default("24.891.432/0001-85"),
  phone: text("phone").notNull().default("(11) 3456-7890"),
  email: text("email").notNull().default("contato@oficinacentral.com.br"),
  slug: text("slug").notNull().default("oficina-central"),
  stripeCustomerId: text("stripe_customer_id"),
  stripeSubscriptionId: text("stripe_subscription_id"),
  subscriptionStatus: text("subscription_status")
    .$type<"trialing" | "active" | "past_due" | "canceled" | "unpaid">()
    .default("trialing"),
  trialEndsAt: integer("trial_ends_at", { mode: "timestamp_ms" }),
  currentPeriodEnd: integer("current_period_end", { mode: "timestamp_ms" }),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const users = sqliteTable("users", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  workshopId: integer("workshop_id")
    .notNull()
    .default(1)
    .references(() => workshops.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: text("role").$type<"admin" | "operador" | "mecanico">().notNull().default("admin"),
  active: integer("active", { mode: "boolean" }).notNull().default(true),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const sessions = sqliteTable(
  "sessions",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    token: text("token").notNull().unique(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    workshopId: integer("workshop_id")
      .notNull()
      .default(1)
      .references(() => workshops.id, { onDelete: "cascade" }),
    expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => [index("sessions_token_idx").on(t.token)],
);

/* ----------------------------- Cadastros Base ----------------------------- */

export const customers = sqliteTable("customers", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  workshopId: integer("workshop_id")
    .notNull()
    .default(1)
    .references(() => workshops.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  phone: text("phone").notNull().default(""),
  email: text("email").notNull().default(""),
  document: text("document").notNull().default(""),
  notes: text("notes").notNull().default(""),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const vehicles = sqliteTable(
  "vehicles",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    customerId: integer("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "cascade" }),
    plate: text("plate").notNull(),
    brand: text("brand").notNull(),
    model: text("model").notNull(),
    year: integer("year"),
    color: text("color").notNull().default(""),
    mileage: integer("mileage").notNull().default(0),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => [
    index("vehicles_customer_idx").on(t.customerId),
    uniqueIndex("vehicles_plate_unique").on(t.plate),
  ],
);

export const mechanics = sqliteTable("mechanics", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  workshopId: integer("workshop_id")
    .notNull()
    .default(1)
    .references(() => workshops.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  specialty: text("specialty").notNull().default(""),
  commissionRate: integer("commission_rate").notNull().default(10),
  active: integer("active", { mode: "boolean" }).notNull().default(true),
});

export const catalogItems = sqliteTable("catalog_items", {
  id: integer("id").primaryKey({ autoIncrement: true }),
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
  active: integer("active", { mode: "boolean" }).notNull().default(true),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const quotes = sqliteTable(
  "quotes",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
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
    validUntil: integer("valid_until", { mode: "timestamp_ms" }),
    sentAt: integer("sent_at", { mode: "timestamp_ms" }),
    approvedAt: integer("approved_at", { mode: "timestamp_ms" }),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => [index("quotes_status_idx").on(t.status), index("quotes_public_token_idx").on(t.publicToken)],
);

export const quoteItems = sqliteTable(
  "quote_items",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    quoteId: integer("quote_id")
      .notNull()
      .references(() => quotes.id, { onDelete: "cascade" }),
    catalogItemId: integer("catalog_item_id").references(() => catalogItems.id, {
      onDelete: "set null",
    }),
    type: text("type").$type<ItemType>().notNull(),
    description: text("description").notNull(),
    unit: text("unit").notNull().default("un"),
    quantity: real("quantity").notNull().default(1),
    unitPrice: integer("unit_price").notNull().default(0),
    unitCost: integer("unit_cost").notNull().default(0),
  },
  (t) => [index("quote_items_quote_idx").on(t.quoteId)],
);

export const workOrders = sqliteTable(
  "work_orders",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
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
    fuelLevel: text("fuel_level").notNull().default(""),
    checklist: text("checklist").notNull().default(""),
    discount: integer("discount").notNull().default(0),
    stockDeducted: integer("stock_deducted", { mode: "boolean" }).notNull().default(false),
    signatureUrl: text("signature_url"),
    signedAt: integer("signed_at", { mode: "timestamp_ms" }),
    signedBy: text("signed_by"),
    openedAt: integer("opened_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
    promisedAt: integer("promised_at", { mode: "timestamp_ms" }),
    readyAt: integer("ready_at", { mode: "timestamp_ms" }),
    deliveredAt: integer("delivered_at", { mode: "timestamp_ms" }),
  },
  (t) => [
    index("work_orders_status_idx").on(t.status),
    index("work_orders_customer_idx").on(t.customerId),
    index("work_orders_public_token_idx").on(t.publicToken),
  ],
);

export const workOrderItems = sqliteTable(
  "work_order_items",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    workOrderId: integer("work_order_id")
      .notNull()
      .references(() => workOrders.id, { onDelete: "cascade" }),
    catalogItemId: integer("catalog_item_id").references(() => catalogItems.id, {
      onDelete: "set null",
    }),
    type: text("type").$type<ItemType>().notNull(),
    description: text("description").notNull(),
    unit: text("unit").notNull().default("un"),
    quantity: real("quantity").notNull().default(1),
    unitPrice: integer("unit_price").notNull().default(0),
    unitCost: integer("unit_cost").notNull().default(0),
  },
  (t) => [index("work_order_items_os_idx").on(t.workOrderId)],
);

export const workOrderEvents = sqliteTable(
  "work_order_events",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    workOrderId: integer("work_order_id")
      .notNull()
      .references(() => workOrders.id, { onDelete: "cascade" }),
    kind: text("kind").notNull().default("info"),
    message: text("message").notNull(),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => [index("work_order_events_os_idx").on(t.workOrderId)],
);

export const payments = sqliteTable(
  "payments",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    workOrderId: integer("work_order_id")
      .notNull()
      .references(() => workOrders.id, { onDelete: "cascade" }),
    amount: integer("amount").notNull(),
    method: text("method").$type<PaymentMethod>().notNull().default("pix"),
    paidAt: integer("paid_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => [index("payments_os_idx").on(t.workOrderId)],
);

export const followups = sqliteTable(
  "followups",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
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
    dueAt: integer("due_at", { mode: "timestamp_ms" }).notNull(),
    completedAt: integer("completed_at", { mode: "timestamp_ms" }),
    rating: integer("rating"),
    feedback: text("feedback").notNull().default(""),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => [
    index("followups_status_due_idx").on(t.status, t.dueAt),
    index("followups_os_idx").on(t.workOrderId),
  ],
);

export const workshopSettings = sqliteTable("workshop_settings", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  workshopId: integer("workshop_id")
    .notNull()
    .default(1)
    .references(() => workshops.id, { onDelete: "cascade" }),
  name: text("name").notNull().default(""),
  legalName: text("legal_name").notNull().default(""),
  document: text("document").notNull().default(""),
  stateRegistration: text("state_registration").notNull().default(""),
  phone: text("phone").notNull().default(""),
  whatsapp: text("whatsapp").notNull().default(""),
  email: text("email").notNull().default(""),
  website: text("website").notNull().default(""),
  pixKey: text("pix_key").notNull().default(""),
  pixKeyType: text("pix_key_type").notNull().default("Pix"),
  pixRecipient: text("pix_recipient").notNull().default(""),
  street: text("street").notNull().default(""),
  number: text("number").notNull().default(""),
  complement: text("complement").notNull().default(""),
  neighborhood: text("neighborhood").notNull().default(""),
  city: text("city").notNull().default(""),
  state: text("state").notNull().default(""),
  zipCode: text("zip_code").notNull().default(""),
  technician: text("technician").notNull().default(""),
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
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const workOrderAttachments = sqliteTable(
  "work_order_attachments",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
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
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => [
    index("wo_attachments_os_idx").on(t.workOrderId),
    index("wo_attachments_workshop_idx").on(t.workshopId),
  ],
);

export const workOrderTimeEntries = sqliteTable(
  "work_order_time_entries",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    workshopId: integer("workshop_id")
      .notNull()
      .default(1)
      .references(() => workshops.id, { onDelete: "cascade" }),
    workOrderId: integer("work_order_id")
      .notNull()
      .references(() => workOrders.id, { onDelete: "cascade" }),
    mechanicId: integer("mechanic_id").references(() => mechanics.id, {
      onDelete: "set null",
    }),
    serviceName: text("service_name").notNull(),
    startedAt: integer("started_at", { mode: "timestamp_ms" }).notNull(),
    endedAt: integer("ended_at", { mode: "timestamp_ms" }),
    durationSeconds: integer("duration_seconds").notNull().default(0),
    status: text("status").$type<"running" | "paused" | "completed">().notNull().default("running"),
    notes: text("notes").notNull().default(""),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => [
    index("wo_time_entries_os_idx").on(t.workOrderId),
    index("wo_time_entries_mech_idx").on(t.mechanicId),
  ],
);

export const notifications = sqliteTable(
  "notifications",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    workshopId: integer("workshop_id")
      .notNull()
      .references(() => workshops.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    description: text("description").notNull(),
    link: text("link").notNull(),
    type: text("type").notNull().default("quote_approved"),
    read: integer("read", { mode: "boolean" }).notNull().default(false),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => [
    index("notifications_workshop_idx").on(t.workshopId),
    index("notifications_read_idx").on(t.read),
  ],
);

