import { DocumentForm } from "@/components/DocumentForm";
import { PageHeader } from "@/components/ui";
import { getFormOptions } from "@/lib/queries";
import { addDays, toDateInput } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata = { title: "Novo orçamento" };

export default async function NewQuotePage({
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
        back={{ href: "/orcamentos", label: "Orçamentos" }}
        title="Novo orçamento"
        subtitle="Informe o cliente, o veículo e os serviços e peças previstos."
      />
      <DocumentForm
        mode="orcamento"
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
