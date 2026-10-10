import Link from "next/link";
import { LayoutGrid, List, Plus, Search, Tv, Wrench } from "lucide-react";
import { listWorkOrders } from "@/lib/queries";
import { OS_ACTIVE_STATUSES } from "@/lib/domain";
import { dayDiff, fmtDate, money, orderNumber, relativeDay } from "@/lib/format";
import { OrderBoard, type BoardOrder } from "@/components/OrderBoard";
import { Avatar, Card, EmptyState, OsBadge, PageHeader, Plate, cn } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Ordens de serviço" };

export default async function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string; q?: string; status?: string }>;
}) {
  const sp = await searchParams;
  const view = sp.view === "lista" ? "lista" : "quadro";
  const q = sp.q ?? "";
  const status = sp.status ?? "";

  const all = await listWorkOrders({ q });
  const toBoard = (o: (typeof all)[number]): BoardOrder => ({
    id: o.id,
    status: o.status,
    plate: o.plate,
    vehicle: o.vehicle,
    customerName: o.customerName,
    complaint: o.complaint,
    mechanicName: o.mechanicName,
    promisedAt: o.promisedAt,
    deliveredAt: o.deliveredAt,
    total: o.total,
    balance: o.balance,
  });

  const active = all
    .filter((o) => OS_ACTIVE_STATUSES.includes(o.status))
    .sort((a, b) => +new Date(a.promisedAt ?? "2999-01-01") - +new Date(b.promisedAt ?? "2999-01-01"));
  const delivered = all
    .filter((o) => o.status === "entregue" && o.deliveredAt && dayDiff(o.deliveredAt) >= -7)
    .sort((a, b) => +new Date(b.deliveredAt ?? 0) - +new Date(a.deliveredAt ?? 0));

  const listRows = all.filter((o) => {
    if (status === "ativas") return OS_ACTIVE_STATUSES.includes(o.status);
    if (status === "entregue") return o.status === "entregue";
    if (status === "cancelada") return o.status === "cancelada";
    return true;
  });

  const href = (patch: Record<string, string>) => {
    const p = new URLSearchParams();
    const merged = { view, q, status, ...patch };
    for (const [k, v] of Object.entries(merged)) if (v && !(k === "view" && v === "quadro")) p.set(k, v);
    const s = p.toString();
    return s ? `/ordens?${s}` : "/ordens";
  };

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="Ordens de serviço"
        subtitle={
          view === "quadro"
            ? "Arraste os cartões entre as colunas para atualizar o andamento de cada veículo."
            : "Histórico completo de ordens de serviço."
        }
        actions={
          <div className="flex items-center gap-2">
            <Link
              href="/tv"
              target="_blank"
              className="btn btn-secondary inline-flex items-center gap-1.5"
              title="Abrir Painel em Tela Cheia para TV ou Monitor do Pátio"
            >
              <Tv className="size-4 text-violet-600" />
              <span>Modo TV</span>
            </Link>
            <Link href="/ordens/nova" className="btn btn-primary inline-flex items-center gap-1.5">
              <Plus className="size-4" />
              Nova OS
            </Link>
          </div>
        }
      />

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-lg border border-line bg-white p-0.5">
          <Link
            href={href({ view: "quadro", status: "" })}
            className={cn(
              "flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
              view === "quadro" ? "bg-graphite-900 text-white" : "text-muted hover:text-ink",
            )}
          >
            <LayoutGrid className="size-4" />
            Quadro
          </Link>
          <Link
            href={href({ view: "lista" })}
            className={cn(
              "flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
              view === "lista" ? "bg-graphite-900 text-white" : "text-muted hover:text-ink",
            )}
          >
            <List className="size-4" />
            Lista
          </Link>
        </div>

        {view === "lista" && (
          <div className="flex gap-1.5">
            {[
              { k: "", l: "Todas" },
              { k: "ativas", l: "Ativas" },
              { k: "entregue", l: "Entregues" },
              { k: "cancelada", l: "Canceladas" },
            ].map((f) => (
              <Link
                key={f.k}
                href={href({ status: f.k })}
                className={cn(
                  "rounded-full border px-3 py-1.5 text-sm font-medium transition-colors",
                  status === f.k ? "border-graphite-900 bg-graphite-900 text-white" : "border-line bg-white text-muted hover:text-ink",
                )}
              >
                {f.l}
              </Link>
            ))}
          </div>
        )}

        <form method="get" className="relative w-full sm:w-72">
          {view === "lista" && <input type="hidden" name="view" value="lista" />}
          {status && view === "lista" && <input type="hidden" name="status" value={status} />}
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-stone-400" />
          <input name="q" defaultValue={q} placeholder="Placa, cliente, modelo ou nº…" className="input !pl-9" />
        </form>
      </div>

      {view === "quadro" ? (
        active.length === 0 && delivered.length === 0 && q ? (
          <Card>
            <EmptyState icon={<Wrench className="size-6" />} title="Nenhuma OS encontrada" description="Tente buscar por outra placa, cliente ou número." />
          </Card>
        ) : (
          <OrderBoard orders={active.map(toBoard)} delivered={delivered.map(toBoard)} />
        )
      ) : (
        <Card bodyClassName="p-0" className="overflow-hidden">
          {listRows.length === 0 ? (
            <EmptyState icon={<Wrench className="size-6" />} title="Nenhuma OS encontrada" description="Ajuste os filtros ou abra uma nova ordem de serviço." />
          ) : (
            <div className="overflow-x-auto">
              <table className="tbl">
                <thead>
                  <tr>
                    <th>OS</th>
                    <th>Veículo</th>
                    <th>Cliente</th>
                    <th>Mecânico</th>
                    <th>Aberta em</th>
                    <th>Status</th>
                    <th className="text-right">Total</th>
                    <th className="text-right">Saldo</th>
                  </tr>
                </thead>
                <tbody>
                  {listRows.map((o) => (
                    <tr key={o.id} className="row-hover">
                      <td>
                        <Link href={`/ordens/${o.id}`} className="font-semibold hover:text-brand-600">
                          {orderNumber(o.id)}
                        </Link>
                      </td>
                      <td>
                        <div className="flex items-center gap-2.5">
                          <Plate plate={o.plate} size="sm" />
                          <span className="hidden text-muted lg:inline">{o.vehicle}</span>
                        </div>
                      </td>
                      <td>
                        <Link href={`/clientes/${o.customerId}`} className="hover:text-brand-600">
                          {o.customerName}
                        </Link>
                      </td>
                      <td>
                        {o.mechanicName ? (
                          <span className="flex items-center gap-2">
                            <Avatar name={o.mechanicName} size="sm" />
                            <span className="hidden xl:inline">{o.mechanicName.split(" ")[0]}</span>
                          </span>
                        ) : (
                          <span className="text-muted">—</span>
                        )}
                      </td>
                      <td className="whitespace-nowrap text-muted">
                        {fmtDate(o.openedAt)}
                        <span className="ml-1 text-xs opacity-70">({relativeDay(o.openedAt)})</span>
                      </td>
                      <td>
                        <OsBadge status={o.status} />
                      </td>
                      <td className="text-right font-medium tabular-nums">{money(o.total)}</td>
                      <td className={cn("text-right tabular-nums", o.balance > 0 && o.status !== "cancelada" ? "font-medium text-rose-600" : "text-muted")}>
                        {o.status === "cancelada" ? "—" : o.balance > 0 ? money(o.balance) : "Quitada"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {listRows.length > 0 && (
            <div className="border-t border-line bg-stone-50/60 px-5 py-3 text-sm text-muted">
              {listRows.length} {listRows.length === 1 ? "ordem de serviço" : "ordens de serviço"}
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
