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

/* -------------------------- Better Auth Tables -------------------------- */

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const users = user;

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    token: text("token").notNull().unique(),
    expiresAt: timestamp("expires_at").notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    activeOrganizationId: text("active_organization_id"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => [index("session_token_idx").on(t.token)],
);

export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at"),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
    scope: text("scope"),
    idToken: text("id_token"),
    password: text("password"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => [index("account_user_id_idx").on(t.userId)],
);

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const organization = pgTable("organization", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").unique(),
  logo: text("logo"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  metadata: text("metadata"),
});

export const member = pgTable("member", {
  id: text("id").primaryKey(),
  organizationId: text("organization_id")
    .notNull()
    .references(() => organization.id, { onDelete: "cascade" }),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  role: text("role").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const invitation = pgTable("invitation", {
  id: text("id").primaryKey(),
  organizationId: text("organization_id")
    .notNull()
    .references(() => organization.id, { onDelete: "cascade" }),
  email: text("email").notNull(),
  role: text("role"),
  status: text("status").notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  inviterId: text("inviter_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

/* -------------------------- Multi-Tenancy & Oficina -------------------------- */

export const workshops = pgTable("workshops", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().default("Minha Oficina"),
  legalName: text("legal_name").notNull().default("Minha Oficina"),
  document: text("document").notNull().default(""),
  phone: text("phone").notNull().default(""),
  email: text("email").notNull().default(""),
  slug: text("slug").notNull().unique(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
  organizationId: text("organization_id").references(() => organization.id, { onDelete: "set null" }),
  stripeCustomerId: text("stripe_customer_id"),
  stripeSubscriptionId: text("stripe_subscription_id"),
  subscriptionStatus: text("subscription_status").default("trialing"),
  trialEndsAt: timestamp("trial_ends_at"),
  currentPeriodEnd: timestamp("current_period_end"),
});

export const workshopSettings = pgTable("workshop_settings", {
  workshopId: integer("workshop_id")
    .primaryKey()
    .references(() => workshops.id, { onDelete: "cascade" }),
  name: text("name").notNull().default("Minha Oficina"),
  legalName: text("legal_name").notNull().default("Minha Oficina"),
  document: text("document").notNull().default(""),
  stateRegistration: text("state_registration").notNull().default(""),
  phone: text("phone").notNull().default(""),
  whatsapp: text("whatsapp").notNull().default(""),
  email: text("email").notNull().default(""),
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
  technician: text("technician").notNull().default("Responsável Técnico"),
  defaultWarranty: text("default_warranty")
    .notNull()
    .default(
      "Garantia legal de 90 (noventa) dias para serviços executados e peças novas aplicadas, conforme estabelece o Art. 26 da Lei Federal nº 8.078/1990 (Código de Defesa do Consumidor).",
    ),
  commercialConditions: text("commercial_conditions")
    .notNull()
    .default(
      "Orçamento preliminar válido pelo prazo indicado a contar da data de emissão.\nFormas de pagamento: Pix, Cartão de Débito ou Cartão de Crédito em até 12x.\nHavendo necessidade de substituição de componentes adicionais ou serviços complementares identificados após a desmontagem técnica, será solicitada nova autorização prévia ao cliente antes da continuidade da execução.\nAs peças substituídas ficarão à disposição do proprietário até a entrega do veículo.",
    ),
  followupDaysSatisfaction: integer("followup_days_satisfaction").notNull().default(2),
  followupDaysWarranty: integer("followup_days_warranty").notNull().default(30),
  followupDaysReview: integer("followup_days_review").notNull().default(180),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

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
    index("vehicles_plate_idx").on(t.plate),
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
  commissionRate: integer("commission_rate").notNull().default(10),
  active: boolean("active").notNull().default(true),
});

export const catalogItems = pgTable("catalog_items", {
  id: serial("id").primaryKey(),
  workshopId: integer("workshop_id")
    .notNull()
    .default(1)
    .references(() => workshops.id, { onDelete: "cascade" }),
  sku: text("sku").notNull().default(""),
  type: text("type").$type<ItemType>().notNull(),
  name: text("name").notNull(),
  unit: text("unit").notNull().default("un"),
  price: integer("price").notNull().default(0),
  cost: integer("cost").notNull().default(0),
  stock: integer("stock").notNull().default(0),
  minStock: integer("min_stock").notNull().default(0),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

/* ----------------------------- Orçamentos --------------------------------- */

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

/* -------------------------- Ordens de Serviço ----------------------------- */

export const workOrders = pgTable(
  "work_orders",
  {
    id: serial("id").primaryKey(),
    workshopId: integer("workshop_id")
      .notNull()
      .default(1)
      .references(() => workshops.id, { onDelete: "cascade" }),
    publicToken: text("public_token").notNull().$defaultFn(() => crypto.randomUUID()),
    quoteId: integer("quote_id").references(() => quotes.id, { onDelete: "set null" }),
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
    fuelLevel: text("fuel_level").notNull().default("1/2"),
    checklist: text("checklist").notNull().default("{}"),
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
  (t) => [index("work_orders_status_idx").on(t.status), index("work_orders_public_token_idx").on(t.publicToken)],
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
  (t) => [index("work_order_items_order_idx").on(t.workOrderId)],
);

export const workOrderEvents = pgTable(
  "work_order_events",
  {
    id: serial("id").primaryKey(),
    workOrderId: integer("work_order_id")
      .notNull()
      .references(() => workOrders.id, { onDelete: "cascade" }),
    fromStatus: text("from_status").$type<OsStatus>(),
    toStatus: text("to_status").$type<OsStatus>(),
    note: text("note").notNull().default(""),
    kind: text("kind").notNull().default("status"),
    message: text("message").notNull().default(""),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("work_order_events_order_idx").on(t.workOrderId)],
);

export const workOrderTimeEntries = pgTable(
  "work_order_time_entries",
  {
    id: serial("id").primaryKey(),
    workOrderId: integer("work_order_id")
      .notNull()
      .references(() => workOrders.id, { onDelete: "cascade" }),
    mechanicId: integer("mechanic_id")
      .notNull()
      .references(() => mechanics.id, { onDelete: "cascade" }),
    serviceName: text("service_name").notNull().default("Serviço"),
    startedAt: timestamp("started_at").notNull().defaultNow(),
    endedAt: timestamp("ended_at"),
    durationSeconds: integer("duration_seconds").notNull().default(0),
    status: text("status").notNull().default("running"),
    notes: text("notes").notNull().default(""),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("work_order_time_entries_order_idx").on(t.workOrderId)],
);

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
    fileKey: text("file_key").notNull().default(""),
    fileType: text("file_type").notNull().default("image/jpeg"),
    fileSize: integer("file_size").notNull().default(0),
    category: text("category").notNull().default("avaria"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [
    index("wo_attachments_os_idx").on(t.workOrderId),
    index("wo_attachments_workshop_idx").on(t.workshopId),
  ],
);

/* ----------------------------- Financeiro --------------------------------- */

export const payments = pgTable(
  "payments",
  {
    id: serial("id").primaryKey(),
    workOrderId: integer("work_order_id")
      .notNull()
      .references(() => workOrders.id, { onDelete: "cascade" }),
    amount: integer("amount").notNull(),
    method: text("method").$type<PaymentMethod>().notNull(),
    paidAt: timestamp("paid_at").notNull().defaultNow(),
    notes: text("notes").notNull().default(""),
  },
  (t) => [index("payments_order_idx").on(t.workOrderId)],
);

/* ----------------------------- Pós-Atendimento ---------------------------- */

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
    notes: text("notes").notNull().default(""),
  },
  (t) => [index("followups_status_idx").on(t.status)],
);

/* ----------------------------- Notificações ------------------------------- */

export const notifications = pgTable(
  "notifications",
  {
    id: serial("id").primaryKey(),
    workshopId: integer("workshop_id")
      .notNull()
      .references(() => workshops.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    message: text("message"),
    type: text("type").notNull().default("info"),
    read: boolean("read").notNull().default(false),
    link: text("link"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [
    index("notifications_workshop_idx").on(t.workshopId),
    index("notifications_read_idx").on(t.read),
  ],
);
