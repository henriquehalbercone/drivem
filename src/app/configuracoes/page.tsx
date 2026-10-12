import { asc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { mechanics, customers, vehicles, workOrders, catalogItems } from "@/db/schema";
import { getWorkshopConfig } from "@/lib/workshop-server";
import { getSession } from "@/lib/auth";
import { getWorkshopSubscriptionAction } from "@/actions/subscription";
import { PageHeader } from "@/components/ui";
import { WorkshopSettingsForm } from "@/components/WorkshopSettingsForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Configurações da Oficina" };

export default async function SettingsPage({
  searchParams,
}: {
  searchParams?: Promise<{ tab?: string }>;
}) {
  const sp = searchParams ? await searchParams : {};
  const session = await getSession();
  const workshopId = session?.workshop.id ?? 1;

  const [config, mechList, custCount, vehCount, orderCount, catCount, subDetails] = await Promise.all([
    getWorkshopConfig(),
    db
      .select()
      .from(mechanics)
      .where(eq(mechanics.workshopId, workshopId))
      .orderBy(asc(mechanics.name)),
    db
      .select({ n: sql<number>`count(*)`.mapWith(Number) })
      .from(customers)
      .where(eq(customers.workshopId, workshopId))
      .then((r) => r[0]?.n ?? 0),
    db
      .select({ n: sql<number>`count(*)`.mapWith(Number) })
      .from(vehicles)
      .innerJoin(customers, eq(vehicles.customerId, customers.id))
      .where(eq(customers.workshopId, workshopId))
      .then((r) => r[0]?.n ?? 0),
    db
      .select({ n: sql<number>`count(*)`.mapWith(Number) })
      .from(workOrders)
      .where(eq(workOrders.workshopId, workshopId))
      .then((r) => r[0]?.n ?? 0),
    db
      .select({ n: sql<number>`count(*)`.mapWith(Number) })
      .from(catalogItems)
      .where(eq(catalogItems.workshopId, workshopId))
      .then((r) => r[0]?.n ?? 0),
    getWorkshopSubscriptionAction(),
  ]);

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="Configurações da Oficina"
        subtitle="Gerencie os dados da sua oficina, chave Pix para cobranças, termos de garantia, equipe, backup e assinatura."
      />

      <WorkshopSettingsForm
        initialConfig={config}
        initialTab={sp.tab as any}
        mechanics={mechList}
        backupStats={{
          customers: custCount,
          vehicles: vehCount,
          workOrders: orderCount,
          catalogItems: catCount,
        }}
        subscription={subDetails}
      />
    </div>
  );
}
