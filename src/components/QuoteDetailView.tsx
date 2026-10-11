"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Check,
  ExternalLink,
  FileText,
  Mail,
  MessageCircle,
  Phone,
  Printer,
  Wrench,
} from "lucide-react";
import { ItemsManager } from "@/components/ItemsManager";
import { QuoteActions } from "@/components/QuoteActions";
import {
  CommercialQuoteDocument,
  type CommercialQuoteData,
} from "@/components/CommercialQuoteDocument";
import type { WorkshopConfig } from "@/lib/workshop";
import { Avatar, Card, PageHeader, Plate, QuoteBadge, cn } from "@/components/ui";
import {
  fmtDate,
  fmtDateTime,
  orderNumber,
  quoteNumber,
  relativeDay,
  toDateInput,
  addDays,
} from "@/lib/format";
import type { FormCatalogItem } from "@/components/DocumentForm";

type QuoteDetailViewProps = {
  quote: CommercialQuoteData & {
    customerId: number;
    order?: { id: number; status: string } | null;
  };
  opts: {
    catalog: FormCatalogItem[];
    mechanics: { id: number; name: string; specialty: string }[];
  };
  expired: boolean;
  editable: boolean;
  whatsappHref: string;
  steps: Array<{ label: string; at: Date | null; done: boolean }>;
  workshop?: WorkshopConfig;
};

