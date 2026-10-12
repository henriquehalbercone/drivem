import Link from "next/link";
import { ArrowLeft, ShieldCheck, Mail, MessageCircle, FileText, Lock, RefreshCw, Building2, Phone } from "lucide-react";

export interface LegalLayoutProps {
  title: string;
  badge: string;
  icon?: "lock" | "refund" | "terms" | "dpa" | "company" | "contact";
  lastUpdated?: string;
  children: React.ReactNode;
}

export function LegalLayout({
  title,
  badge,
  icon = "terms",
  lastUpdated = "12 de Outubro de 2026",
  children,
}: LegalLayoutProps) {
  const icons = {
    lock: <Lock className="size-6 text-[#c8f135]" />,
    refund: <RefreshCw className="size-6 text-[#c8f135]" />,
    terms: <FileText className="size-6 text-[#c8f135]" />,
    dpa: <ShieldCheck className="size-6 text-[#c8f135]" />,
    company: <Building2 className="size-6 text-[#c8f135]" />,
    contact: <Phone className="size-6 text-[#c8f135]" />,
  };

  return (
    <div className="min-h-screen bg-[#050608] text-white selection:bg-[#c8f135] selection:text-black">
      {/* Top Navbar */}
      <header className="sticky top-0 z-50 border-b border-white/[0.08] bg-[#050608]/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1100px] items-center justify-between px-4 py-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2 group">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo-dark.png"
              alt="Drivem"
              className="h-9 w-auto object-contain transition group-hover:opacity-90"
            />
          </Link>

          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-xs font-semibold text-white/70 transition hover:border-white/20 hover:text-white"
            >
              <ArrowLeft className="size-3.5" />
              <span>Voltar ao site</span>
            </Link>
            <Link
              href="/login"
              className="hidden sm:inline-flex items-center rounded-full bg-[#c8f135] px-4 py-2 text-xs font-extrabold text-black transition hover:brightness-105 active:scale-95"
            >
              Acessar Sistema
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="mx-auto max-w-[900px] px-4 py-12 sm:px-6 sm:py-16">
        {/* Header Hero */}
        <div className="mb-12 border-b border-white/[0.08] pb-10">
          <div className="flex items-center gap-3 mb-4">
            <div className="grid size-12 place-items-center rounded-2xl border border-white/10 bg-white/[0.03]">
              {icons[icon]}
            </div>
            <span className="inline-block rounded-full border border-[#c8f135]/30 bg-[#c8f135]/10 px-3 py-1 text-[11px] font-bold tracking-wider text-[#c8f135] uppercase">
              {badge}
            </span>
          </div>

          <h1 className="font-display text-3xl font-black tracking-tight text-white sm:text-4xl lg:text-5xl">
            {title}
          </h1>

          <p className="mt-3 text-xs font-medium text-white/40">
            Última atualização e vigência: <strong className="text-white/60">{lastUpdated}</strong> · Conforme Legislação Brasileira (LGPD / CDC / Marco Civil)
          </p>
        </div>

        {/* Prose Body */}
        <div className="prose prose-invert max-w-none space-y-8 text-[15px] leading-relaxed text-white/75 sm:text-[16px]">
          {children}
        </div>

        {/* Support Callout Box */}
        <div className="mt-16 rounded-3xl border border-white/[0.08] bg-[#0c0e14] p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div>
              <span className="text-xs font-bold text-[#c8f135] uppercase tracking-wider">Atendimento Jurídico & DPO</span>
              <h3 className="mt-1 text-lg font-bold text-white">Ficou com alguma dúvida sobre nossas políticas?</h3>
              <p className="mt-1 text-xs text-white/50 max-w-md">
                Nosso time de compliance e suporte está à disposição para esclarecer termos, solicitações de privacidade ou emissão de notas.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5 shrink-0">
              <Link
                href="/contato"
                className="inline-flex items-center gap-2 rounded-xl bg-white/[0.08] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-white/[0.15]"
              >
                <Mail className="size-3.5 text-[#c8f135]" />
                Falar com Suporte
              </Link>
              <a
                href="https://wa.me/5511999999999"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-[#c8f135] px-4 py-2.5 text-xs font-bold text-black transition hover:brightness-105"
              >
                <MessageCircle className="size-3.5" />
                WhatsApp Oficial
              </a>
            </div>
          </div>
        </div>
      </main>

      {/* Footer Navigation */}
      <footer className="mt-20 border-t border-white/[0.08] bg-[#030406] py-12">
        <div className="mx-auto max-w-[1100px] px-4 sm:px-6">
          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-3 text-xs text-white/50 mb-6">
            <Link href="/termos" className="transition hover:text-[#c8f135]">Termos de Uso</Link>
            <span>·</span>
            <Link href="/privacidade" className="transition hover:text-[#c8f135]">Política de Privacidade (LGPD)</Link>
            <span>·</span>
            <Link href="/reembolso" className="transition hover:text-[#c8f135]">Cancelamento & Reembolso</Link>
            <span>·</span>
            <Link href="/dpa" className="transition hover:text-[#c8f135]">Processamento de Dados (DPA)</Link>
            <span>·</span>
            <Link href="/empresa" className="transition hover:text-[#c8f135]">Quem Somos</Link>
            <span>·</span>
            <Link href="/contato" className="transition hover:text-[#c8f135]">Suporte & Contato</Link>
          </div>

          <p className="text-center text-xs text-white/35">
            © 2026 Drivem Tecnologia Ltda · CNPJ 00.000.000/0001-00 · Todos os direitos reservados.
          </p>
        </div>
      </footer>
    </div>
  );
}
