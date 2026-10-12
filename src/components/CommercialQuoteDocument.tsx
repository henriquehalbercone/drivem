import React from "react";
import { WORKSHOP_CONFIG, type WorkshopConfig } from "@/lib/workshop";
import {
  fmtDate,
  fmtQty,
  money,
  quoteNumber,
  formatPlate,
} from "@/lib/format";
import type { QuoteStatus } from "@/lib/domain";

type QuoteItem = {
  id: number;
  quoteId: number;
  catalogItemId: number | null;
  type: "servico" | "peca";
  description: string;
  unit?: string;
  quantity: number;
  unitPrice: number;
  unitCost: number;
};

export type CommercialQuoteData = {
  id: number;
  publicToken?: string;
  status: QuoteStatus;
  complaint?: string;
  notes?: string;
  discount: number;
  validUntil?: Date | string | null;
  createdAt: Date | string;
  customerName: string;
  customerDocument?: string;
  customerPhone?: string;
  customerEmail?: string;
  brand: string;
  model: string;
  year?: number | null;
  color?: string;
  plate: string;
  mileage: number;
  items: QuoteItem[];
  subtotal: number;
  total: number;
};

const STATUS_LABELS: Record<QuoteStatus, { label: string; badge: string }> = {
  rascunho: { label: "PROPOSTA / RASCUNHO", badge: "bg-stone-100 text-stone-700 border-stone-300" },
  enviado: { label: "AGUARDANDO APROVAÇÃO", badge: "bg-amber-50 text-amber-800 border-amber-300" },
  aprovado: { label: "ORÇAMENTO APROVADO", badge: "bg-emerald-50 text-emerald-800 border-emerald-300" },
  recusado: { label: "NÃO APROVADO", badge: "bg-rose-50 text-rose-800 border-rose-300" },
  convertido: { label: "APROVADO & CONVERTIDO EM OS", badge: "bg-blue-50 text-blue-800 border-blue-300" },
};