export function QuoteDetailView({
  quote,
  opts,
  expired,
  editable,
  whatsappHref: initialWhatsappHref,
  steps,
  workshop,
}: QuoteDetailViewProps) {
  const [activeTab, setActiveTab] = useState<"operacional" | "comercial">("operacional");
  const [whatsappHref, setWhatsappHref] = useState(initialWhatsappHref);

  useEffect(() => {
    if (typeof window !== "undefined" && window.location.origin) {
      const origin = window.location.origin;
      const token = quote.publicToken || quote.id;
      // Substitui qualquer URL de proposta (seja relativa %2Fproposta%2F... ou absoluta https%3A%2F%2F...%2Fproposta%2F...)
      // pela URL canônica do domínio atual, evitando duplicação de protocolo/host.
      const pattern = new RegExp(`(https?%3A%2F%2F[^%&\\s]+)?(%2Fproposta%2F${token})`, "g");
      const cleanHref = initialWhatsappHref.replace(pattern, () => {
        return encodeURIComponent(`${origin}/proposta/${token}`);
      });
      setWhatsappHref(cleanHref);
    } else {
      setWhatsappHref(initialWhatsappHref);
    }
  }, [initialWhatsappHref, quote.publicToken, quote.id]);

  return (
    <>
      {/* ===================================================================== */}
      {/* 1. VISUALIZAÇÃO EM TELA (TOTALMENTE OCULTA NA IMPRESSÃO FÍSICA)       */}
      {/* ===================================================================== */}
      <div className="print:hidden space-y-5 animate-fade-up">
        {/* Cabeçalho da Página com Ações Rápidas */}
        <PageHeader
          back={{ href: "/orcamentos", label: "Orçamentos" }}
          title={quoteNumber(quote.id)}
          badge={<QuoteBadge status={quote.status} expired={expired} />}
          subtitle={
            <>
              Criado em {fmtDate(quote.createdAt)}
              {quote.validUntil && quote.status !== "convertido" && (
                <>
                  {" · "}válido até {fmtDate(quote.validUntil)} ({relativeDay(quote.validUntil)})
                </>
              )}
            </>
          }
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <QuoteActions
                id={quote.id}
                publicToken={quote.publicToken}
                status={quote.status}
                expired={expired}
                whatsappHref={whatsappHref}
                orderId={quote.order?.id ?? null}
                mechanics={opts.mechanics}
                defaultMileage={quote.mileage}
                defaultPromised={toDateInput(addDays(new Date(), 2))}
              />
            </div>
          }
        />

        {/* Seletor de Modo: Painel Operacional vs Documento Comercial A4 */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl bg-white p-2.5 shadow-2xs border border-line/60">
          <div className="flex items-center gap-1.5 bg-stone-100 p-1 rounded-xl w-fit">
            <button
              type="button"
              onClick={() => setActiveTab("operacional")}
              className={cn(
                "flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all",
                activeTab === "operacional"
                  ? "bg-white text-ink shadow-2xs font-bold"
                  : "text-muted hover:text-ink",
              )}
            >
              <Wrench className="size-3.5" />
              Painel Operacional
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("comercial")}
              className={cn(
                "flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all",
                activeTab === "comercial"
                  ? "bg-[#14151b] text-[#cbf348] shadow-2xs font-bold"
                  : "text-muted hover:text-ink",
              )}
            >
              <FileText className="size-3.5" />
              Documento Comercial (A4)
              <span className="rounded-full bg-[#cbf348]/20 px-1.5 py-0.5 text-[10px] text-[#cbf348] font-bold">
                Prévia
              </span>
            </button>
          </div>

          <div className="flex items-center gap-2 text-xs text-muted pr-1">
            {activeTab === "operacional" ? (
              <span>Modo de edição rápida e gestão interna da oficina</span>
            ) : (
              <span className="text-emerald-700 font-medium flex items-center gap-1">
                <Check className="size-3.5" />
                Visualizando proposta timbrada para o cliente
              </span>
            )}
          </div>
        </div>

        {/* ------------------------------------------------------------------- */}
        {/* ABA 1: PAINEL OPERACIONAL (FLUXO DE TRABALHO DA OFICINA)            */}
        {/* ------------------------------------------------------------------- */}
        {activeTab === "operacional" && (
          <div className="grid items-start gap-5 xl:grid-cols-[1fr_22rem]">
            {/* Coluna Principal: Itens, Tabela e Detalhes */}
            <div className="space-y-5 min-w-0">
              {quote.status === "enviado" && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-xl bg-amber-50/80 p-3.5 text-xs text-amber-900 border border-amber-200/80 shadow-2xs">
                  <div className="flex items-center gap-2">
                    <span className="size-2 shrink-0 rounded-full bg-amber-500 animate-pulse" />
                    <span>
                      <strong>Proposta enviada ao cliente.</strong> A edição de itens e valores foi congelada para garantir a conformidade da negociação.
                    </span>
                  </div>
                  <div className="text-[11px] font-semibold text-amber-800 shrink-0">
                    Clique em <strong>Revisar proposta</strong> acima para desbloquear edições.
                  </div>
                </div>
              )}

              <Card title="Serviços e peças do orçamento" bodyClassName="p-0">
                <ItemsManager
                  kind="quote"
                  parentId={quote.id}
                  items={quote.items}
                  catalog={opts.catalog}
                  discount={quote.discount}
                  editable={editable}
                />
              </Card>

              {(quote.complaint || quote.notes) && (
                <Card title="Relato e Diagnóstico">
                  {quote.complaint && (
                    <div>
                      <p className="label">Queixa do cliente</p>
                      <p className="whitespace-pre-line text-sm text-stone-800 leading-relaxed">
                        {quote.complaint}
                      </p>
                    </div>
                  )}
                  {quote.notes && (
                    <div className={cn(quote.complaint && "mt-4 pt-4 border-t border-line/60")}>
                      <p className="label">Observações e apontamentos</p>
                      <p className="whitespace-pre-line text-sm text-stone-800 leading-relaxed">
                        {quote.notes}
                      </p>
                    </div>
                  )}
                </Card>
              )}
            </div>

            {/* Coluna Lateral: Dados do Cliente, Veículo e Linha do Tempo */}
            <div className="space-y-5">
              <Card title="Cliente">
                <div className="flex items-center gap-3">
                  <Avatar name={quote.customerName} size="lg" />
                  <div className="min-w-0">
                    <Link
                      href={`/clientes/${quote.customerId}`}
                      className="block truncate font-semibold text-ink hover:text-brand-600"
                    >
                      {quote.customerName}
                    </Link>
                    {quote.customerDocument && (
                      <p className="text-xs text-muted font-mono">{quote.customerDocument}</p>
                    )}
                  </div>
                </div>
                <ul className="mt-4 space-y-2 text-sm text-muted">
                  {quote.customerPhone && (
                    <li className="flex items-center gap-2">
                      <Phone className="size-4 shrink-0 text-stone-400" />
                      <a
                        href={`tel:${quote.customerPhone}`}
                        className="hover:underline text-stone-700"
                      >
                        {quote.customerPhone}
                      </a>
                    </li>
                  )}
                  {quote.customerEmail && (
                    <li className="flex items-center gap-2">
                      <Mail className="size-4 shrink-0 text-stone-400" />
                      <span className="truncate">{quote.customerEmail}</span>
                    </li>
                  )}
                </ul>
              </Card>

              <Card title="Veículo">
                <div className="flex items-center gap-4">
                  <Plate plate={quote.plate} size="lg" />
                  <div className="text-sm min-w-0">
                    <p className="font-semibold text-ink truncate">
                      {quote.brand} {quote.model}
                    </p>
                    <p className="text-muted text-xs">
                      {[quote.year, quote.color].filter(Boolean).join(" · ") || "Ano não informado"}
                    </p>
                    {quote.mileage > 0 && (
                      <p className="text-muted text-xs font-mono font-medium mt-0.5">
                        {quote.mileage.toLocaleString("pt-BR")} km registrados
                      </p>
                    )}
                  </div>
                </div>
              </Card>

              <Card title="Andamento do Orçamento">
                <ol className="relative space-y-4">
                  {steps.map((s, i) => (
                    <li key={s.label} className="relative flex gap-3">
                      {i < steps.length - 1 && (
                        <span
                          className={cn(
                            "absolute left-[11px] top-6 h-[calc(100%+4px)] w-px",
                            s.done && steps[i + 1].done ? "bg-brand-300" : "bg-line",
                          )}
                        />
                      )}
                      <span
                        className={cn(
                          "z-10 grid size-6 shrink-0 place-items-center rounded-full text-white",
                          s.done ? "bg-brand-500" : "border-2 border-line bg-white text-transparent",
                        )}
                      >
                        {s.done && <Check className="size-3.5" />}
                      </span>
                      <div className="-mt-0.5">
                        <p className={cn("text-sm font-medium", !s.done && "text-muted")}>
                          {s.label}
                        </p>
                        {s.at && <p className="text-xs text-muted font-mono">{fmtDateTime(s.at)}</p>}
                      </div>
                    </li>
                  ))}
                  {quote.status === "recusado" && (
                    <li className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 ring-1 ring-inset ring-rose-200">
                      O cliente recusou este orçamento.
                    </li>
                  )}
                </ol>
              </Card>
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------------- */}
        {/* ABA 2: PRÉVIA DO DOCUMENTO COMERCIAL A4                             */}
        {/* ------------------------------------------------------------------- */}
        {activeTab === "comercial" && (
          <div className="space-y-4">
            {/* Barra de Ações Rápidas da Prévia */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-stone-900 p-4 text-white shadow-lg">
              <div className="space-y-0.5">
                <p className="text-sm font-bold flex items-center gap-2">
                  <span>Prévia do Documento Comercial A4</span>
                  <span className="rounded bg-[#cbf348] px-2 py-0.5 text-[10px] font-black text-stone-900 uppercase">
                    Timbrado Oficial
                  </span>
                </p>
                <p className="text-xs text-stone-300">
                  Esta é a apresentação exata enviada ao cliente ou impressa para assinatura.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <Link
                  href={`/proposta/${quote.publicToken || quote.id}`}
                  target="_blank"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/20 transition-all"
                >
                  <ExternalLink className="size-4 text-[#cbf348]" />
                  Abrir Tela do Cliente
                </Link>
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/20 transition-all"
                >
                  <MessageCircle className="size-4 text-emerald-400" />
                  Compartilhar WhatsApp
                </a>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#cbf348] px-4 py-2 text-xs font-bold text-stone-950 shadow-sm hover:brightness-105 active:scale-95 transition-all"
                >
                  <Printer className="size-4" />
                  Imprimir / Salvar PDF
                </button>
              </div>
            </div>

            {/* Folha de Prévia Diagramada em Estilo Papel A4 */}
            <div className="rounded-2xl border border-stone-200/80 bg-stone-200/50 p-3 sm:p-8 lg:p-12 overflow-x-auto shadow-inner">
              <div className="mx-auto max-w-[850px] bg-white rounded-xl shadow-2xl p-6 sm:p-12 border border-stone-200/70">
                <CommercialQuoteDocument quote={quote} workshop={workshop} />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ===================================================================== */}
      {/* 2. IMPRESSÃO NATIVA A4 (@media print)                                 */}
      {/* Sempre impressa como documento comercial timbrado, sem interface de tela */}
      {/* ===================================================================== */}
      <div className="hidden print:block w-full">
        <CommercialQuoteDocument quote={quote} workshop={workshop} />
      </div>
    </>
  );
}
