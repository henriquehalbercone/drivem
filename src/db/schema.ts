import {
  boolean,
  doublePrecision,
  index,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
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

export const customers = pgTable("customers", {
  id: serial("id").primaryKey(),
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
  (t) => [index("vehicles_customer_idx").on(t.customerId)],
);

export const mechanics = pgTable("mechanics", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  specialty: text("specialty").notNull().default(""),
  commissionRate: integer("commission_rate").notNull().default(10), // percentagem (ex: 10 = 10%)
  active: boolean("active").notNull().default(true),
});

export const catalogItems = pgTable("catalog_items", {
  id: serial("id").primaryKey(),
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
  (t) => [index("quotes_status_idx").on(t.status)],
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
    openedAt: timestamp("opened_at").notNull().defaultNow(),
    promisedAt: timestamp("promised_at"),
    readyAt: timestamp("ready_at"),
    deliveredAt: timestamp("delivered_at"),
  },
  (t) => [
    index("work_orders_status_idx").on(t.status),
    index("work_orders_customer_idx").on(t.customerId),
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
