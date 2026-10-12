import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { mechanics } from "@/db/schema";
import { getWorkshopConfig } from "@/lib/workshop-server";
import { getSession } from "@/lib/auth";
import { PageHeader } from "@/components/ui";
import { WorkshopSettingsForm } from "@/components/WorkshopSettingsForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Configurações da Oficina" };

export default async function SettingsPage() {
  const session = await getSession();
  const workshopId = session?.workshop.id ?? 1;

  const [config, mechList] = await Promise.all([
    getWorkshopConfig(),
    db
      .select()
      .from(mechanics)
      .where(eq(mechanics.workshopId, workshopId))
      .orderBy(asc(mechanics.name)),
  ]);

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="Configurações da Oficina"
        subtitle="Gerencie os dados da sua oficina, chave Pix para cobranças, termos de garantia e a equipe de mecânicos."
      />

      <WorkshopSettingsForm initialConfig={config} mechanics={mechList} />
    </div>
  );
}