export function CommercialQuoteDocument({
  quote,
  workshop = WORKSHOP_CONFIG,
  className = "",
}: {
  quote: CommercialQuoteData;
  workshop?: WorkshopConfig;
  className?: string;
}) {
  const parts = quote.items.filter((i) => i.type === "peca");
  const services = quote.items.filter((i) => i.type === "servico");

  const partsSubtotal = parts.reduce((s, i) => s + Math.round(i.quantity * i.unitPrice), 0);
  const servicesSubtotal = services.reduce((s, i) => s + Math.round(i.quantity * i.unitPrice), 0);
  const discount = Math.max(0, quote.discount || 0);
  const total = (partsSubtotal + servicesSubtotal) - discount;

  const statusMeta = STATUS_LABELS[quote.status] || STATUS_LABELS.rascunho;

  return (
    <div
      className={`bg-white text-stone-900 font-sans print:p-0 print:m-0 print:border-none print:shadow-none print:w-full ${className}`}
    >
      {/* ========================================================================= */}
      {/* 1. CABEÇALHO COMERCIAL DA OFICINA & DADOS DA PROPOSTA                     */}
      {/* ========================================================================= */}
      <header className="document-header border-b-2 border-stone-800 pb-5 mb-5 print:block">
        <div className="flex flex-col sm:flex-row print:flex-row sm:items-start print:items-start sm:justify-between print:justify-between gap-4 print-flex-between">
          {/* Dados da Oficina */}
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="inline-block size-4 rounded bg-[#cbf348] border border-stone-900" />
              <h1 className="text-xl sm:text-2xl font-black tracking-tight text-stone-950 uppercase">
                {workshop.name}
              </h1>
            </div>
            <p className="text-xs font-semibold text-stone-700">{workshop.legalName}</p>
            <p className="text-[11px] text-stone-600">
              CNPJ: {workshop.document}
              {workshop.stateRegistration && ` · IE: ${workshop.stateRegistration}`}
            </p>
            <p className="text-[11px] text-stone-600">
              {workshop.address.street}, {workshop.address.number}
              {workshop.address.complement && ` · ${workshop.address.complement}`} —{" "}
              {workshop.address.neighborhood}, {workshop.address.city}/{workshop.address.state} — CEP{" "}
              {workshop.address.zipCode}
            </p>
            <p className="text-[11px] text-stone-600">
              Tel: {workshop.phone} · WhatsApp: {workshop.whatsapp} · {workshop.email}
            </p>
          </div>

          {/* Dados da Proposta / Caixa de Identificação */}
          <div className="sm:text-right shrink-0">
            <div className="inline-block border border-stone-300 rounded-lg p-3 bg-stone-50/70 sm:min-w-[210px] text-left">
              <div className="flex items-center justify-between gap-2 border-b border-stone-200 pb-1.5 mb-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-stone-500">
                  Documento
                </span>
                <span className="text-sm font-black text-stone-900 tracking-tight">
                  {quoteNumber(quote.id)}
                </span>
              </div>
              <div className="space-y-1 text-xs">
                <div className="flex justify-between gap-3">
                  <span className="text-stone-500">Emissão:</span>
                  <span className="font-semibold text-stone-800">{fmtDate(quote.createdAt)}</span>
                </div>
                {quote.validUntil && (
                  <div className="flex justify-between gap-3">
                    <span className="text-stone-500">Validade:</span>
                    <span className="font-bold text-amber-900 bg-amber-100/70 px-1 rounded text-[11px]">
                      {fmtDate(quote.validUntil)}
                    </span>
                  </div>
                )}
                <div className="pt-1.5 mt-1 border-t border-stone-200 flex justify-between items-center gap-2">
                  <span className="text-[10px] text-stone-500 uppercase font-semibold">Situação:</span>
                  <span
                    className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-bold border uppercase tracking-wider ${statusMeta.badge}`}
                  >
                    {statusMeta.label}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* ========================================================================= */}
      {/* 2. DADOS DO CLIENTE & DADOS DO VEÍCULO (2 COLUNAS)                        */}
      {/* ========================================================================= */}
      <section className="grid grid-cols-1 md:grid-cols-2 print:grid-cols-2 print-grid-2 gap-4 mb-5 print-avoid-break">
        {/* Identificação do Cliente */}
        <div className="border border-stone-200 rounded-lg p-3.5 bg-stone-50/40">
          <div className="border-b border-stone-200/80 pb-1.5 mb-2 flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-stone-700">
              Dados do Cliente / Solicitante
            </h2>
          </div>
          <dl className="grid grid-cols-[85px_1fr] gap-y-1 text-xs">
            <dt className="text-stone-500 font-medium">Nome / Razão:</dt>
            <dd className="font-bold text-stone-900">{quote.customerName}</dd>

            <dt className="text-stone-500 font-medium">CPF / CNPJ:</dt>
            <dd className="text-stone-800">{quote.customerDocument || "Não informado"}</dd>

            <dt className="text-stone-500 font-medium">Telefone:</dt>
            <dd className="text-stone-800">{quote.customerPhone || "Não informado"}</dd>

            <dt className="text-stone-500 font-medium">E-mail:</dt>
            <dd className="text-stone-800 truncate">{quote.customerEmail || "Não informado"}</dd>
          </dl>
        </div>

        {/* Identificação do Veículo */}
        <div className="border border-stone-200 rounded-lg p-3.5 bg-stone-50/40">
          <div className="border-b border-stone-200/80 pb-1.5 mb-2 flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-stone-700">
              Identificação do Veículo
            </h2>
            <div className="inline-flex items-center px-2 py-0.5 rounded border border-stone-800 bg-white font-mono text-xs font-black tracking-wider text-stone-900 shadow-2xs">
              {formatPlate(quote.plate)}
            </div>
          </div>
          <dl className="grid grid-cols-[85px_1fr] gap-y-1 text-xs">
            <dt className="text-stone-500 font-medium">Modelo / Marca:</dt>
            <dd className="font-bold text-stone-900">
              {quote.brand} {quote.model}
            </dd>

            <dt className="text-stone-500 font-medium">Ano / Cor:</dt>
            <dd className="text-stone-800">
              {[quote.year, quote.color].filter(Boolean).join(" · ") || "Não informado"}
            </dd>

            <dt className="text-stone-500 font-medium">Km Entrada:</dt>
            <dd className="text-stone-800 font-semibold">
              {quote.mileage ? `${quote.mileage.toLocaleString("pt-BR")} km` : "Não registrado"}
            </dd>

            <dt className="text-stone-500 font-medium">Placa:</dt>
            <dd className="font-mono text-stone-900 font-bold">{formatPlate(quote.plate)}</dd>
          </dl>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 3. QUEIXA RELATADA & OBSERVAÇÕES TÉCNICAS (SE HOUVER)                     */}
      {/* ========================================================================= */}
      {(quote.complaint || quote.notes) && (
        <section className="border border-stone-200 rounded-lg p-3.5 mb-5 bg-white text-xs print-avoid-break">
          {quote.complaint && (
            <div className="mb-2">
              <span className="font-bold text-stone-700 uppercase tracking-wider text-[10px] block mb-0.5">
                Queixa / Relato do Cliente:
              </span>
              <p className="text-stone-800 whitespace-pre-line leading-relaxed">{quote.complaint}</p>
            </div>
          )}
          {quote.notes && (
            <div className={quote.complaint ? "pt-2 border-t border-stone-100" : ""}>
              <span className="font-bold text-stone-700 uppercase tracking-wider text-[10px] block mb-0.5">
                Observações / Diagnóstico Preliminar:
              </span>
              <p className="text-stone-800 whitespace-pre-line leading-relaxed">{quote.notes}</p>
            </div>
          )}
        </section>
      )}

      {/* ========================================================================= */}
      {/* 4. TABELA DISCRIMINADA DE PEÇAS E SERVIÇOS                                */}
      {/* ========================================================================= */}
      <section className="mb-5">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-stone-800">
            Discriminação de Serviços & Peças
          </h2>
          <span className="text-[11px] text-stone-500 font-medium">
            {quote.items.length} {quote.items.length === 1 ? "item lançado" : "itens lançados"}
          </span>
        </div>

        <div className="border border-stone-300 rounded-lg overflow-hidden">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-stone-100 border-b border-stone-300 text-[11px] font-bold text-stone-700 uppercase tracking-wider">
                <th className="py-2.5 px-3 w-10 text-center">#</th>
                <th className="py-2.5 px-3">Descrição do Serviço / Peça</th>
                <th className="py-2.5 px-3 w-24 text-center">Categoria</th>
                <th className="py-2.5 px-3 w-16 text-center">Qtd.</th>
                <th className="py-2.5 px-3 w-28 text-right">Valor Unit.</th>
                <th className="py-2.5 px-3 w-28 text-right">Subtotal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-200">
              {quote.items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-stone-500 italic">
                    Nenhum item adicionado a esta proposta.
                  </td>
                </tr>
              ) : (
                quote.items.map((item, index) => (
                  <tr key={item.id} className="print-avoid-break hover:bg-stone-50/50">
                    <td className="py-2 px-3 text-center text-stone-400 font-mono text-[11px]">
                      {String(index + 1).padStart(2, "0")}
                    </td>
                    <td className="py-2 px-3 font-medium text-stone-900 leading-snug">
                      {item.description}
                    </td>
                    <td className="py-2 px-3 text-center">
                      <span
                        className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                          item.type === "peca"
                            ? "bg-amber-100 text-amber-900 border border-amber-200"
                            : "bg-sky-100 text-sky-900 border border-sky-200"
                        }`}
                      >
                        {item.type === "peca" ? "Peça" : "Serviço"}
                      </span>
                    </td>
                    <td className="py-2 px-3 text-center font-mono font-semibold text-stone-800">
                      {fmtQty(item.quantity)}{" "}
                      <span className="text-[10px] text-stone-500 font-sans uppercase">
                        {item.unit || (item.type === "servico" ? "h" : "un")}
                      </span>
                    </td>
                    <td className="py-2 px-3 text-right font-mono text-stone-700 tabular-nums">
                      {money(item.unitPrice)}
                    </td>
                    <td className="py-2 px-3 text-right font-mono font-bold text-stone-900 tabular-nums">
                      {money(Math.round(item.quantity * item.unitPrice))}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 5. RESUMO FINANCEIRO CONSOLIDADO (SUBTOTAIS + DESCONTO + TOTAL GERAL)    */}
      {/* ========================================================================= */}
      <section className="flex justify-end mb-6 print-avoid-break">
        <div className="w-full sm:w-80 border border-stone-300 rounded-lg p-3.5 bg-stone-50/70 text-xs space-y-1.5 shadow-2xs">
          <div className="flex justify-between text-stone-600">
            <span>Subtotal de Peças / Insumos:</span>
            <span className="font-mono font-semibold text-stone-800 tabular-nums">
              {money(partsSubtotal)}
            </span>
          </div>
          <div className="flex justify-between text-stone-600">
            <span>Subtotal Mão de Obra / Serviços:</span>
            <span className="font-mono font-semibold text-stone-800 tabular-nums">
              {money(servicesSubtotal)}
            </span>
          </div>
          <div className="flex justify-between text-stone-700 pt-1.5 border-t border-stone-200 font-medium">
            <span>Subtotal Bruto:</span>
            <span className="font-mono font-bold text-stone-900 tabular-nums">
              {money(partsSubtotal + servicesSubtotal)}
            </span>
          </div>

          {discount > 0 && (
            <div className="flex justify-between text-rose-700 font-medium">
              <span>Desconto Comercial Concedido:</span>
              <span className="font-mono font-bold tabular-nums">
                − {money(discount)}
                {(partsSubtotal + servicesSubtotal) > 0 && (
                  <span className="ml-1 text-[11px] font-normal text-rose-600">
                    ({((discount / (partsSubtotal + servicesSubtotal)) * 100).toFixed(1).replace(".", ",")}%)
                  </span>
                )}
              </span>
            </div>
          )}

          <div className="flex justify-between items-baseline pt-2 border-t-2 border-stone-800 text-stone-950 font-black">
            <span className="text-sm uppercase tracking-tight">Valor Total Líquido:</span>
            <span className="text-base font-black font-mono tracking-tight tabular-nums">
              {money(total)}
            </span>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 6. CONDIÇÕES COMERCIAIS & GARANTIA LEGAL                                  */}
      {/* ========================================================================= */}
      <section className="border border-stone-200 rounded-lg p-3.5 mb-6 text-[11px] leading-relaxed bg-stone-50/40 print-avoid-break">
        <h3 className="font-bold text-stone-800 uppercase tracking-wider text-[10px] mb-1.5">
          Condições Comerciais & Garantia
        </h3>
        <p className="text-stone-700 mb-2">
          <strong>Garantia:</strong> {workshop.defaultWarranty}
        </p>
        <ul className="list-disc pl-4 space-y-1 text-stone-600">
          {workshop.commercialConditions.map((cond, i) => (
            <li key={i}>{cond}</li>
          ))}
        </ul>
      </section>

      {/* ========================================================================= */}
      {/* 7. TERMO DE APROVAÇÃO & CAMPOS DE ASSINATURA                              */}
      {/* ========================================================================= */}
      <footer className="border-t-2 border-stone-800 pt-6 mt-4 print-avoid-break">
        <p className="text-[11px] text-stone-600 mb-8 leading-relaxed text-center">
          Declaro estar ciente e de acordo com os serviços, peças e valores descritos neste orçamento,
          autorizando a execução conforme os prazos e condições estipulados pela oficina mecânica.
        </p>

        <div className="grid grid-cols-2 print:grid-cols-2 print-grid-2 gap-8 sm:gap-16 text-center text-xs">
          <div>
            <div className="border-b border-stone-900 pb-1 mb-1.5 font-bold text-stone-900 truncate">
              {quote.customerName}
            </div>
            <p className="text-[11px] text-stone-600 font-medium">Assinatura do Cliente / Proprietário</p>
            {quote.customerDocument && (
              <p className="text-[10px] text-stone-400 font-mono">CPF/CNPJ: {quote.customerDocument}</p>
            )}
          </div>
          <div>
            <div className="border-b border-stone-900 pb-1 mb-1.5 font-bold text-stone-900 truncate">
              {workshop.technician}
            </div>
            <p className="text-[11px] text-stone-600 font-medium">{workshop.name}</p>
            <p className="text-[10px] text-stone-400">Consultor Técnico / Mecânico Responsável</p>
          </div>
        </div>

        <div className="mt-8 pt-4 border-t border-stone-200 flex flex-col sm:flex-row items-center justify-between text-[10px] text-stone-400">
          <span>Sistema Drivem · Gestão Automotiva Integrada</span>
          <span>Impresso em: {new Date().toLocaleDateString("pt-BR")} às {new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}</span>
        </div>
      </footer>
    </div>
  );
}
