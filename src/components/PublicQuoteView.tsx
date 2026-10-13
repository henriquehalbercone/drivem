"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  FileText,
  Loader2,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  Sparkles,
  Wrench,
} from "lucide-react";
import { approveQuoteByClient } from "@/actions/public";
import {
  fmtDate,
  fmtQty,
  formatPlate,
  money,
  quoteNumber,
  whatsappUrl,
} from "@/lib/format";
import type { WorkshopConfig } from "@/lib/workshop";
import type { QuoteStatus } from "@/lib/domain";

type PublicQuoteProps = {
  quote: {
    id: number;
    publicToken?: string;
    status: QuoteStatus;
    complaint?: string;
    discount: number;
    validUntil?: Date | string | null;
    createdAt: Date | string;
    approvedAt?: Date | string | null;
    customerName: string;
    customerPhone?: string;
    brand: string;
    model: string;
    year?: number | null;
    color?: string;
    plate: string;
    items: {
      id: number;
      type: "servico" | "peca";
      description: string;
      unit?: string;
      quantity: number;
      unitPrice: number;
    }[];
    subtotal: number;
    total: number;
  };
  workshop: WorkshopConfig;
};

export function PublicQuoteView({ quote, workshop }: PublicQuoteProps) {
  const router = useRouter();
  const [status, setStatus] = useState<QuoteStatus>(quote.status);
  const [approvedAt, setApprovedAt] = useState<Date | string | null>(quote.approvedAt || null);
  const [isPending, startTransition] = useTransition();
  const [copiedPix, setCopiedPix] = useState(false);

  // Polling em tempo real (atualiza a cada 4s para refletir novos itens ou alterações feitas pela oficina)
  useEffect(() => {
    const timer = setInterval(() => {
      router.refresh();
    }, 4000);
    return () => clearInterval(timer);
  }, [router]);

  useEffect(() => {
    setStatus(quote.status);
    setApprovedAt(quote.approvedAt || null);
  }, [quote.status, quote.approvedAt]);

  const parts = quote.items.filter((i) => i.type === "peca");
  const services = quote.items.filter((i) => i.type === "servico");
  const isApproved = status === "aprovado" || status === "convertido";

  function handleApprove() {
    if (!confirm("Confirmar a aprovação deste orçamento para o seu veículo?")) return;
    startTransition(async () => {
      const res = await approveQuoteByClient(quote.publicToken || quote.id);
      if (res.ok) {
        setStatus("aprovado");
        setApprovedAt(res.approvedAt);
      } else {
        alert(res.error || "Não foi possível confirmar a aprovação.");
      }
    });
  }

  function handleCopyPix() {
    if (!workshop.pixKey) return;
    navigator.clipboard.writeText(workshop.pixKey);
    setCopiedPix(true);
    setTimeout(() => setCopiedPix(false), 3000);
  }

  const msgDuvida = `Olá, ${workshop.name}! Estou com uma dúvida sobre o orçamento ${quoteNumber(quote.id)} do meu ${quote.brand} ${quote.model} (${quote.plate}).`;

  return (
    <div className="min-h-screen bg-[#f4f5fa] py-6 px-3 sm:px-6 font-sans text-stone-900">
      <div className="mx-auto max-w-2xl space-y-5">
        {/* BADGE DE SINCRONIZAÇÃO EM TEMPO REAL */}
        <div className="flex items-center justify-between px-4 py-2.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-xs font-medium text-emerald-900 shadow-2xs animate-fade-in">
          <div className="flex items-center gap-2.5">
            <span className="relative flex size-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full size-2.5 bg-emerald-500"></span>
            </span>
            <span className="font-black text-emerald-950 uppercase tracking-wider text-[11px]">
              Proposta Online ao Vivo
            </span>
          </div>
          <span className="text-[11px] text-emerald-700 font-semibold flex items-center gap-1.5">
            <span className="inline-block size-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
            Sincronizado em tempo real
          </span>
        </div>

        {/* CABEÇALHO DA OFICINA */}
        <header className="rounded-3xl bg-white p-5 sm:p-6 shadow-sm border border-stone-200/80">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="grid size-12 place-items-center rounded-2xl bg-[#cbf348] text-stone-950 font-black text-xl shadow-xs">
                🔧
              </div>
              <div>
                <h1 className="text-xl font-black text-stone-950 tracking-tight">
                  {workshop.name}
                </h1>
                <p className="text-xs text-stone-600 font-medium">{workshop.legalName}</p>
                <p className="text-[11px] text-stone-500">
                  {workshop.address.neighborhood}, {workshop.address.city}/{workshop.address.state}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {workshop.whatsapp && (
                <a
                  href={whatsappUrl(workshop.whatsapp, msgDuvida)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 px-3 py-1.5 text-xs font-bold hover:bg-emerald-100 transition-colors"
                >
                  <MessageCircle className="size-3.5 text-emerald-600" />
                  WhatsApp Oficina
                </a>
              )}
              {workshop.phone && (
                <a
                  href={`tel:${workshop.phone.replace(/\D/g, "")}`}
                  className="inline-flex items-center gap-1.5 rounded-full bg-stone-100 text-stone-700 border border-stone-200 px-3 py-1.5 text-xs font-bold hover:bg-stone-200 transition-colors"
                >
                  <Phone className="size-3.5" />
                  Ligar
                </a>
              )}
            </div>
          </div>
        </header>

        {/* STATUS DA PROPOSTA / BANNER DE APROVAÇÃO */}
        {isApproved ? (
          <div className="rounded-3xl bg-emerald-600 text-white p-6 shadow-lg shadow-emerald-600/20 text-center animate-fade-in">
            <div className="mx-auto grid size-14 place-items-center rounded-full bg-white text-emerald-600 mb-3 shadow-sm">
              <CheckCircle2 className="size-8" />
            </div>
            <h2 className="text-xl font-black">Orçamento Aprovado com Sucesso!</h2>
            <p className="mt-1 text-xs sm:text-sm text-emerald-100 max-w-md mx-auto">
              A oficina já recebeu sua confirmação e está preparando a execução dos serviços no seu veículo.
            </p>
            {approvedAt && (
              <p className="mt-3 inline-block rounded-full bg-emerald-700/60 px-3 py-1 text-[11px] font-semibold text-emerald-200">
                Confirmado em {fmtDate(approvedAt)}
              </p>
            )}
          </div>
        ) : (
          <div className="rounded-2xl bg-amber-500/10 border border-amber-500/20 p-4 flex items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2.5">
              <Clock className="size-4.5 text-amber-600 shrink-0" />
              <div>
                <p className="font-bold text-amber-950">Aguardando sua Aprovação</p>
                <p className="text-amber-800 text-[11px]">
                  {quote.validUntil ? `Válido até ${fmtDate(quote.validUntil)}` : "Disponível para confirmação"}
                </p>
              </div>
            </div>
            <span className="font-black text-amber-950 text-sm">
              {quoteNumber(quote.id)}
            </span>
          </div>
        )}

        {/* DADOS DO VEÍCULO & CLIENTE */}
        <div className="rounded-3xl bg-white p-5 sm:p-6 shadow-sm border border-stone-200/80 space-y-4">
          <div className="flex items-center justify-between border-b border-stone-100 pb-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
                Veículo em Avaliação
              </p>
              <h2 className="text-lg font-black text-stone-950">
                {quote.brand} {quote.model}
              </h2>
              <p className="text-xs text-stone-600">
                {[quote.year, quote.color].filter(Boolean).join(" · ")}
              </p>
            </div>
            <div className="inline-flex items-center px-3 py-1 rounded-xl border-2 border-stone-900 bg-white font-mono text-sm font-black tracking-wider shadow-2xs">
              {formatPlate(quote.plate)}
            </div>
          </div>

          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
              Cliente Solicitante
            </p>
            <p className="text-sm font-bold text-stone-900">{quote.customerName}</p>
          </div>

          {quote.complaint && (
            <div className="rounded-2xl bg-stone-50 p-3.5 border border-stone-200/60">
              <p className="text-[11px] font-bold text-stone-600 uppercase tracking-wider mb-1">
                Serviço Solicitado / Queixa Inicial:
              </p>
              <p className="text-xs text-stone-800 whitespace-pre-line font-medium leading-relaxed">
                {quote.complaint}
              </p>
            </div>
          )}
        </div>

        {/* DETALHAMENTO DE SERVIÇOS & PEÇAS */}
        <div className="rounded-3xl bg-white p-5 sm:p-6 shadow-sm border border-stone-200/80 space-y-5">
          <h3 className="text-sm font-black text-stone-950 uppercase tracking-wider border-b border-stone-100 pb-2">
            Relação de Serviços e Peças
          </h3>

          {/* Serviços */}
          {services.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-bold text-stone-600 uppercase tracking-wider">
                Mão de Obra & Serviços
              </p>
              <div className="divide-y divide-stone-100 border border-stone-100 rounded-2xl overflow-hidden">
                {services.map((item) => (
                  <div key={item.id} className="p-3 flex items-center justify-between text-xs bg-white">
                    <div>
                      <p className="font-bold text-stone-900">{item.description}</p>
                      <p className="text-[11px] text-stone-500">
                        {fmtQty(item.quantity)} {item.unit || "h"} × {money(item.unitPrice)}
                      </p>
                    </div>
                    <span className="font-black text-stone-950 tabular-nums">
                      {money(Math.round(item.quantity * item.unitPrice))}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Peças */}
          {parts.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-bold text-stone-600 uppercase tracking-wider">
                Peças e Componentes Novos
              </p>
              <div className="divide-y divide-stone-100 border border-stone-100 rounded-2xl overflow-hidden">
                {parts.map((item) => (
                  <div key={item.id} className="p-3 flex items-center justify-between text-xs bg-white">
                    <div>
                      <p className="font-bold text-stone-900">{item.description}</p>
                      <p className="text-[11px] text-stone-500">
                        {fmtQty(item.quantity)} {item.unit || "un"} × {money(item.unitPrice)}
                      </p>
                    </div>
                    <span className="font-black text-stone-950 tabular-nums">
                      {money(Math.round(item.quantity * item.unitPrice))}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TOTAL & DESCONTO */}
          <div className="rounded-2xl bg-stone-50 p-4 border border-stone-200/80 space-y-2 text-xs">
            <div className="flex justify-between text-stone-600">
              <span>Subtotal:</span>
              <span className="tabular-nums font-semibold">{money(quote.subtotal)}</span>
            </div>
            {quote.discount > 0 && (
              <div className="flex justify-between text-emerald-700 font-bold">
                <span>Desconto Aplicado:</span>
                <span className="tabular-nums">− {money(quote.discount)}</span>
              </div>
            )}
            <div className="border-t border-stone-200 pt-2 flex items-baseline justify-between">
              <span className="text-sm font-black text-stone-950">VALOR TOTAL:</span>
              <span className="text-xl font-black text-stone-950 tabular-nums">
                {money(quote.total)}
              </span>
            </div>
          </div>
        </div>

        {/* CHAVE PIX PARA PAGAMENTO */}
        {workshop.pixKey && (
          <div className="rounded-3xl bg-white p-5 sm:p-6 shadow-sm border border-stone-200/80 space-y-3">
            <div className="flex items-center gap-2">
              <CreditCard className="size-4 text-emerald-600" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-stone-800">
                Pagamento Facilitado via Pix
              </h3>
            </div>
            <div className="rounded-2xl bg-emerald-50/50 border border-emerald-200/80 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold text-emerald-900">
                  Chave Pix ({workshop.pixKeyType}):
                </p>
                <p className="font-mono font-bold text-sm text-stone-900 break-all">
                  {workshop.pixKey}
                </p>
                {workshop.pixRecipient && (
                  <p className="text-[11px] text-stone-600">Titular: {workshop.pixRecipient}</p>
                )}
              </div>
              <button
                type="button"
                onClick={handleCopyPix}
                className="btn btn-secondary btn-sm self-start sm:self-auto shrink-0 !bg-white"
              >
                {copiedPix ? <Check className="size-3.5 text-emerald-600" /> : <Copy className="size-3.5" />}
                {copiedPix ? "Chave Copiada!" : "Copiar Chave Pix"}
              </button>
            </div>
          </div>
        )}

        {/* GARANTIA CDC */}
        <div className="rounded-3xl bg-white p-5 shadow-sm border border-stone-200/80 flex items-start gap-3">
          <ShieldCheck className="size-6 text-emerald-600 shrink-0 mt-0.5" />
          <div className="text-xs">
            <p className="font-bold text-stone-950">Garantia Legal de 90 Dias (CDC)</p>
            <p className="text-stone-600 leading-relaxed mt-0.5">
              {workshop.defaultWarranty}
            </p>
          </div>
        </div>

        {/* BOTÕES DE AÇÃO DO CLIENTE */}
        {!isApproved && (
          <div className="sticky bottom-4 z-20 rounded-3xl bg-stone-900/90 backdrop-blur-md p-4 text-white shadow-2xl border border-white/10 space-y-2">
            <button
              type="button"
              disabled={isPending}
              onClick={handleApprove}
              className="w-full btn btn-primary !bg-[#cbf348] !text-stone-950 hover:!bg-[#bce437] !py-3.5 text-sm sm:text-base font-black shadow-lg shadow-[#cbf348]/25 transition-all"
            >
              {isPending ? (
                <Loader2 className="size-5 animate-spin" />
              ) : (
                <CheckCircle2 className="size-5" />
              )}
              {isPending ? "Aprovando no sistema..." : "Aprovar Orçamento Online Agora"}
            </button>

            {workshop.whatsapp && (
              <a
                href={whatsappUrl(workshop.whatsapp, msgDuvida)}
                target="_blank"
                rel="noreferrer"
                className="w-full flex items-center justify-center gap-2 py-2 text-xs font-semibold text-stone-300 hover:text-white transition-colors"
              >
                <MessageCircle className="size-4 text-emerald-400" />
                Dúvidas? Fale conosco pelo WhatsApp
              </a>
            )}
          </div>
        )}

        {/* RODAPÉ */}
        <footer className="text-center text-xs text-stone-500 py-4">
          <p>
            {workshop.name} · {workshop.address.street}, {workshop.address.number} — {workshop.address.city}/{workshop.address.state}
          </p>
          <p className="mt-1 text-[11px] text-stone-400">
            Plataforma de Atendimento Drivem
          </p>
        </footer>
      </div>
    </div>
  );
}
