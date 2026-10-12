"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  ArrowUpRight,
  Calendar,
  FileText,
  HeartHandshake,
  LayoutDashboard,
  Menu,
  MessageCircle,
  Package,
  Settings,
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
};

export function Sidebar({ counts }: { counts: Counts }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const [prevPathname, setPrevPathname] = useState(pathname);
  if (prevPathname !== pathname) {
    setPrevPathname(pathname);
    setOpen(false);
  }

  const navItems: NavItem[] = [
    { href: "/", label: "Dashboard", icon: LayoutDashboard },
    { href: "/ordens", label: "Ordens de Serviço", icon: Wrench, badge: counts.orders },
    { href: "/orcamentos", label: "Orçamentos", icon: FileText, badge: counts.quotes },
    { href: "/clientes", label: "Clientes & Frotas", icon: Users },
    { href: "/estoque", label: "Estoque & Peças", icon: Package },
    { href: "/financeiro", label: "Financeiro", icon: Wallet },
    { href: "/pos-atendimento", label: "Pós-atendimento", icon: HeartHandshake, badge: counts.followups, alert: true },
    { href: "/configuracoes", label: "Configurações", icon: Settings },
  ];

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(href + "/");

  const brand = (
    <div className="px-5 pt-6 pb-2">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/logo-dark.png"
        alt="Drivem — Gestão Inteligente Para Oficinas Mecânicas"
        className="h-10 w-auto max-w-[190px] object-contain"
      />
    </div>
  );

  const nav = (
    <nav className="flex-1 space-y-1.5 overflow-y-auto px-4 py-6">
      <ul className="space-y-1.5">
        {navItems.map((item) => {
          const active = isActive(item.href);
          const Icon = item.icon;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                prefetch={false}
                className={cn(
                  "group relative flex items-center gap-3.5 rounded-2xl px-4 py-3 text-sm font-semibold transition-all duration-200",
                  active
                    ? "bg-[#cbf348] text-[#14151b] shadow-md shadow-[#cbf348]/20 font-bold"
                    : "text-stone-400 hover:bg-[#1d1e26] hover:text-white",
                )}
              >
                <Icon
                  className={cn(
                    "size-5 shrink-0 transition-colors",
                    active ? "text-[#14151b]" : "text-stone-400 group-hover:text-stone-200",
                  )}
                />
                <span className="flex-1 truncate">{item.label}</span>
                {item.badge ? (
                  <span
                    className={cn(
                      "min-w-5 rounded-full px-2 py-0.5 text-center text-[11px] font-bold tabular-nums",
                      active
                        ? "bg-[#14151b] text-white"
                        : item.alert
                          ? "bg-rose-500 text-white"
                          : "bg-[#262732] text-stone-300",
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
    </nav>
  );

  /* Banner promocional/mobile no estilo exato do Eduplex "Download our mobile app" com botão verde-lima */
  const promoCard = (
    <div className="m-4">
      <div className="relative overflow-hidden rounded-3xl bg-[#1d1e26] border border-[#282936] p-4">
        {/* Ilustração / Detalhe verde com botão circular com seta */}
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <span className="inline-block rounded-full bg-[#cbf348]/20 px-2.5 py-0.5 text-[10px] font-bold text-[#cbf348] uppercase tracking-wider">
              Drivem App
            </span>
            <p className="text-sm font-bold text-white pt-1">Acesso Oficina Mobile</p>
            <p className="text-xs text-stone-400 leading-snug">
              Consulte ordens e envie no WhatsApp pelo celular
            </p>
          </div>
          <div className="grid size-9 shrink-0 place-items-center rounded-full bg-[#cbf348] text-[#14151b] shadow-sm">
            <ArrowUpRight className="size-4 stroke-[2.5]" />
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar: esticado com cantos arredondados externos modernos */}
      <aside className="fixed inset-y-3 left-3 z-30 hidden w-64 flex-col rounded-3xl bg-[#14151b] text-white shadow-xl lg:flex print:hidden border border-white/5">
        {brand}
        {nav}
        {promoCard}
      </aside>

      {/* Mobile Topbar */}
      <div className="sticky top-0 z-30 flex items-center justify-between bg-[#14151b] px-4 py-3 lg:hidden print:hidden border-b border-white/10 shadow-sm">
        <div className="flex items-center gap-3">
          <LogoMark size={30} />
          <span className="text-base font-bold tracking-tight text-white">Drivem</span>
        </div>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="rounded-xl p-2 text-stone-300 hover:bg-[#1d1e26]"
          aria-label="Abrir menu"
        >
          <Menu className="size-6" />
        </button>
      </div>

      {/* Mobile Modal Drawer */}
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden print:hidden">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-xs" onClick={() => setOpen(false)} />
          <aside className="animate-fade-up absolute inset-y-2 left-2 flex w-72 max-w-[85vw] flex-col rounded-3xl bg-[#14151b] text-white shadow-2xl border border-white/10">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="absolute right-4 top-5 rounded-xl p-2 text-stone-400 hover:bg-[#1d1e26] hover:text-white"
              aria-label="Fechar menu"
            >
              <X className="size-5" />
            </button>
            {brand}
            {nav}
            {promoCard}
          </aside>
        </div>
      )}
    </>
  );
}
