import type { Metadata } from "next";
import type { ReactNode } from "react";
import { ensureSeed } from "@/db/seed";
import { getSidebarCounts } from "@/lib/queries";
import { Sidebar } from "@/components/Sidebar";
import { Topbar } from "@/components/Topbar";
import "./globals.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: {
    default: "Mecora — Gestão de oficina mecânica",
    template: "%s · Mecora",
  },
  description:
    "Mecora: do orçamento ao pós-atendimento. Gerencie clientes, ordens de serviço, estoque, financeiro e a satisfação da sua oficina em um só lugar.",
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  let counts = { orders: 0, followups: 0, quotes: 0 };
  try {
    await ensureSeed();
    counts = await getSidebarCounts();
  } catch (err) {
    console.error("[mecora] falha ao preparar dados iniciais", err);
  }

  return (
    <html lang="pt-BR">
      <body className="bg-canvas font-sans text-ink antialiased">
        <Sidebar counts={counts} />
        <div className="lg:pl-64 print:pl-0">
          <Topbar />
          <main className="mx-auto max-w-[1360px] px-4 pb-16 pt-6 sm:px-6 lg:px-8">{children}</main>
        </div>
      </body>
    </html>
  );
}
