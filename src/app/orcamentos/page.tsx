import Link from "next/link";
import { FileText, Plus, Search } from "lucide-react";
import { getQuoteStatusCounts, listQuotes } from "@/lib/queries";
import { dayDiff, fmtDate, money, quoteNumber, relativeDay } from "@/lib/format";
import { Card, EmptyState, PageHeader, Plate, QuoteBadge, cn } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Orçamentos" };

const FILTERS = [
  { key: "", label: "Todos", count: "todos" },
  { key: "rascunho", label: "Rascunhos", count: "rascunho" },
  { key: "enviado", label: "Enviados", count: "enviado" },
  { key: "aprovado", label: "Aprovados", count: "aprovado" },
  { key: "convertido", label: "Convertidos", count: "convertido" },
  { key: "recusado", label: "Recusados", count: "recusado" },
  { key: "expirado", label: "Expirados", count: "expirado" },
];

export default async function QuotesPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string }>;
}) {
  const sp = await searchParams;
  const status = sp.status ?? "";
  const q = sp.q ?? "";
  const [rows, counts] = await Promise.all([listQuotes({ status, q }), getQuoteStatusCounts()]);
  const sum = rows.reduce((s, r) => s + r.total, 0);

  const href = (s: string) => {
    const p = new URLSearchParams();
    if (s) p.set("status", s);
    if (q) p.set("q", q);
    const qs = p.toString();
    return qs ? `/orcamentos?${qs}` : "/orcamentos";
  };

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="Orçamentos"
        subtitle="Propostas enviadas aos clientes — aprove e transforme em ordem de serviço."
        actions={
          <Link href="/orcamentos/novo" className="btn btn-primary">
            <Plus className="size-4" />
            Novo orçamento
          </Link>
        }
      />

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="scroll-thin -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
          {FILTERS.map((f) => {
            const active = status === f.key;
            return (
              <Link
                key={f.key}
                href={href(f.key)}
                className={cn(
                  "flex items-center gap-2 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors",
                  active
                    ? "border-graphite-900 bg-graphite-900 text-white"
                    : "border-line bg-white text-muted hover:text-ink",
                )}
              >
                {f.label}
                <span className={cn("text-xs tabular-nums", active ? "text-stone-300" : "text-stone-400")}>
                  {counts[f.count] ?? 0}
                </span>
              </Link>
            );
          })}
        </div>
        <form method="get" className="relative w-full sm:w-72">
          {status && <input type="hidden" name="status" value={status} />}
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-stone-400" />
          <input name="q" defaultValue={q} placeholder="Cliente, placa ou nº…" className="input !pl-9" />
        </form>
      </div>

      <Card bodyClassName="p-0" className="overflow-hidden">
        {rows.length === 0 ? (
          <EmptyState
            icon={<FileText className="size-6" />}
            title="Nenhum orçamento encontrado"
            description={q || status ? "Tente ajustar os filtros da busca." : "Crie o primeiro orçamento para começar a jornada do cliente."}
            action={
              <Link href="/orcamentos/novo" className="btn btn-primary">
                <Plus className="size-4" />
                Novo orçamento
              </Link>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="tbl">
              <thead>
                <tr>
                  <th>Nº</th>
                  <th>Cliente</th>
                  <th>Veículo</th>
                  <th className="hidden xl:table-cell">Serviço solicitado</th>
                  <th>Criado</th>
                  <th>Validade</th>
                  <th>Status</th>
                  <th className="text-right">Total</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  const expired = r.status === "enviado" && !!r.validUntil && dayDiff(r.validUntil) < 0;
                  return (
                    <tr key={r.id} className="row-hover">
                      <td>
                        <Link href={`/orcamentos/${r.id}`} className="font-semibold hover:text-brand-600">
                          {quoteNumber(r.id)}
                        </Link>
                      </td>
                      <td>
                        <Link href={`/clientes/${r.customerId}`} className="hover:text-brand-600">
                          {r.customerName}
                        </Link>
                      </td>
                      <td>
                        <div className="flex items-center gap-2.5">
                          <Plate plate={r.plate} size="sm" />
                          <span className="hidden text-muted lg:inline">{r.vehicle}</span>
                        </div>
                      </td>
                      <td className="hidden max-w-[16rem] truncate text-muted xl:table-cell">{r.complaint || "—"}</td>
                      <td className="whitespace-nowrap text-muted">{fmtDate(r.createdAt)}</td>
                      <td className={cn("whitespace-nowrap", expired ? "font-medium text-amber-700" : "text-muted")}>
                        {r.status === "enviado" || r.status === "rascunho" ? (
                          <>
                            {fmtDate(r.validUntil)}
                            <span className="ml-1 text-xs opacity-70">({relativeDay(r.validUntil)})</span>
                          </>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td>
                        <QuoteBadge status={r.status} expired={expired} />
                      </td>
                      <td className="text-right font-medium tabular-nums">{money(r.total)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {rows.length > 0 && (
          <div className="flex items-center justify-between border-t border-line bg-stone-50/60 px-5 py-3 text-sm">
            <span className="text-muted">
              {rows.length} {rows.length === 1 ? "orçamento" : "orçamentos"}
            </span>
            <span className="font-semibold tabular-nums">{money(sum)}</span>
          </div>
        )}
      </Card>
    </div>
  );
}
