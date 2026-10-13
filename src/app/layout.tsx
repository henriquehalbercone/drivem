import type { Metadata } from "next";
import type { ReactNode } from "react";
import { headers } from "next/headers";
import { getSidebarCounts } from "@/lib/queries";
import { getSession } from "@/lib/auth";
import { Sidebar } from "@/components/Sidebar";
import { Topbar } from "@/components/Topbar";
import "./globals.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: {
    default: "Drivem — Gestão de oficina mecânica",
    template: "%s · Drivem",
  },
  description:
    "Drivem: do orçamento ao pós-atendimento. Gerencie clientes, ordens de serviço, estoque, financeiro e a satisfação da sua oficina em um só lugar.",
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const headerList = await headers();
  const pathname = headerList.get("x-pathname") || headerList.get("x-invoke-path") || "";
  const isExplicitCleanRoute =
    pathname.startsWith("/login") ||
    pathname.startsWith("/landing") ||
    pathname.startsWith("/proposta") ||
    pathname.startsWith("/rastreio") ||
    pathname.startsWith("/avaliar") ||
    pathname.startsWith("/tv");

  let counts = { orders: 0, followups: 0, quotes: 0 };
  let session: any = null;

  if (!isExplicitCleanRoute) {
    try {
      [counts, session] = await Promise.all([
        getSidebarCounts().catch(() => ({ orders: 0, followups: 0, quotes: 0 })),
        getSession().catch(() => null),
      ]);
    } catch (err) {
      console.error("[drivem] falha ao preparar dados iniciais", err);
    }
  } else {
    session = await getSession().catch(() => null);
  }

  // Se o usuário não possui sessão autenticada, NUNCA exibe a barra lateral interna ou topbar.
  // Se possuir sessão, só limpa o layout se estiver em uma rota de tela cheia (/tv, /landing, etc.).
  const isCleanLayout = !session || isExplicitCleanRoute;

  return (
    <html lang="pt-BR">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@500;600;700&family=Sora:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-canvas font-sans text-ink antialiased selection:bg-lime-primary selection:text-ink overflow-x-hidden min-h-screen">
        {isCleanLayout ? (
          <main className="min-h-screen w-full">
            {children}
          </main>
        ) : (
          <>
            <Sidebar counts={counts} />
            <div className="lg:pl-72 print:pl-0 min-h-screen flex flex-col w-full overflow-x-hidden">
              <Topbar user={session?.user} workshop={session?.workshop} />
              <main className="flex-1 mx-auto w-full max-w-[1440px] px-3 sm:px-6 lg:px-8 pb-16 pt-2">
                {children}
              </main>
            </div>
          </>
        )}
      </body>
    </html>
  );
}
