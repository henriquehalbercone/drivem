import React from "react";
import { WORKSHOP_CONFIG, type WorkshopConfig } from "@/lib/workshop";
import {
  fmtDate,
  fmtDateTime,
  fmtQty,
  money,
  orderNumber,
  formatPlate,
} from "@/lib/format";
import { OS_STATUS_META, type OsStatus, type PaymentMethod } from "@/lib/domain";

export type OrderPrintMode = "entrada" | "saida";

export type CommercialOrderData = {
  id: number;
  publicToken?: string;
  status: OsStatus;
  complaint?: string;
  diagnosis?: string;
  notes?: string;
  mileageIn: number;
  fuelLevel?: string;
  checklist?: string;
  signatureUrl?: string | null;
  signedAt?: Date | string | null;
  signedBy?: string | null;
  attachments?: {
    id: number;
    fileUrl: string;
    fileName: string;
    fileSize: number;
    fileType: string;
    category: string;
    createdAt: Date | string;
  }[];
  discount: number;
  openedAt: Date | string;
  promisedAt?: Date | string | null;
  readyAt?: Date | string | null;
  deliveredAt?: Date | string | null;
  customerId: number;
  customerName: string;
  customerDocument?: string;
  customerPhone?: string;
  customerEmail?: string;
  brand: string;
  model: string;
  year?: number | null;
  color?: string;
  plate: string;
  mechanicId?: number | null;
  mechanicName?: string | null;
  items: {
    id: number;
    type: "servico" | "peca";
    description: string;
    unit?: string;
    quantity: number;
    unitPrice: number;
    unitCost: number;
  }[];
  payments: {
    id: number;
    amount: number;
    method: PaymentMethod;
    paidAt: Date;
  }[];
  subtotal: number;
  total: number;
  paid: number;
  balance: number;
};

