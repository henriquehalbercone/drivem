"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  FileText,
  HeartHandshake,
  LayoutDashboard,
  Menu,
  Package,
  Users,
  Wallet,
  Wrench,
  X,
  type LucideIcon,
} from "lucide-react";
import { LogoMark, cn } from "@/components/ui";

type Counts = { orders: number; followups: number; quotes: number };

type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  badge?: number;
  alert?: boolean;
  step?: number;
};

export function Sidebar({ counts }: { counts: Counts }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const [prevPathname, setPrevPathname] = useState(pathname);
  if (prevPathname !== pathname) {
    setPrevPathname(pathname);
    setOpen(false);
  }

  const groups: { label: string; items: NavItem[] }[] = [
    {
      label: "Visão geral",
      items: [{ href: "/", label: "Dashboard", icon: LayoutDashboard }],
    },
    {
      label: "Jornada do cliente",
      items: [
        { href: "/orcamentos", label: "Orçamentos", icon: FileText, badge: counts.quotes, step: 1 },
        { href: "/ordens", label: "Ordens de serviço", icon: Wrench, badge: counts.orders, step: 2 },
        { href: "/financeiro", label: "Financeiro", icon: Wallet, step: 3 },
        { href: "/pos-atendimento", label: "Pós-atendimento", icon: HeartHandshake, badge: counts.followups, alert: true, step: 4 },
      ],
    },
    {
      label: "Cadastros",
      items: [
        { href: "/clientes", label: "Clientes e veículos", icon: Users },
        { href: "/estoque", label: "Estoque e serviços", icon: Package },
      ],
    },
  ];

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(href + "/");

  const nav = (
    <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-5">
      {groups.map((g) => (
        <div key={g.label}>
          <p className="mb-2 px-3 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-graphite-500">
            {g.label}
          </p>
          <ul className="space-y-0.5">
            {g.items.map((item) => {
              const active = isActive(item.href);
              const Icon = item.icon;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={cn(
                      "group relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                      active
                        ? "bg-graphite-700/80 text-white"
                        : "text-stone-400 hover:bg-graphite-800 hover:text-stone-100",
                    )}
                  >
                    {active && <span className="absolute -left-3 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-brand-500" />}
                    <Icon className={cn("size-[18px] shrink-0", active ? "text-brand-400" : "text-stone-500 group-hover:text-stone-300")} />
                    <span className="flex-1 truncate">{item.label}</span>
                    {item.badge ? (
                      <span
                        className={cn(
                          "min-w-5 rounded-full px-1.5 py-0.5 text-center text-[10.5px] font-semibold tabular-nums",
                          item.alert
                            ? "bg-brand-500 text-white"
                            : "bg-graphite-700 text-stone-300",
                        )}
                      >
                        {item.badge}
                      </span>
                    ) : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );

  const brand = (
    <div className="flex items-center gap-3 px-6 pt-6">
      <LogoMark size={34} />
      <div className="leading-tight">
        <p className="text-[17px] font-semibold tracking-tight text-white">Mecora</p>
        <p className="text-[11px] text-stone-500">Gestão de oficina</p>
      </div>
    </div>
  );

  const footer = (
    <div className="m-3 rounded-xl border border-graphite-700 bg-graphite-800/60 p-3.5">
      <div className="flex items-center gap-3">
        <div className="grid size-9 place-items-center rounded-full bg-brand-500/15 text-xs font-semibold text-brand-300">
          OC
        </div>
        <div className="min-w-0 leading-tight">
          <p className="truncate text-sm font-medium text-stone-100">Oficina Central</p>
          <p className="truncate text-xs text-stone-500">Unidade matriz</p>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col bg-graphite-900 lg:flex print:hidden">
        {brand}
        {nav}
        {footer}
      </aside>

      {/* Mobile */}
      <div className="sticky top-0 z-30 flex items-center justify-between bg-graphite-900 px-4 py-3 lg:hidden print:hidden">
        <div className="flex items-center gap-2.5">
          <LogoMark size={28} />
          <span className="text-base font-semibold tracking-tight text-white">Mecora</span>
        </div>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="rounded-lg p-2 text-stone-300 hover:bg-graphite-800"
          aria-label="Abrir menu"
        >
          <Menu className="size-6" />
        </button>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden print:hidden">
          <div className="absolute inset-0 bg-graphite-950/60" onClick={() => setOpen(false)} />
          <aside className="animate-fade-up absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-graphite-900">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="absolute right-3 top-4 rounded-lg p-2 text-stone-400 hover:bg-graphite-800"
              aria-label="Fechar menu"
            >
              <X className="size-5" />
            </button>
            {brand}
            {nav}
            {footer}
          </aside>
        </div>
      )}
    </>
  );
}
