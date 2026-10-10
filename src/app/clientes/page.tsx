import Link from "next/link";
import { Search, Users } from "lucide-react";
import { listCustomers } from "@/lib/queries";
import { fmtDate, money, plural, relativeDay } from "@/lib/format";
import { CustomerModalButton } from "@/components/CustomerForms";
import { ImportExcelModalButton } from "@/components/ImportExcelModal";
import { Avatar, Card, EmptyState, PageHeader, Stat } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Clientes e veículos" };

export default async function CustomersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q = "" } = await searchParams;
  const rows = await listCustomers(q);
  const totalVehicles = rows.reduce((s, r) => s + r.vehicleCount, 0);
  const totalSpent = rows.reduce((s, r) => s + r.totalSpent, 0);

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="Clientes e veículos"
        subtitle="Histórico completo de cada cliente e dos veículos atendidos."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <ImportExcelModalButton />
            <CustomerModalButton />
          </div>
        }
      />

      <div className="mb-5 grid gap-4 sm:grid-cols-3">
        <Stat label={q ? "Clientes encontrados" : "Clientes"} value={rows.length} tone="sky" />
        <Stat label="Veículos cadastrados" value={totalVehicles} tone="violet" />
        <Stat label="Receita acumulada" value={money(totalSpent)} tone="emerald" />
      </div>

      <form method="get" className="relative mb-4 w-full sm:w-96">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-stone-400" />
        <input name="q" defaultValue={q} placeholder="Nome, telefone, documento, placa ou modelo…" className="input !pl-9" />
      </form>

      <Card bodyClassName="p-0" className="overflow-hidden">
        {rows.length === 0 ? (
          <EmptyState
            icon={<Users className="size-6" />}
            title="Nenhum cliente encontrado"
            description={q ? "Tente outro termo de busca." : "Cadastre o primeiro cliente da oficina."}
            action={<CustomerModalButton />}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="tbl">
              <thead>
                <tr>
                  <th>Cliente</th>
                  <th>Contato</th>
                  <th className="text-center">Veículos</th>
                  <th className="text-center">Atendimentos</th>
                  <th>Última visita</th>
                  <th className="text-right">Total gasto</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((c) => (
                  <tr key={c.id} className="row-hover">
                    <td>
                      <Link href={`/clientes/${c.id}`} className="flex items-center gap-3">
                        <Avatar name={c.name} />
                        <span className="font-medium hover:text-brand-600">{c.name}</span>
                      </Link>
                    </td>
                    <td className="text-muted">
                      <p>{c.phone || "—"}</p>
                      <p className="max-w-[14rem] truncate text-xs">{c.email}</p>
                    </td>
                    <td className="text-center tabular-nums">{c.vehicleCount}</td>
                    <td className="text-center tabular-nums">{c.orderCount}</td>
                    <td className="whitespace-nowrap text-muted">
                      {c.lastVisit ? (
                        <>
                          {fmtDate(c.lastVisit)}
                          <span className="ml-1 text-xs opacity-70">({relativeDay(c.lastVisit)})</span>
                        </>
                      ) : (
                        "Sem visitas"
                      )}
                    </td>
                    <td className="text-right font-medium tabular-nums">{money(c.totalSpent)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {rows.length > 0 && (
          <div className="border-t border-line bg-stone-50/60 px-5 py-3 text-sm text-muted">
            {rows.length} {plural(rows.length, "cliente", "clientes")}
          </div>
        )}
      </Card>
    </div>
  );
}
