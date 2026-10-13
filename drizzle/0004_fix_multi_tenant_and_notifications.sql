-- Migration 0004: Multi-tenant vehicle plate index and notifications table

-- 1. Permite que veículos com mesma placa sejam cadastrados em oficinas distintas (multi-tenant)
DROP INDEX IF EXISTS "vehicles_plate_unique";
CREATE INDEX IF NOT EXISTS "vehicles_plate_idx" ON "vehicles" USING btree ("plate");

-- 2. Garante coluna SKU em catalog_items
ALTER TABLE "catalog_items" ADD COLUMN IF NOT EXISTS "sku" text DEFAULT '' NOT NULL;

-- 3. Garante colunas de work_order_attachments e work_orders
ALTER TABLE "work_orders" ADD COLUMN IF NOT EXISTS "stock_deducted" boolean DEFAULT false NOT NULL;
ALTER TABLE "work_order_attachments" ADD COLUMN IF NOT EXISTS "workshop_id" integer DEFAULT 1 NOT NULL;
ALTER TABLE "work_order_attachments" ADD COLUMN IF NOT EXISTS "file_key" text DEFAULT '' NOT NULL;
ALTER TABLE "work_order_attachments" ADD COLUMN IF NOT EXISTS "category" text DEFAULT 'avaria' NOT NULL;

-- 4. Criação da tabela de notificações com coluna message
CREATE TABLE IF NOT EXISTS "notifications" (
	"id" serial PRIMARY KEY NOT NULL,
	"workshop_id" integer NOT NULL,
	"title" text NOT NULL,
	"message" text,
	"type" text DEFAULT 'info' NOT NULL,
	"read" boolean DEFAULT false NOT NULL,
	"link" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);

DO $$ BEGIN
	ALTER TABLE "notifications" ADD CONSTRAINT "notifications_workshop_id_workshops_id_fk" FOREIGN KEY ("workshop_id") REFERENCES "public"."workshops"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
	WHEN duplicate_object THEN null;
END $$;

CREATE INDEX IF NOT EXISTS "notifications_workshop_idx" ON "notifications" USING btree ("workshop_id");
CREATE INDEX IF NOT EXISTS "notifications_read_idx" ON "notifications" USING btree ("read");
