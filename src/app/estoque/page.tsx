import Link from "next/link";
import { AlertTriangle, Boxes, PackageX, Search, Wallet } from "lucide-react";
import { getCatalogSummary, listCatalog } from "@/lib/queries";
import { money } from "@/lib/format";
import { CatalogTable, NewCatalogItemButton } from "@/components/CatalogManager";
import { Card, EmptyState, PageHeader, Stat, cn } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Estoque e serviços" };

export default async function StockPage({
  searchParams,
}: {
  searchParams: Promise<{ tipo?: string; filtro?: string; q?: string }>;
}) {
  const sp = await searchParams;
  const tipo = sp.tipo ?? "";
  const low = sp.filtro === "baixo";
  const q = sp.q ?? "";

  const [items, summary] = await Promise.all([
    listCatalog({ type: tipo, low, q }),
    getCatalogSummary(),
  ]);

  const href = (patch: { tipo?: string; filtro?: string }) => {
    const p = new URLSearchParams();
    const merged = { tipo, filtro: low ? "baixo" : "", q, ...patch };
    for (const [k, v] of Object.entries(merged)) if (v) p.set(k, v);
    const s = p.toString();
    return s ? `/estoque?${s}` : "/estoque";
  };

  const chips = [
    { label: "Todos", active: !tipo && !low, href: href({ tipo: "", filtro: "" }) },
    { label: "Peças", active: tipo === "peca" && !low, href: href({ tipo: "peca", filtro: "" }) },
    { label: "Serviços", active: tipo === "servico", href: href({ tipo: "servico", filtro: "" }) },
    { label: "Estoque baixo", active: low, href: href({ tipo: "", filtro: "baixo" }) },
  ];

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="Estoque e serviços"
        subtitle="Catálogo de peças e serviços usado nos orçamentos. A baixa de estoque é automática quando a OS fica pronta."
        actions={<NewCatalogItemButton />}
      />

      <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat
          label="Itens no catálogo"
          value={summary.total}
          tone="sky"
          icon={<Boxes className="size-4" />}
          hint={`${summary.parts} peças · ${summary.services} serviços`}
        />
        <Stat
          label="Valor em estoque (custo)"
          value={money(summary.stockValue)}
          tone="emerald"
          icon={<Wallet className="size-4" />}
        />
        <Stat
          label="Estoque baixo"
          value={summary.low}
          tone="amber"
          icon={<AlertTriangle className="size-4" />}
          href="/estoque?filtro=baixo"
          hint="Peças abaixo do mínimo"
        />
        <Stat
          label="Sem estoque"
          value={summary.out}
          tone="rose"
          icon={<PackageX className="size-4" />}
          hint="Reponha antes de aprovar novos serviços"
        />
      </div>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {chips.map((c) => (
            <Link
              key={c.label}
              href={c.href}
              className={cn(
                "rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors",
                c.active ? "border-graphite-900 bg-graphite-900 text-white" : "border-line bg-white text-muted hover:text-ink",
              )}
            >
              {c.label}
            </Link>
          ))}
        </div>
        <form method="get" className="relative w-full sm:w-72">
          {tipo && <input type="hidden" name="tipo" value={tipo} />}
          {low && <input type="hidden" name="filtro" value="baixo" />}
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-stone-400" />
          <input name="q" defaultValue={q} placeholder="Nome ou código…" className="input !pl-9" />
        </form>
      </div>

      <Card bodyClassName="p-0" className="overflow-hidden">
        {items.length === 0 ? (
          <EmptyState icon={<Boxes className="size-6" />} title="Nenhum item encontrado" description="Ajuste os filtros ou cadastre um novo item." />
        ) : (
          <CatalogTable items={items} />
        )}
      </Card>
    </div>
  );
}
