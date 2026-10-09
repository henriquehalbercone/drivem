import { DocumentForm } from "@/components/DocumentForm";
import { PageHeader } from "@/components/ui";
import { getFormOptions } from "@/lib/queries";
import { addDays, toDateInput } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata = { title: "Nova ordem de serviço" };

export default async function NewOrderPage({
  searchParams,
}: {
  searchParams: Promise<{ customerId?: string; vehicleId?: string }>;
}) {
  const sp = await searchParams;
  const opts = await getFormOptions();
  const now = new Date();
  return (
    <div className="animate-fade-up">
      <PageHeader
        back={{ href: "/ordens", label: "Ordens de serviço" }}
        title="Nova ordem de serviço"
        subtitle="Entrada direta no balcão, sem orçamento prévio. Para serviços já aprovados, gere a OS pelo orçamento."
      />
      <DocumentForm
        mode="os"
        customers={opts.customers}
        mechanics={opts.mechanics}
        catalog={opts.catalog}
        defaults={{
          customerId: sp.customerId ? Number(sp.customerId) : undefined,
          vehicleId: sp.vehicleId ? Number(sp.vehicleId) : undefined,
          validUntil: toDateInput(addDays(now, 7)),
          promisedAt: toDateInput(addDays(now, 2)),
        }}
      />
    </div>
  );
}
