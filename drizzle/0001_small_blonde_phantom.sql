CREATE TABLE "workshop_settings" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text DEFAULT 'Oficina Central' NOT NULL,
	"legal_name" text DEFAULT 'Oficina Central Auto Mecânica & Serviços Ltda.' NOT NULL,
	"document" text DEFAULT '24.891.432/0001-85' NOT NULL,
	"state_registration" text DEFAULT '109.876.543.110' NOT NULL,
	"phone" text DEFAULT '(11) 3456-7890' NOT NULL,
	"whatsapp" text DEFAULT '(11) 98765-4321' NOT NULL,
	"email" text DEFAULT 'contato@oficinacentral.com.br' NOT NULL,
	"website" text DEFAULT 'www.oficinacentral.com.br' NOT NULL,
	"pix_key" text DEFAULT '24.891.432/0001-85' NOT NULL,
	"pix_key_type" text DEFAULT 'CNPJ' NOT NULL,
	"pix_recipient" text DEFAULT 'Oficina Central Ltda' NOT NULL,
	"street" text DEFAULT 'Av. dos Bandeirantes' NOT NULL,
	"number" text DEFAULT '2450' NOT NULL,
	"complement" text DEFAULT 'Galpão A' NOT NULL,
	"neighborhood" text DEFAULT 'Vila Olímpia' NOT NULL,
	"city" text DEFAULT 'São Paulo' NOT NULL,
	"state" text DEFAULT 'SP' NOT NULL,
	"zip_code" text DEFAULT '04071-000' NOT NULL,
	"technician" text DEFAULT 'Henrique Halbercone — Consultor Técnico Responsável' NOT NULL,
	"default_warranty" text DEFAULT 'Garantia legal de 90 (noventa) dias para serviços executados e peças novas aplicadas, conforme estabelece o Art. 26 da Lei Federal nº 8.078/1990 (Código de Defesa do Consumidor).' NOT NULL,
	"commercial_conditions" text DEFAULT '["Orçamento preliminar válido pelo prazo indicado a contar da data de emissão.","Formas de pagamento: Pix, Cartão de Débito ou Cartão de Crédito em até 12x.","Havendo necessidade de substituição de componentes adicionais identificados após a desmontagem técnica, será solicitada nova autorização prévia ao cliente.","As peças substituídas ficarão à disposição do proprietário até a entrega do veículo."]' NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "quote_items" ALTER COLUMN "quantity" SET DATA TYPE double precision;--> statement-breakpoint
ALTER TABLE "quote_items" ALTER COLUMN "quantity" SET DEFAULT 1;--> statement-breakpoint
ALTER TABLE "work_order_items" ALTER COLUMN "quantity" SET DATA TYPE double precision;--> statement-breakpoint
ALTER TABLE "work_order_items" ALTER COLUMN "quantity" SET DEFAULT 1;--> statement-breakpoint
ALTER TABLE "mechanics" ADD COLUMN "commission_rate" integer DEFAULT 10 NOT NULL;--> statement-breakpoint
ALTER TABLE "quote_items" ADD COLUMN "unit" text DEFAULT 'un' NOT NULL;--> statement-breakpoint
ALTER TABLE "quotes" ADD COLUMN "public_token" text NOT NULL;--> statement-breakpoint
ALTER TABLE "work_order_items" ADD COLUMN "unit" text DEFAULT 'un' NOT NULL;--> statement-breakpoint
ALTER TABLE "work_orders" ADD COLUMN "public_token" text NOT NULL;--> statement-breakpoint
ALTER TABLE "work_orders" ADD COLUMN "fuel_level" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "work_orders" ADD COLUMN "checklist" text DEFAULT '' NOT NULL;--> statement-breakpoint
CREATE INDEX "quotes_public_token_idx" ON "quotes" USING btree ("public_token");--> statement-breakpoint
CREATE INDEX "work_orders_public_token_idx" ON "work_orders" USING btree ("public_token");