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
      <body className="bg-canvas font-sans text-ink antialiased selection:bg-lime-primary selection:text-ink overflow-x-hidden min-h-screen">
        <Sidebar counts={counts} />
        <div className="lg:pl-72 print:pl-0 min-h-screen flex flex-col w-full overflow-x-hidden">
          <Topbar />
          <main className="flex-1 mx-auto w-full max-w-[1440px] px-3 sm:px-6 lg:px-8 pb-16 pt-2">
            {children}
          </main>
        </div>
      </body>
    </html>
  );
}
