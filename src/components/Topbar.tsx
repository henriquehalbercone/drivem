import Link from "next/link";
import { FileText, Plus, Search, Wrench } from "lucide-react";
import { fmtLongDate } from "@/lib/format";

export function Topbar() {
  const raw = fmtLongDate(new Date());
  const today = raw.charAt(0).toUpperCase() + raw.slice(1);
  return (
    <header className="hidden items-center justify-between gap-6 border-b border-line bg-canvas/85 px-8 py-3.5 backdrop-blur lg:sticky lg:top-0 lg:z-20 lg:flex print:hidden">
      <form action="/ordens" method="get" className="relative w-full max-w-md">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-stone-400" />
        <input
          name="q"
          type="search"
          placeholder="Buscar OS por placa, cliente ou número…"
          className="input !rounded-full !bg-white !pl-9"
          aria-label="Buscar ordens de serviço"
        />
      </form>
      <div className="flex items-center gap-3">
        <span className="hidden text-sm text-muted xl:block">{today}</span>
        <Link href="/orcamentos/novo" className="btn btn-secondary">
          <FileText className="size-4" />
          Novo orçamento
        </Link>
        <Link href="/ordens/nova" className="btn btn-primary">
          <Plus className="size-4" />
          <Wrench className="hidden size-4 xl:block" />
          Nova OS
        </Link>
      </div>
    </header>
  );
}
