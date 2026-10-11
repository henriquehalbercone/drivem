CREATE TABLE "work_order_attachments" (
	"id" serial PRIMARY KEY NOT NULL,
	"workshop_id" integer DEFAULT 1 NOT NULL,
	"work_order_id" integer NOT NULL,
	"file_url" text NOT NULL,
	"file_name" text NOT NULL,
	"file_key" text NOT NULL,
	"file_type" text DEFAULT 'image/jpeg' NOT NULL,
	"file_size" integer DEFAULT 0 NOT NULL,
	"category" text DEFAULT 'avaria' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "work_orders" ADD COLUMN "signature_url" text;--> statement-breakpoint
ALTER TABLE "work_orders" ADD COLUMN "signed_at" timestamp;--> statement-breakpoint
ALTER TABLE "work_orders" ADD COLUMN "signed_by" text;--> statement-breakpoint
ALTER TABLE "workshop_settings" ADD COLUMN "logo_url" text;--> statement-breakpoint
ALTER TABLE "work_order_attachments" ADD CONSTRAINT "work_order_attachments_workshop_id_workshops_id_fk" FOREIGN KEY ("workshop_id") REFERENCES "public"."workshops"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "work_order_attachments" ADD CONSTRAINT "work_order_attachments_work_order_id_work_orders_id_fk" FOREIGN KEY ("work_order_id") REFERENCES "public"."work_orders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "wo_attachments_os_idx" ON "work_order_attachments" USING btree ("work_order_id");--> statement-breakpoint
CREATE INDEX "wo_attachments_workshop_idx" ON "work_order_attachments" USING btree ("workshop_id");