export function CommercialOrderDocument({
  order,
  workshop = WORKSHOP_CONFIG,
  mode = "saida",
  className = "",
}: {
  order: CommercialOrderData;
  workshop?: WorkshopConfig;
  mode?: OrderPrintMode;
  className?: string;
}) {
  const parts = order.items.filter((i) => i.type === "peca");
  const services = order.items.filter((i) => i.type === "servico");

  const partsSubtotal = parts.reduce((s, i) => s + Math.round(i.quantity * i.unitPrice), 0);
  const servicesSubtotal = services.reduce((s, i) => s + Math.round(i.quantity * i.unitPrice), 0);
  const discount = Math.max(0, order.discount || 0);
  const total = partsSubtotal + servicesSubtotal - discount;

  // Parser do checklist de pátio (se houver salvo em formato JSON)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let parsedChecklist: Record<string, any> = {};
  try {
    if (order.checklist) {
      parsedChecklist = JSON.parse(order.checklist);
    }
  } catch {
    // Se não for JSON, usamos como anotação textual
  }

  const fuelLabels = [
    { key: "vazio", label: "Reserva" },
    { key: "1/4", label: "1/4" },
    { key: "1/2", label: "1/2" },
    { key: "3/4", label: "3/4" },
    { key: "cheio", label: "Cheio" },
  ];

  const statusInfo = OS_STATUS_META[order.status] || { label: order.status };

  return (
    <div
      className={`bg-white text-stone-900 font-sans print:p-0 print:m-0 print:border-none print:shadow-none print:w-full ${className}`}
    >
      {/* ========================================================================= */}
      {/* 1. CABEÇALHO COMERCIAL DA OFICINA & DADOS DA ORDEM                        */}
      {/* ========================================================================= */}
      <header className="document-header border-b-2 border-stone-800 pb-5 mb-5 print:block">
        <div className="flex flex-col sm:flex-row print:flex-row sm:items-start print:items-start sm:justify-between print:justify-between gap-4 print-flex-between">
          {/* Dados da Oficina */}
          <div className="space-y-1">
            <div className="flex items-center gap-3">
              {workshop.logoUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={workshop.logoUrl}
                  alt={workshop.name}
                  className="h-10 max-w-[140px] object-contain rounded"
                />
              ) : (
                <span className="inline-block size-4 rounded bg-[#cbf348] border border-stone-900" />
              )}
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

          {/* Dados da OS / Caixa de Identificação */}
          <div className="sm:text-right shrink-0">
            <div className="inline-block border border-stone-300 rounded-lg p-3 bg-stone-50/70 sm:min-w-[220px] text-left">
              <div className="flex items-center justify-between gap-2 border-b border-stone-200 pb-1.5 mb-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-stone-500">
                  {mode === "entrada" ? "Ficha de Entrada" : "Termo de Garantia"}
                </span>
                <span className="text-base font-black text-stone-900 tracking-tight">
                  {orderNumber(order.id)}
                </span>
              </div>
              <div className="space-y-1 text-xs">
                <div className="flex justify-between gap-3">
                  <span className="text-stone-500">Abertura:</span>
                  <span className="font-semibold text-stone-800">{fmtDate(order.openedAt)}</span>
                </div>
                {order.promisedAt && (
                  <div className="flex justify-between gap-3">
                    <span className="text-stone-500">Previsão:</span>
                    <span className="font-semibold text-stone-800">{fmtDate(order.promisedAt)}</span>
                  </div>
                )}
                {order.mechanicName && (
                  <div className="flex justify-between gap-3">
                    <span className="text-stone-500">Mecânico:</span>
                    <span className="font-semibold text-stone-800">{order.mechanicName}</span>
                  </div>
                )}
                <div className="pt-1.5 mt-1 border-t border-stone-200 flex justify-between items-center gap-2">
                  <span className="text-[10px] text-stone-500 uppercase font-semibold">Status:</span>
                  <span className="inline-block px-1.5 py-0.5 rounded text-[10px] font-bold border border-stone-300 uppercase bg-stone-100 text-stone-800 tracking-wider">
                    {statusInfo.label}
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
          <div className="border-b border-stone-200/80 pb-1.5 mb-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-stone-700">
              Dados do Proprietário / Cliente
            </h2>
          </div>
          <dl className="grid grid-cols-[85px_1fr] gap-y-1 text-xs">
            <dt className="text-stone-500 font-medium">Nome / Razão:</dt>
            <dd className="font-bold text-stone-900">{order.customerName}</dd>

            <dt className="text-stone-500 font-medium">CPF / CNPJ:</dt>
            <dd className="text-stone-800">{order.customerDocument || "Não informado"}</dd>

            <dt className="text-stone-500 font-medium">Telefone:</dt>
            <dd className="text-stone-800">{order.customerPhone || "Não informado"}</dd>

            <dt className="text-stone-500 font-medium">E-mail:</dt>
            <dd className="text-stone-800 truncate">{order.customerEmail || "Não informado"}</dd>
          </dl>
        </div>

        {/* Identificação do Veículo */}
        <div className="border border-stone-200 rounded-lg p-3.5 bg-stone-50/40">
          <div className="border-b border-stone-200/80 pb-1.5 mb-2 flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-stone-700">
              Identificação do Veículo
            </h2>
            <div className="inline-flex items-center px-2 py-0.5 rounded border border-stone-800 bg-white font-mono text-xs font-black tracking-wider text-stone-900">
              {formatPlate(order.plate)}
            </div>
          </div>
          <dl className="grid grid-cols-[85px_1fr] gap-y-1 text-xs">
            <dt className="text-stone-500 font-medium">Modelo / Marca:</dt>
            <dd className="font-bold text-stone-900">
              {order.brand} {order.model}
            </dd>

            <dt className="text-stone-500 font-medium">Ano / Cor:</dt>
            <dd className="text-stone-800">
              {[order.year, order.color].filter(Boolean).join(" · ") || "Não informado"}
            </dd>

            <dt className="text-stone-500 font-medium">Km na Entrada:</dt>
            <dd className="text-stone-900 font-bold">
              {order.mileageIn ? `${order.mileageIn.toLocaleString("pt-BR")} km` : "Não registrado"}
            </dd>

            <dt className="text-stone-500 font-medium">Placa:</dt>
            <dd className="font-mono text-stone-900 font-bold">{formatPlate(order.plate)}</dd>
          </dl>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* MODO 1: FICHA DE ENTRADA & PRANCHETA DA OFICINA                           */}
      {/* ========================================================================= */}
      {mode === "entrada" && (
        <div className="space-y-5">
          {/* Queixa & Sintomas Relatados */}
          <section className="border border-stone-200 rounded-lg p-4 bg-stone-50/30">
            <h2 className="text-xs font-bold uppercase tracking-wider text-stone-800 mb-1.5">
              Queixa Relatada pelo Cliente / Motivo da Entrada
            </h2>
            <p className="text-xs font-medium text-stone-800 whitespace-pre-line bg-white border border-stone-200 rounded p-2.5 min-h-[50px]">
              {order.complaint || "Revisão geral e inspeção preventiva do veículo."}
            </p>
          </section>

          {/* Checklist de Pátio / Recepção */}
          <section className="border border-stone-300 rounded-lg p-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-stone-800 mb-3 border-b pb-1">
              Checklist de Vistoria de Pátio (Recepção)
            </h2>

            {/* Combustível */}
            <div className="mb-4">
              <span className="text-xs font-bold text-stone-700 block mb-1">
                Nível do Tanque de Combustível:
              </span>
              <div className="grid grid-cols-5 gap-2 text-center text-xs font-mono">
                {fuelLabels.map((f) => {
                  const isCurrent = order.fuelLevel?.toLowerCase() === f.key.toLowerCase();
                  return (
                    <div
                      key={f.key}
                      className={`py-1.5 px-2 rounded border text-xs font-bold ${
                        isCurrent
                          ? "bg-stone-900 text-white border-stone-900"
                          : "border-stone-200 bg-stone-50 text-stone-600"
                      }`}
                    >
                      {f.label}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Itens do Veículo */}
            <div className="grid grid-cols-2 sm:grid-cols-4 print:grid-cols-4 print-grid-4 gap-2 text-xs">
              {[
                { label: "Estepe", key: "estepe" },
                { label: "Macaco", key: "macaco" },
                { label: "Chave de Roda", key: "chave_roda" },
                { label: "Triângulo", key: "triangulo" },
                { label: "Documento no Carro", key: "documento" },
                { label: "Calotas / Rodas", key: "calotas" },
                { label: "Aparelho de Som", key: "som" },
                { label: "Objetos Pessoais", key: "objetos" },
              ].map((item) => {
                const checked =
                  parsedChecklist.items?.[item.key] === true ||
                  parsedChecklist[item.key] === true;
                return (
                  <div
                    key={item.key}
                    className="flex items-center gap-2 border border-stone-200 rounded p-2 bg-stone-50/50"
                  >
                    <span
                      className={`inline-block size-4 border rounded text-center leading-3 font-bold text-xs ${
                        checked ? "bg-stone-900 text-white border-stone-900" : "border-stone-400 bg-white"
                      }`}
                    >
                      {checked ? "✓" : ""}
                    </span>
                    <span className="font-medium text-stone-800">{item.label}</span>
                  </div>
                );
              })}
            </div>

            {/* Avarias Observadas */}
            <div className="mt-4 pt-3 border-t border-stone-200">
              <span className="text-xs font-bold text-stone-700 block mb-1">
                Avarias Pré-existentes / Riscos / Observações Visuais:
              </span>
              <div className="border border-stone-200 rounded bg-white p-2.5 text-xs text-stone-700 min-h-[45px]">
                {Array.isArray(parsedChecklist.damages) && parsedChecklist.damages.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {parsedChecklist.damages.map((d: any, idx: number) => (
                      <div
                        key={idx}
                        className="flex items-center gap-1.5 bg-stone-50 p-1.5 rounded border border-stone-200/80"
                      >
                        <span className="size-2 rounded-full bg-rose-500 shrink-0" />
                        <span className="font-bold uppercase text-[10px] text-stone-800">
                          {d.section}:
                        </span>
                        <span className="text-stone-700 truncate">
                          {d.type} {d.note ? `— ${d.note}` : ""}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-stone-600">
                    {typeof parsedChecklist.avarias === "string" && parsedChecklist.avarias
                      ? parsedChecklist.avarias
                      : order.notes || "Nenhuma avaria grave identificada no momento da recepção."}
                  </p>
                )}
              </div>
            </div>
          </section>

          {/* Termo de Entrada e Assinaturas */}
          <section className="border border-stone-300 rounded-lg p-4 bg-stone-50/30 text-xs">
            <p className="font-semibold text-stone-800 mb-1">Termo de Autorização de Diagnóstico e Guarda:</p>
            <p className="text-[11px] text-stone-600 leading-relaxed mb-6">
              Autorizo a realização de vistoria técnica, desmontagens necessárias para diagnóstico e orçamento, bem como a circulação do veículo pelo corpo técnico em vias públicas para testes operacionais. Declaro ter conferido o checklist de entrada e retirado todos os objetos de valor do interior do veículo.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 print:grid-cols-2 print-grid-2 gap-8 pt-4">
              <div className="text-center flex flex-col items-center justify-end">
                {parsedChecklist.intakeSignature?.signatureUrl ? (
                  <div className="mb-2 max-h-16 flex items-center justify-center">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={parsedChecklist.intakeSignature.signatureUrl}
                      alt="Assinatura Digital de Entrada"
                      className="max-h-14 w-auto object-contain"
                    />
                  </div>
                ) : null}
                <div className="w-full border-t border-stone-400 pt-1.5">
                  <p className="font-bold text-stone-900 text-xs">
                    {parsedChecklist.intakeSignature?.signedBy || order.customerName}
                  </p>
                  <p className="text-[10px] text-stone-500">
                    {parsedChecklist.intakeSignature?.signedAt
                      ? `Autorização confirmada digitalmente em ${fmtDateTime(parsedChecklist.intakeSignature.signedAt)}`
                      : "Assinatura do Proprietário / Cliente"}
                  </p>
                </div>
              </div>

              <div className="text-center flex flex-col items-center justify-end">
                <div className="w-full border-t border-stone-400 pt-1.5">
                  <p className="font-bold text-stone-900 text-xs">{workshop.name}</p>
                  <p className="text-[10px] text-stone-500">Recepção Técnica / Vistoriador Responsável</p>
                </div>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODO 2: TERMO DE SAÍDA, QUITAÇÃO & GARANTIA OFICIAL CDC                   */}
      {/* ========================================================================= */}
      {mode === "saida" && (
        <div className="space-y-5">
          {/* Diagnóstico / Resumo dos Trabalhos */}
          {order.diagnosis && (
            <section className="border border-stone-200 rounded-lg p-3.5 bg-stone-50/40">
              <h2 className="text-xs font-bold uppercase tracking-wider text-stone-800 mb-1">
                Laudo Técnico & Serviços Executados
              </h2>
              <p className="text-xs text-stone-800 whitespace-pre-line">{order.diagnosis}</p>
            </section>
          )}

          {/* Tabela de Serviços */}
          {services.length > 0 && (
            <section className="border border-stone-200 rounded-lg overflow-hidden">
              <div className="bg-stone-100 px-3.5 py-2 border-b border-stone-200 flex justify-between items-center">
                <h3 className="text-xs font-bold uppercase tracking-wider text-stone-800">
                  1. Mão de Obra e Serviços Executados
                </h3>
                <span className="text-xs font-bold text-stone-700">{money(servicesSubtotal)}</span>
              </div>
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-stone-200 bg-stone-50/60 text-stone-600 font-semibold text-left">
                    <th className="py-2 px-3">Descrição do Serviço</th>
                    <th className="py-2 px-3 text-center w-20">Qtd.</th>
                    <th className="py-2 px-3 text-right w-24">Valor Unit.</th>
                    <th className="py-2 px-3 text-right w-28">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {services.map((item) => (
                    <tr key={item.id}>
                      <td className="py-2 px-3 font-medium text-stone-900">{item.description}</td>
                      <td className="py-2 px-3 text-center tabular-nums text-stone-700">
                        {fmtQty(item.quantity)} {item.unit || "h"}
                      </td>
                      <td className="py-2 px-3 text-right tabular-nums text-stone-700">
                        {money(item.unitPrice)}
                      </td>
                      <td className="py-2 px-3 text-right tabular-nums font-bold text-stone-900">
                        {money(Math.round(item.quantity * item.unitPrice))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}

          {/* Tabela de Peças */}
          {parts.length > 0 && (
            <section className="border border-stone-200 rounded-lg overflow-hidden">
              <div className="bg-stone-100 px-3.5 py-2 border-b border-stone-200 flex justify-between items-center">
                <h3 className="text-xs font-bold uppercase tracking-wider text-stone-800">
                  2. Peças e Componentes Aplicados
                </h3>
                <span className="text-xs font-bold text-stone-700">{money(partsSubtotal)}</span>
              </div>
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-stone-200 bg-stone-50/60 text-stone-600 font-semibold text-left">
                    <th className="py-2 px-3">Descrição da Peça</th>
                    <th className="py-2 px-3 text-center w-20">Qtd.</th>
                    <th className="py-2 px-3 text-right w-24">Valor Unit.</th>
                    <th className="py-2 px-3 text-right w-28">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {parts.map((item) => (
                    <tr key={item.id}>
                      <td className="py-2 px-3 font-medium text-stone-900">{item.description}</td>
                      <td className="py-2 px-3 text-center tabular-nums text-stone-700">
                        {fmtQty(item.quantity)} {item.unit || "un"}
                      </td>
                      <td className="py-2 px-3 text-right tabular-nums text-stone-700">
                        {money(item.unitPrice)}
                      </td>
                      <td className="py-2 px-3 text-right tabular-nums font-bold text-stone-900">
                        {money(Math.round(item.quantity * item.unitPrice))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}

          {/* Totais & Pagamentos */}
          <section className="grid grid-cols-1 sm:grid-cols-2 print:grid-cols-2 print-grid-2 gap-4">
            {/* Extrato de Pagamento */}
            <div className="border border-stone-200 rounded-lg p-3 bg-stone-50/40 text-xs">
              <h4 className="font-bold uppercase tracking-wider text-stone-700 mb-2 border-b pb-1">
                Extrato de Recebimento / Quitação
              </h4>
              {order.payments.length === 0 ? (
                <p className="text-stone-500 italic">Nenhum pagamento registrado no sistema.</p>
              ) : (
                <ul className="space-y-1.5">
                  {order.payments.map((p) => (
                    <li key={p.id} className="flex justify-between items-center">
                      <span className="text-stone-600">
                        {fmtDate(p.paidAt)} · Forma: <b className="uppercase">{p.method}</b>
                      </span>
                      <span className="font-bold text-emerald-800 tabular-nums">
                        {money(p.amount)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              <div className="mt-3 pt-2 border-t border-stone-200 flex justify-between font-bold">
                <span>Total Pago:</span>
                <span className="text-emerald-800">{money(order.paid)}</span>
              </div>
              <div className="flex justify-between font-bold">
                <span>Saldo Devedor:</span>
                <span className={order.balance > 0 ? "text-rose-700" : "text-stone-700"}>
                  {order.balance > 0 ? money(order.balance) : "R$ 0,00 (QUITADO)"}
                </span>
              </div>
            </div>

            {/* Resumo Geral */}
            <div className="border border-stone-300 rounded-lg p-3 bg-stone-50/80 text-xs space-y-1.5">
              <h4 className="font-bold uppercase tracking-wider text-stone-700 mb-2 border-b pb-1">
                Resumo Geral de Custos
              </h4>
              <div className="flex justify-between text-stone-600">
                <span>Total de Serviços:</span>
                <span className="font-medium tabular-nums">{money(servicesSubtotal)}</span>
              </div>
              <div className="flex justify-between text-stone-600">
                <span>Total de Peças:</span>
                <span className="font-medium tabular-nums">{money(partsSubtotal)}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-rose-700 font-semibold">
                  <span>Desconto Concedido:</span>
                  <span className="tabular-nums">− {money(discount)}</span>
                </div>
              )}
              <div className="pt-2 mt-2 border-t-2 border-stone-800 flex justify-between text-sm font-black text-stone-950">
                <span>VALOR TOTAL DA OS:</span>
                <span className="tabular-nums">{money(total)}</span>
              </div>
            </div>
          </section>

          {/* Termo de Garantia e Quitação CDC */}
          <section className="border border-stone-300 rounded-lg p-4 bg-stone-50/40 text-xs">
            <h4 className="font-bold text-stone-900 uppercase tracking-wider mb-1">
              Certificado de Garantia Legal (Lei 8.078/1990 - CDC)
            </h4>
            <p className="text-[11px] text-stone-700 leading-relaxed mb-3">
              {workshop.defaultWarranty}
            </p>
            <p className="text-[11px] text-stone-600 leading-relaxed mb-6">
              O cliente declara que retirou o veículo testado e aprovado em seu funcionamento, recebendo as instruções de uso e as peças substituídas colocadas à sua disposição nesta data.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 print:grid-cols-2 print-grid-2 gap-8 pt-4">
              <div className="text-center">
                <div className="border-t border-stone-400 pt-1.5">
                  <p className="font-bold text-stone-900 text-xs">{workshop.name}</p>
                  <p className="text-[10px] text-stone-500">Oficina Executante / Responsável Técnico</p>
                </div>
              </div>
              <div className="text-center flex flex-col items-center justify-end">
                {order.signatureUrl ? (
                  <div className="mb-2 max-h-16 flex items-center justify-center">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={order.signatureUrl}
                      alt="Assinatura Digital de Entrega"
                      className="max-h-14 w-auto object-contain"
                    />
                  </div>
                ) : null}
                <div className="w-full border-t border-stone-400 pt-1.5">
                  <p className="font-bold text-stone-900 text-xs">
                    {order.signedBy || order.customerName}
                  </p>
                  <p className="text-[10px] text-stone-500">
                    {order.signedAt
                      ? `Assinatura digital confirmada em ${fmtDateTime(order.signedAt)}`
                      : "Declaro ter recebido o veículo e termos de garantia"}
                  </p>
                </div>
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
