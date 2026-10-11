"use client";

import { useState } from "react";
import { Check, CheckCircle2, Copy, FileText, MessageCircle, Printer, Receipt, Sparkles, X } from "lucide-react";
import type { WorkshopConfig } from "@/lib/workshop";
import { PAYMENT_METHOD_LABEL, type PaymentMethod } from "@/lib/domain";
import { fmtDate, fmtDateTime, money, numberToWordsBRL, orderNumber, whatsappUrl } from "@/lib/format";

export interface ReceiptPaymentData {
  id: number;
  amount: number;
  method: PaymentMethod;
  paidAt: Date | string | number;
}

export interface ReceiptOrderData {
  id: number;
  total: number;
  paid: number;
  balance: number;
  customer: {
    name: string;
    phone?: string;
    document?: string;
  };
  vehicle: {
    brand: string;
    model: string;
    plate: string;
    year?: number | null;
    mileage?: number | null;
  };
}

interface PaymentReceiptModalProps {
  open: boolean;
  onClose: () => void;
  payment: ReceiptPaymentData | null;
  order: ReceiptOrderData | null;
  workshop: WorkshopConfig;
}

export function PaymentReceiptModal({
  open,
  onClose,
  payment,
  order,
  workshop,
}: PaymentReceiptModalProps) {
  const [mode, setMode] = useState<"a4" | "thermal">("a4");
  const [copied, setCopied] = useState(false);

  if (!open || !payment || !order) return null;

  const receiptCode = `REC-${String(payment.id).padStart(5, "0")}`;
  const paidDate = new Date(payment.paidAt);
  const wordsAmount = numberToWordsBRL(payment.amount);
  const isSettled = order.balance <= 0;

  // Montagem da mensagem amigável para envio no WhatsApp
  const phone = order.customer.phone || "";
  const whatsappMessage = `*🧾 COMPROVANTE DE PAGAMENTO — ${workshop.name.toUpperCase()}*

Olá, *${order.customer.name}*! Confirmamos o recebimento do seu pagamento referente à *${orderNumber(order.id)}*:

📄 *Recibo:* ${receiptCode}
🚗 *Veículo:* ${order.vehicle.brand} ${order.vehicle.model} (${order.vehicle.plate})
💰 *Valor Recebido:* ${money(payment.amount)}
💳 *Forma de Pagamento:* ${PAYMENT_METHOD_LABEL[payment.method]}
📅 *Data/Hora:* ${fmtDateTime(paidDate)}

📊 *Resumo da Ordem de Serviço:*
• Total da OS: ${money(order.total)}
• Total Pago: ${money(order.paid)}
• Saldo Restante: ${isSettled ? "R$ 0,00 (QUITADO INTEGRALMENTE ✅)" : money(order.balance)}

Agradecemos a confiança e a preferência em nossos serviços!
_${workshop.name} · ${workshop.phone}_`;

  const waUrl = phone ? whatsappUrl(phone, whatsappMessage) : "";

  function handlePrint() {
    window.print();
  }

  function handleCopyMessage() {
    navigator.clipboard.writeText(whatsappMessage);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-stone-950/75 p-3 backdrop-blur-sm sm:p-6 print:p-0 print:bg-white print:fixed print:inset-0 print:z-[9999]">
      <div className="relative flex max-h-[92vh] w-full max-w-4xl flex-col rounded-2xl bg-stone-100 shadow-2xl ring-1 ring-stone-900/10 print:max-h-none print:w-full print:max-w-none print:rounded-none print:bg-white print:shadow-none print:ring-0">
        
        {/* Barra superior de controles (oculta na impressão) */}
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 bg-white px-5 py-3.5 rounded-t-2xl print:hidden">
          <div className="flex items-center gap-2.5">
            <div className="flex size-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200">
              <Receipt className="size-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-stone-900">Emissão de Recibo & Comprovante</h2>
              <p className="text-xs text-stone-500">
                {receiptCode} · OS-{String(order.id).padStart(4, "0")} · {order.customer.name}
              </p>
            </div>
          </div>

          {/* Seletor de Modelo: A4 Timbrado vs Cupom Térmico 80mm */}
          <div className="inline-flex rounded-xl bg-stone-100 p-1 ring-1 ring-stone-200/80">
            <button
              type="button"
              onClick={() => setMode("a4")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                mode === "a4"
                  ? "bg-white text-stone-900 shadow-sm"
                  : "text-stone-600 hover:text-stone-900"
              }`}
            >
              <FileText className="size-3.5 text-indigo-600" />
              <span>A4 Timbrado</span>
            </button>
            <button
              type="button"
              onClick={() => setMode("thermal")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                mode === "thermal"
                  ? "bg-white text-stone-900 shadow-sm"
                  : "text-stone-600 hover:text-stone-900"
              }`}
            >
              <Printer className="size-3.5 text-amber-600" />
              <span>Cupom Térmico 80mm</span>
            </button>
          </div>

          {/* Ações: Imprimir, WhatsApp e Fechar */}
          <div className="flex items-center gap-2">
            {phone ? (
              <a
                href={waUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700 transition"
                title="Enviar comprovante no WhatsApp do cliente"
              >
                <MessageCircle className="size-3.5" />
                <span>Enviar no WhatsApp</span>
              </a>
            ) : (
              <button
                type="button"
                onClick={handleCopyMessage}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700 transition"
                title="Copiar texto do comprovante para WhatsApp"
              >
                {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                <span>{copied ? "Copiado!" : "Copiar WhatsApp"}</span>
              </button>
            )}

            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-stone-800 transition"
              title="Disparar impressão"
            >
              <Printer className="size-3.5" />
              <span>Imprimir</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="rounded-xl p-1.5 text-stone-400 hover:bg-stone-100 hover:text-stone-700 transition"
              title="Fechar"
            >
              <X className="size-5" />
            </button>
          </div>
        </header>

        {/* Corpo do Documento Rolável */}
        <div className="overflow-y-auto p-4 sm:p-8 flex justify-center bg-stone-100 print:overflow-visible print:p-0 print:bg-white">
          
          {/* ========================================================================= */}
          {/* MODO 1: FORMATAÇÃO TIMBRADA FORMAL A4                                    */}
          {/* ========================================================================= */}
          {mode === "a4" && (
            <div className="w-full max-w-2xl rounded-xl bg-white p-8 sm:p-10 shadow-sm border border-stone-200/90 print:border-none print:shadow-none print:p-0 print:max-w-none text-stone-900">
              
              {/* Cabeçalho da Oficina */}
              <div className="flex items-start justify-between border-b-2 border-stone-800 pb-5">
                <div className="space-y-0.5">
                  <h1 className="text-xl font-black uppercase tracking-tight text-stone-950">
                    {workshop.name}
                  </h1>
                  <p className="text-xs font-semibold text-stone-700">{workshop.legalName}</p>
                  <p className="text-[11px] text-stone-500">
                    CNPJ: {workshop.document} {workshop.stateRegistration ? `· IE: ${workshop.stateRegistration}` : ""}
                  </p>
                  <p className="text-[11px] text-stone-500">
                    {workshop.address.street}, {workshop.address.number}
                    {workshop.address.complement ? ` - ${workshop.address.complement}` : ""} · {workshop.address.neighborhood} · {workshop.address.city}/{workshop.address.state}
                  </p>
                  <p className="text-[11px] text-stone-500 font-medium">
                    Telefone/WhatsApp: {workshop.whatsapp || workshop.phone}
                  </p>
                </div>

                <div className="text-right">
                  <span className="inline-block rounded-md bg-stone-900 px-3 py-1 text-xs font-black tracking-widest text-white uppercase">
                    RECIBO
                  </span>
                  <p className="mt-1.5 font-mono text-sm font-bold text-stone-900">{receiptCode}</p>
                  <p className="text-[11px] text-stone-500">Data: {fmtDate(paidDate)}</p>
                  <p className="text-[11px] text-stone-500">Hora: {paidDate.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}</p>
                </div>
              </div>

              {/* Destaque do Valor Recebido */}
              <div className="my-6 rounded-xl border border-emerald-200 bg-emerald-50/70 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <span className="text-[11px] font-bold tracking-wider text-emerald-800 uppercase">
                    Valor Recebido
                  </span>
                  <p className="text-2xl sm:text-3xl font-black tabular-nums text-emerald-950">
                    {money(payment.amount)}
                  </p>
                </div>
                <div className="sm:text-right">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-200/80 px-3 py-0.5 text-xs font-bold text-emerald-900">
                    <CheckCircle2 className="size-3.5" />
                    {PAYMENT_METHOD_LABEL[payment.method]}
                  </span>
                  <p className="mt-1 text-xs text-emerald-900/80 font-medium italic">
                    ({wordsAmount})
                  </p>
                </div>
              </div>

              {/* Dados do Cliente e Veículo */}
              <div className="mb-6 grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-xl border border-stone-200 p-4 text-xs">
                <div>
                  <p className="font-bold text-stone-500 uppercase tracking-wider text-[10px] mb-1">
                    Cliente / Pagador
                  </p>
                  <p className="text-sm font-bold text-stone-900">{order.customer.name}</p>
                  {order.customer.document && (
                    <p className="text-stone-600 mt-0.5">CPF/CNPJ: {order.customer.document}</p>
                  )}
                  {order.customer.phone && (
                    <p className="text-stone-600 mt-0.5">Telefone: {order.customer.phone}</p>
                  )}
                </div>

                <div>
                  <p className="font-bold text-stone-500 uppercase tracking-wider text-[10px] mb-1">
                    Veículo & Referência
                  </p>
                  <p className="text-sm font-bold text-stone-900">
                    {order.vehicle.brand} {order.vehicle.model}
                  </p>
                  <p className="text-stone-700 mt-0.5 font-mono font-semibold">
                    Placa: {order.vehicle.plate}
                  </p>
                  <p className="text-stone-600 mt-0.5">
                    Referente à: <b className="text-stone-900">{orderNumber(order.id)}</b>
                  </p>
                </div>
              </div>

              {/* Quadro Resumo Financeiro da Ordem */}
              <div className="mb-6 rounded-xl border border-stone-200 overflow-hidden text-xs">
                <div className="bg-stone-50 px-4 py-2 border-b border-stone-200 font-bold text-stone-700 uppercase tracking-wider text-[10px]">
                  Posição Financeira da Ordem de Serviço
                </div>
                <div className="grid grid-cols-3 divide-x divide-stone-200 p-3 text-center">
                  <div>
                    <p className="text-[10px] text-stone-500 uppercase">Total dos Serviços</p>
                    <p className="text-sm font-bold tabular-nums text-stone-800">{money(order.total)}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-stone-500 uppercase">Total Pago</p>
                    <p className="text-sm font-bold tabular-nums text-emerald-700">{money(order.paid)}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-stone-500 uppercase">Saldo Devedor</p>
                    <p className={`text-sm font-bold tabular-nums ${isSettled ? "text-emerald-600" : "text-rose-600"}`}>
                      {isSettled ? "R$ 0,00" : money(order.balance)}
                    </p>
                  </div>
                </div>
              </div>

              {/* Texto Declaratório Formal de Quitação */}
              <div className="mb-8 rounded-xl bg-stone-50 p-4 border border-stone-200/70 text-stone-700 text-xs leading-relaxed text-justify">
                <p>
                  Declaramos para os devidos fins de direito que recebemos de <b>{order.customer.name}</b> a quantia de{" "}
                  <b>{money(payment.amount)}</b> ({wordsAmount}), outorgando pela presente a devida quitação do montante ora pago referente aos serviços técnicos e peças discriminados na <b>{orderNumber(order.id)}</b> para o veículo <b>{order.vehicle.brand} {order.vehicle.model} ({order.vehicle.plate})</b>.
                </p>
                {isSettled ? (
                  <p className="mt-2 font-semibold text-emerald-800">
                    ✓ Todos os débitos da referida Ordem de Serviço encontram-se integralmente liquidados nesta data.
                  </p>
                ) : (
                  <p className="mt-2 font-semibold text-stone-700">
                    * Quitação parcial. Resta o saldo de {money(order.balance)} a ser adimplido conforme condições previamente pactuadas.
                  </p>
                )}
              </div>

              {/* Data e Campo de Assinatura */}
              <div className="mt-10 flex flex-col sm:flex-row items-end justify-between gap-6 pt-4 border-t border-stone-200 text-xs">
                <div className="text-stone-500 text-[11px]">
                  <p>{workshop.address.city} - {workshop.address.state}, {fmtDate(paidDate)}.</p>
                  <p className="mt-0.5">Mecora Auto Gestão · Documento gerado eletronicamente</p>
                </div>

                <div className="text-center min-w-56">
                  <div className="border-b border-stone-900 pb-1 mb-1.5 font-semibold text-stone-900">
                    {workshop.technician || workshop.name}
                  </div>
                  <p className="text-[10px] text-stone-500 uppercase tracking-wider">
                    {workshop.name} · Responsável Financeiro
                  </p>
                </div>
              </div>

            </div>
          )}

          {/* ========================================================================= */}
          {/* MODO 2: CUPOM TÉRMICO 80MM (BOBINA DE BALCÃO NÃO-FISCAL)                   */}
          {/* ========================================================================= */}
          {mode === "thermal" && (
            <div className="w-[310px] bg-white p-5 shadow-md border border-stone-300 font-mono text-[11px] leading-tight text-stone-950 rounded-lg print:border-none print:shadow-none print:p-1 print:w-[80mm] print:rounded-none">
              
              {/* Topo do Cupom */}
              <div className="text-center space-y-0.5 mb-3">
                <p className="text-xs font-black uppercase tracking-wider">{workshop.name}</p>
                <p className="text-[10px]">{workshop.legalName}</p>
                <p className="text-[10px]">CNPJ: {workshop.document}</p>
                <p className="text-[10px]">Fone: {workshop.whatsapp || workshop.phone}</p>
                <p className="text-[9px] text-stone-600">{workshop.address.city}/{workshop.address.state}</p>
              </div>

              <div className="border-t border-dashed border-stone-900 my-2" />

              <div className="text-center font-bold text-xs py-0.5">
                COMPROVANTE DE PAGAMENTO
              </div>
              <div className="text-center text-[10px] font-semibold">
                RECIBO Nº: {receiptCode}
              </div>

              <div className="border-t border-dashed border-stone-900 my-2" />

              {/* Informações da Transação */}
              <div className="space-y-1">
                <div className="flex justify-between">
                  <span>DATA/HORA:</span>
                  <span className="font-bold">{fmtDateTime(paidDate)}</span>
                </div>
                <div className="flex justify-between">
                  <span>OS REFERENCIA:</span>
                  <span className="font-bold">{orderNumber(order.id)}</span>
                </div>
                <div className="flex justify-between">
                  <span>FORMA PAGTO:</span>
                  <span className="font-bold uppercase">{PAYMENT_METHOD_LABEL[payment.method]}</span>
                </div>
              </div>

              <div className="border-t border-dashed border-stone-900 my-2" />

              {/* Dados do Cliente e Carro */}
              <div className="space-y-0.5 text-[10px]">
                <p><b>CLIENTE:</b> {order.customer.name}</p>
                {order.customer.document && <p><b>DOC:</b> {order.customer.document}</p>}
                <p><b>VEICULO:</b> {order.vehicle.brand} {order.vehicle.model}</p>
                <p><b>PLACA:</b> {order.vehicle.plate}</p>
              </div>

              <div className="border-t border-dashed border-stone-900 my-2" />

              {/* Valores */}
              <div className="space-y-1 text-xs">
                <div className="flex justify-between font-black text-sm py-1 bg-stone-100 px-1 rounded">
                  <span>VALOR PAGO:</span>
                  <span>{money(payment.amount)}</span>
                </div>
                <p className="text-[9px] text-stone-700 italic text-right">
                  ({wordsAmount})
                </p>

                <div className="pt-2 space-y-0.5 text-[10px]">
                  <div className="flex justify-between text-stone-600">
                    <span>Total da OS:</span>
                    <span>{money(order.total)}</span>
                  </div>
                  <div className="flex justify-between text-stone-600">
                    <span>Total Pago Acumulado:</span>
                    <span>{money(order.paid)}</span>
                  </div>
                  <div className="flex justify-between font-bold text-stone-950 pt-0.5">
                    <span>Saldo Restante:</span>
                    <span>{isSettled ? "R$ 0,00" : money(order.balance)}</span>
                  </div>
                </div>
              </div>

              <div className="border-t border-dashed border-stone-900 my-3" />

              {/* Status do Cupom */}
              <div className="text-center font-bold text-[11px] mb-2">
                {isSettled ? ">>> CONTA QUITADA <<<" : ">>> PAGAMENTO PARCIAL <<<"}
              </div>

              {/* Hash Simulado de Autenticidade do Mecora */}
              <div className="text-center text-[9px] text-stone-600 space-y-0.5">
                <p>Autenticação Mecora Cloud</p>
                <p className="font-mono text-[8px] tracking-widest text-stone-500">
                  {`AUTH-${String(payment.id).padStart(4, "0")}-${paidDate.getTime().toString(16).toUpperCase()}`}
                </p>
              </div>

              <div className="border-t border-dashed border-stone-900 my-2" />

              <div className="text-center text-[9px] text-stone-500 font-sans pt-1">
                Obrigado pela preferência!<br />
                Volte sempre.
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
