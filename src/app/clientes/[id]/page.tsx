import Link from "next/link";
import { notFound } from "next/navigation";
import { FileText, Mail, MessageCircle, Phone, Plus, Wrench } from "lucide-react";
import { getCustomer } from "@/lib/queries";
import { CustomerModalButton, VehicleModalButton } from "@/components/CustomerForms";
import { Avatar, Card, EmptyState, OsBadge, PageHeader, Plate, QuoteBadge, Stat } from "@/components/ui";
import { fmtDate, firstName, money, orderNumber, quoteNumber, relativeDay, whatsappUrl } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const c = Number.isInteger(Number(id)) ? await getCustomer(Number(id)) : null;
  return { title: c?.name ?? "Cliente" };
}

export default async function CustomerDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: raw } = await params;
  const id = Number(raw);
  if (!Number.isInteger(id)) notFound();
  const c = await getCustomer(id);
  if (!c) notFound();

  type Entry =
    | { kind: "os"; id: number; date: Date; plate: string; vehicle: string; complaint: string; total: number; status: (typeof c.orders)[number]["status"]; balance: number }
    | { kind: "quote"; id: number; date: Date; plate: string; vehicle: string; complaint: string; total: number; status: (typeof c.quotes)[number]["status"] };

  const history: Entry[] = [
    ...c.orders.map((o) => ({
      kind: "os" as const,
      id: o.id,
      date: o.openedAt,
      plate: o.plate,
      vehicle: o.vehicle,
      complaint: o.complaint,
      total: o.total,
      status: o.status,
      balance: Math.max(o.total - o.paid, 0),
    })),
    ...c.quotes
      .filter((q) => q.status !== "convertido")
      .map((q) => ({
        kind: "quote" as const,
        id: q.id,
        date: q.createdAt,
        plate: q.plate,
        vehicle: q.vehicle,
        complaint: q.complaint,
        total: q.total,
        status: q.status,
      })),
  ].sort((a, b) => +new Date(b.date) - +new Date(a.date));

  return (
    <div className="animate-fade-up">
      <PageHeader
        back={{ href: "/clientes", label: "Clientes e veículos" }}
        title={
          <span className="flex items-center gap-3">
            <Avatar name={c.name} size="lg" />
            {c.name}
          </span>
        }
        subtitle={`Cliente desde ${fmtDate(c.createdAt)}`}
        actions={
          <>
            {c.phone && (
              <a
                href={whatsappUrl(c.phone, `Olá, ${firstName(c.name)}! Aqui é da oficina.`)}
                target="_blank"
                rel="noreferrer"
                className="btn btn-secondary"
              >
                <MessageCircle className="size-4 text-emerald-600" />
                WhatsApp
              </a>
            )}
            <CustomerModalButton customer={c} />
            <Link href={`/orcamentos/novo?customerId=${c.id}`} className="btn btn-primary">
              <Plus className="size-4" />
              Novo orçamento
            </Link>
          </>
        }
      />

      <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Total gasto" value={money(c.stats.spent)} tone="emerald" />
        <Stat label="Atendimentos" value={c.stats.visits} tone="sky" />
        <Stat label="Ticket médio" value={money(c.stats.avgTicket)} tone="violet" />
        <Stat
          label="Última visita"
          value={c.stats.lastVisit ? fmtDate(c.stats.lastVisit) : "—"}
          tone="amber"
          hint={c.stats.lastVisit ? relativeDay(c.stats.lastVisit) : "Ainda sem atendimentos"}
        />
      </div>

      <div className="grid items-start gap-5 xl:grid-cols-[22rem_1fr]">
        <div className="space-y-5">
          <Card title="Contato">
            <ul className="space-y-3 text-sm">
              <li className="flex items-center gap-2.5">
                <Phone className="size-4 text-stone-400" />
                {c.phone || <span className="text-muted">Não informado</span>}
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="size-4 text-stone-400" />
                <span className="truncate">{c.email || <span className="text-muted">Não informado</span>}</span>
              </li>
              {c.document && (
                <li className="flex items-center gap-2.5 text-muted">
                  <FileText className="size-4 text-stone-400" />
                  {c.document}
                </li>
              )}
            </ul>
            {c.notes && <p className="mt-4 rounded-lg bg-stone-50 px-3 py-2.5 text-sm text-muted">{c.notes}</p>}
          </Card>

          <Card
            title="Veículos"
            description={`${c.vehicles.length} cadastrado(s)`}
            action={<VehicleModalButton customerId={c.id} />}
          >
            {c.vehicles.length === 0 ? (
              <p className="text-sm text-muted">Nenhum veículo cadastrado.</p>
            ) : (
              <ul className="space-y-3">
                {c.vehicles.map((v) => (
                  <li key={v.id} className="flex items-center gap-3 rounded-xl border border-line p-3">
                    <Plate plate={v.plate} />
                    <div className="min-w-0 flex-1 text-sm">
                      <p className="truncate font-medium">
                        {v.brand} {v.model}
                      </p>
                      <p className="truncate text-xs text-muted">
                        {[v.year, v.color, v.mileage ? `${v.mileage.toLocaleString("pt-BR")} km` : null].filter(Boolean).join(" · ")}
                      </p>
                    </div>
                    <VehicleModalButton customerId={c.id} vehicle={v} />
                    <Link
                      href={`/ordens/nova?customerId=${c.id}&vehicleId=${v.id}`}
                      className="btn btn-ghost btn-sm"
                      title="Abrir nova OS para este veículo"
                      aria-label="Abrir nova OS para este veículo"
                    >
                      <Wrench className="size-3.5" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <Card title="Histórico de atendimentos" description="Ordens de serviço e orçamentos" bodyClassName="p-0" className="overflow-hidden">
          {history.length === 0 ? (
            <EmptyState icon={<Wrench className="size-6" />} title="Nenhum atendimento ainda" description="Crie um orçamento ou abra uma OS para este cliente." />
          ) : (
            <div className="overflow-x-auto">
              <table className="tbl">
                <thead>
                  <tr>
                    <th>Documento</th>
                    <th>Veículo</th>
                    <th>Data</th>
                    <th>Status</th>
                    <th className="text-right">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((h) => (
                    <tr key={`${h.kind}-${h.id}`} className="row-hover">
                      <td>
                        <Link
                          href={h.kind === "os" ? `/ordens/${h.id}` : `/orcamentos/${h.id}`}
                          className="font-semibold hover:text-brand-600"
                        >
                          {h.kind === "os" ? orderNumber(h.id) : quoteNumber(h.id)}
                        </Link>
                        <p className="max-w-[16rem] truncate text-xs text-muted">{h.complaint || "—"}</p>
                      </td>
                      <td>
                        <Plate plate={h.plate} size="sm" />
                      </td>
                      <td className="whitespace-nowrap text-muted">{fmtDate(h.date)}</td>
                      <td>{h.kind === "os" ? <OsBadge status={h.status} /> : <QuoteBadge status={h.status} />}</td>
                      <td className="text-right font-medium tabular-nums">{money(h.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
