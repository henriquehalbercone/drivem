"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  CalendarClock,
  Camera,
  Check,
  CheckCircle2,
  ClipboardList,
  Clock,
  Copy,
  ExternalLink,
  FileCheck,
  FileText,
  Gauge,
  HeartHandshake,
  MessageCircle,
  PenLine,
  Phone,
  Printer,
  ShieldCheck,
  User,
  Wrench,
  X,
} from "lucide-react";
import { ItemsManager } from "@/components/ItemsManager";
import { OrderDetailsForm, PaymentPanel } from "@/components/OrderForms";
import { OrderStatusPanel } from "@/components/OrderStatusPanel";
import { PrintButton } from "@/components/QuoteActions";
import {
  CommercialOrderDocument,
  type CommercialOrderData,
  type OrderPrintMode,
} from "@/components/CommercialOrderDocument";
import { InspectionManager } from "@/components/InspectionManager";
import { DigitalSignaturePad } from "@/components/DigitalSignaturePad";
import { WorkOrderTimerPanel, type TimeEntryItem } from "@/components/WorkOrderTimerPanel";
import { signOrderIntake } from "@/actions/orders";
import { signOrderDelivery } from "@/actions/public";

import { Avatar, Badge, Card, OsBadge, PageHeader, Plate, cn } from "@/components/ui";
import { FOLLOWUP_META, OS_STATUS_META, WARRANTY_DAYS, type OsStatus } from "@/lib/domain";
import {
  addDays,
  dayDiff,
  firstName,
  fmtDate,
  fmtDateTime,
  fmtQty,
  money,
  orderNumber,
  quoteNumber,
  relativeDay,
  toDateInput,
  whatsappUrl,
} from "@/lib/format";
import type { FormCatalogItem } from "@/components/DocumentForm";
import type { WorkshopConfig } from "@/lib/workshop";

const EVENT_DOT: Record<string, string> = {
  status: "bg-brand-500",
  payment: "bg-emerald-500",
  item: "bg-sky-500",
  info: "bg-stone-400",
};

type OrderDetailViewProps = {
  os: CommercialOrderData & {
    quoteId?: number | null;
    events: { id: number; kind: string; message: string; createdAt: Date | string }[];
    followups: { id: number; type: string; status: string; dueAt: Date | string }[];
    notes?: string;
    timeEntries?: TimeEntryItem[];
  };
  opts: {
    catalog: FormCatalogItem[];
    mechanics: { id: number; name: string; specialty: string }[];
  };
  workshop: WorkshopConfig;
  baseUrl?: string;
};

export function OrderDetailView({ os, opts, workshop, baseUrl }: OrderDetailViewProps) {
  const [activeTab, setActiveTab] = useState<"operacional" | "vistoria" | "box" | "entrada" | "saida">("operacional");
  const [copiedLink, setCopiedLink] = useState(false);
  const [showExitSigModal, setShowExitSigModal] = useState(false);
  const [showIntakeSigModal, setShowIntakeSigModal] = useState(false);

  const finished = os.status === "entregue" || os.status === "cancelada";
  const late = !finished && os.status !== "pronto" && !!os.promisedAt && dayDiff(os.promisedAt) < 0;

  // Link público de rastreio para o cliente (garante domínio limpo sem duplicações)
  const trackingToken = os.publicToken || os.id;
  const initialTrackingUrl = baseUrl
    ? `${baseUrl}/rastreio/${trackingToken}`
    : `/rastreio/${trackingToken}`;
  const [trackingUrl, setTrackingUrl] = useState<string>(initialTrackingUrl);

  useEffect(() => {
    if (typeof window !== "undefined" && window.location.origin) {
      setTrackingUrl(`${window.location.origin}/rastreio/${trackingToken}`);
    }
  }, [trackingToken]);

  const itemEvents = os.events?.filter((e) => e.kind === "item") || [];
  const hasAddedItems = itemEvents.length > 0;

  const message =
    os.status === "pronto"
      ? [
          `Olá, ${firstName(os.customerName)}! Boa notícia da ${workshop.name} 🔧`,
          `O seu ${os.brand} ${os.model} (${os.plate}) já está pronto para retirada!`,
          os.balance > 0 ? `Valor total: ${money(os.total)} (saldo a pagar: ${money(os.balance)}).` : "Serviço totalmente quitado.",
          `Você pode ver o resumo e localização aqui: ${trackingUrl}`,
          "Horário de atendimento: Segunda a sexta, das 8h às 18h. Até já!",
        ]
          .filter(Boolean)
          .join("\n")
      : [
          `Olá, ${firstName(os.customerName)}! Atualização da OS ${orderNumber(os.id)} da ${workshop.name} 🔧`,
          `Veículo: ${os.brand} ${os.model} (${os.plate})`,
          `Situação atual: *${OS_STATUS_META[os.status]?.label || os.status}*`,
          `Acompanhe o andamento em tempo real aqui: ${trackingUrl}`,
        ].join("\n");

  const messageAdditions = [
    `Olá, ${firstName(os.customerName)}! Aqui é da ${workshop.name} 🔧`,
    `Durante a execução da OS ${orderNumber(os.id)} no seu ${os.brand} ${os.model} (${os.plate}), identificamos a necessidade de novos itens:`,
    "",
    ...os.items.map(
      (i) =>
        `• ${fmtQty(i.quantity)} ${i.unit || "un"} × ${i.description} — ${money(Math.round(i.quantity * i.unitPrice))}`,
    ),
    os.discount > 0 ? `Desconto: − ${money(os.discount)}` : "",
    `*Novo Valor Total da OS: ${money(os.total)}*` +
      (os.paid > 0 ? ` (pago: ${money(os.paid)} · saldo restante: ${money(os.balance)})` : ""),
    "",
    "Você pode conferir todos os detalhes e aprovar online pelo celular:",
    trackingUrl,
    "",
    "Ficamos à disposição para esclarecer qualquer dúvida!",
  ]
    .filter((l, i, arr) => l !== "" || (arr[i - 1] !== "" && i !== arr.length - 1))
    .join("\n");

  const warrantyUntil = os.deliveredAt ? addDays(new Date(os.deliveredAt), WARRANTY_DAYS) : null;

  function handleCopyTracking() {
    navigator.clipboard.writeText(trackingUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 3000);
  }

  return (
    <>
      {/* ===================================================================== */}
      {/* 1. VISUALIZAÇÃO INTERATIVA EM TELA (OCULTA NA IMPRESSÃO FÍSICA)       */}
      {/* ===================================================================== */}
      <div className="print:hidden space-y-5 animate-fade-up">
        <PageHeader
          back={{ href: "/ordens", label: "Ordens de serviço" }}
          title={orderNumber(os.id)}
          badge={<OsBadge status={os.status} />}
          subtitle={
            <>
              Aberta em {fmtDateTime(os.openedAt)}
              {os.quoteId && (
                <>
                  {" · "}
                  <Link href={`/orcamentos/${os.quoteId}`} className="font-medium text-brand-600 hover:underline">
                    origem: {quoteNumber(os.quoteId)}
                  </Link>
                </>
              )}
            </>
          }
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCopyTracking}
                className="btn btn-secondary text-xs sm:text-sm font-semibold"
                title="Copiar link de acompanhamento para enviar ao cliente"
              >
                {copiedLink ? <Check className="size-4 text-emerald-600" /> : <Copy className="size-4 text-stone-500" />}
                {copiedLink ? "Link Copiado!" : "Copiar Link do Cliente"}
              </button>

              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  if (activeTab === "operacional") {
                    setActiveTab(os.status === "aguardando" || os.status === "diagnostico" ? "entrada" : "saida");
                    setTimeout(() => window.print(), 100);
                  } else {
                    window.print();
                  }
                }}
              >
                <Printer className="size-4" />
                Imprimir Documento A4
              </button>

              {os.status !== "cancelada" && hasAddedItems && (
                <a
                  href={whatsappUrl(os.customerPhone, messageAdditions)}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-secondary !border-amber-300 !bg-amber-50 text-amber-950 hover:!bg-amber-100 text-xs sm:text-sm font-bold"
                  title="Enviar mensagem com os itens adicionados para o cliente aprovar"
                >
                  <MessageCircle className="size-4 text-amber-600" />
                  Avisar Adicionais
                </a>
              )}

              {os.status !== "cancelada" && (
                <a
                  href={whatsappUrl(os.customerPhone, message)}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-primary !bg-emerald-600 !text-white hover:!bg-emerald-700"
                >
                  <MessageCircle className="size-4 text-white" />
                  {os.status === "pronto" ? "Avisar que está pronto" : "Avisar no WhatsApp"}
                </a>
              )}
            </div>
          }
        />

        {/* Seletor de Modo: Operacional vs Ficha de Entrada vs Termo de Garantia */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl bg-white p-2.5 shadow-2xs border border-line/60">
          <div className="flex flex-wrap items-center gap-1.5 bg-stone-100 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setActiveTab("operacional")}
              className={cn(
                "flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-bold transition-all",
                activeTab === "operacional"
                  ? "bg-white text-stone-900 shadow-sm"
                  : "text-stone-600 hover:text-stone-900",
              )}
            >
              <Wrench className="size-4 text-indigo-500" />
              Painel Operacional
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("vistoria")}
              className={cn(
                "flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-bold transition-all",
                activeTab === "vistoria"
                  ? "bg-white text-stone-900 shadow-sm"
                  : "text-stone-600 hover:text-stone-900",
              )}
            >
              <Camera className="size-4 text-brand-600" />
              Vistoria & Avarias
              {(os.attachments?.length || 0) > 0 && (
                <span className="size-4.5 rounded-full bg-brand-600 text-white text-[10px] flex items-center justify-center font-bold px-1.5 py-0.5">
                  {os.attachments?.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("box")}
              className={cn(
                "flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-bold transition-all",
                activeTab === "box"
                  ? "bg-white text-stone-900 shadow-sm"
                  : "text-stone-600 hover:text-stone-900",
              )}
            >
              <Clock className="size-4 text-lime-600" />
              Box & Cronômetro
              {os.timeEntries?.some((t) => t.status === "running") && (
                <span className="flex size-2 rounded-full bg-emerald-500 animate-pulse" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("entrada")}
              className={cn(
                "flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-bold transition-all",
                activeTab === "entrada"
                  ? "bg-white text-stone-900 shadow-sm"
                  : "text-stone-600 hover:text-stone-900",
              )}
            >
              <ClipboardList className="size-4 text-amber-500" />
              Ficha de Entrada (Prancheta)
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("saida")}
              className={cn(
                "flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-bold transition-all",
                activeTab === "saida"
                  ? "bg-white text-stone-900 shadow-sm"
                  : "text-stone-600 hover:text-stone-900",
              )}
            >
              <ShieldCheck className="size-4 text-emerald-600" />
              Termo de Saída & Garantia CDC
            </button>
          </div>

          <div className="flex items-center gap-2 px-2 text-xs text-muted">
            <Link
              href={`/rastreio/${os.publicToken || os.id}`}
              target="_blank"
              className="flex items-center gap-1 font-bold text-brand-600 hover:underline"
            >
              <ExternalLink className="size-3.5" />
              Ver tela do cliente
            </Link>
          </div>
        </div>

        {/* =================================================================== */}
        {/* CONTEÚDO DA ABA SELECIONADA                                         */}
        {/* =================================================================== */}

        {/* 1. PAINEL OPERACIONAL DA OS */}
        {activeTab === "operacional" && (
          <div className="space-y-5 animate-fade-up">
            <OrderStatusPanel id={os.id} status={os.status} balance={os.balance} />

            {/* Banner de Cronômetro Ativo se houver serviço rodando no Box */}
            {os.timeEntries?.some((t) => t.status === "running") && (
              <div className="flex items-center justify-between rounded-2xl bg-stone-900 px-5 py-3.5 text-white shadow-lg ring-1 ring-white/10">
                <div className="flex items-center gap-3">
                  <span className="flex size-3 rounded-full bg-lime-400 animate-pulse" />
                  <div>
                    <p className="text-xs font-bold text-white uppercase tracking-wider">
                      ⏱️ Serviço em andamento no Box
                    </p>
                    <p className="text-xs text-stone-300">
                      {os.timeEntries.find((t) => t.status === "running")?.serviceName} ·{" "}
                      <span className="text-lime-300 font-medium">
                        {os.timeEntries.find((t) => t.status === "running")?.mechanicName || "Mecânico"}
                      </span>
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab("box")}
                  className="rounded-xl bg-lime-400 px-3.5 py-1.5 text-xs font-black text-stone-950 hover:bg-lime-300 transition"
                >
                  Abrir Cronômetro
                </button>
              </div>
            )}

            <div className="grid items-start gap-5 xl:grid-cols-[1fr_22rem]">
              <div className="space-y-5">
                {os.complaint && (
                  <Card title="Queixa do cliente">
                    <p className="whitespace-pre-line text-sm">{os.complaint}</p>
                  </Card>
                )}

                <Card title="Serviços e peças" bodyClassName="p-0">
                  <ItemsManager
                    kind="os"
                    parentId={os.id}
                    items={os.items}
                    catalog={opts.catalog}
                    discount={os.discount}
                    editable={!finished}
                  />
                </Card>

                <Card title="Diagnóstico e responsáveis">
                  <OrderDetailsForm
                    id={os.id}
                    readOnly={finished}
                    mechanics={opts.mechanics}
                    initial={{
                      diagnosis: os.diagnosis || "",
                      notes: os.notes || "",
                      mechanicId: os.mechanicId ?? null,
                      promisedAt: toDateInput(os.promisedAt),
                      mileageIn: os.mileageIn,
                      fuelLevel: os.fuelLevel || "",
                      checklist: os.checklist || "",
                    }}
                  />
                </Card>

                <Card title="Linha do tempo">
                  <ol className="space-y-0">
                    {os.events.map((e, i) => (
                      <li key={e.id} className="relative flex gap-3 pb-5 last:pb-0">
                        {i < os.events.length - 1 && <span className="absolute left-[5px] top-3 h-full w-px bg-line" />}
                        <span className={cn("relative z-10 mt-1.5 size-[11px] shrink-0 rounded-full ring-4 ring-white", EVENT_DOT[e.kind] ?? EVENT_DOT.info)} />
                        <div>
                          <p className="text-sm">{e.message}</p>
                          <p className="text-xs text-muted">{fmtDateTime(e.createdAt)}</p>
                        </div>
                      </li>
                    ))}
                  </ol>
                </Card>
                <Card title="Vistoria de Pátio & Fotos">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold text-stone-800">
                          Tanque: <b>{os.fuelLevel || "Não inf."}</b>
                        </span>
                        <span className="text-stone-300">·</span>
                        <span className="text-xs text-stone-600">
                          Km: <b>{os.mileageIn ? os.mileageIn.toLocaleString("pt-BR") : "0"}</b>
                        </span>
                        <span className="text-stone-300">·</span>
                        <span className="text-xs text-stone-600">
                          Fotos: <b>{os.attachments?.length || 0} anexada(s)</b>
                        </span>
                      </div>
                      <p className="text-[11px] text-muted">
                        Fotos de câmera comprimidas em WebP e mapa de avarias nos 5 ângulos do veículo.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab("vistoria")}
                      className="btn btn-secondary btn-sm font-bold flex items-center gap-1.5 shrink-0"
                    >
                      <Camera className="size-3.5 text-brand-600" />
                      Abrir Vistoria Completa
                    </button>
                  </div>
                </Card>
              </div>

              <div className="space-y-5">
                <Card title="Cliente">
                  <div className="flex items-center gap-3">
                    <Avatar name={os.customerName} size="lg" />
                    <div className="min-w-0">
                      <Link href={`/clientes/${os.customerId}`} className="block truncate font-semibold hover:text-brand-600">
                        {os.customerName}
                      </Link>
                      {os.customerPhone && (
                        <p className="mt-0.5 flex items-center gap-1.5 text-sm text-muted">
                          <Phone className="size-3.5" />
                          {os.customerPhone}
                        </p>
                      )}
                    </div>
                  </div>
                </Card>

                <Card title="Veículo">
                  <div className="flex items-center gap-4">
                    <Plate plate={os.plate} size="lg" />
                    <div className="text-sm">
                      <p className="font-semibold">
                        {os.brand} {os.model}
                      </p>
                      <p className="text-muted">{[os.year, os.color].filter(Boolean).join(" · ")}</p>
                    </div>
                  </div>
                  <ul className="mt-4 space-y-2 text-sm text-muted">
                    <li className="flex items-center gap-2">
                      <Gauge className="size-4" />
                      {os.mileageIn > 0 ? `${os.mileageIn.toLocaleString("pt-BR")} km na entrada` : "Km não informado"}
                    </li>
                    <li className="flex items-center gap-2">
                      <User className="size-4" />
                      {os.mechanicName ?? "Mecânico a definir"}
                    </li>
                    <li className="flex items-center gap-2">
                      <CalendarClock className="size-4" />
                      {os.promisedAt ? (
                        <span className={late ? "font-semibold text-rose-600" : ""}>
                          Prometido para {fmtDate(os.promisedAt)} ({relativeDay(os.promisedAt)})
                        </span>
                      ) : (
                        "Sem previsão registrada"
                      )}
                    </li>
                  </ul>
                </Card>

                <Card title="Financeiro da OS">
                  <PaymentPanel
                    orderId={os.id}
                    total={os.total}
                    paid={os.paid}
                    balance={os.balance}
                    payments={os.payments}
                    disabled={os.status === "cancelada"}
                    customer={{
                      name: os.customerName,
                      phone: os.customerPhone,
                      document: os.customerDocument,
                    }}
                    vehicle={{
                      brand: os.brand,
                      model: os.model,
                      plate: os.plate,
                      year: os.year,
                    }}
                    workshop={workshop}
                  />
                </Card>

                {warrantyUntil && (
                  <Card title="Garantia do serviço">
                    <div className="flex items-start gap-3 text-sm">
                      <ShieldCheck className="size-5 shrink-0 text-emerald-600" />
                      <div>
                        <p className="font-semibold text-ink">
                          Até {fmtDate(warrantyUntil)}
                        </p>
                        <p className="mt-0.5 text-xs text-muted">
                          {WARRANTY_DAYS} dias conforme Art. 26 do Código de Defesa do Consumidor.
                        </p>
                      </div>
                    </div>
                  </Card>
                )}
              </div>
            </div>
          </div>
        )}

        {/* 2. VISTORIA DE PÁTIO, FOTOS OTIMIZADAS & AVARIAS */}
        {activeTab === "vistoria" && (
          <div className="animate-fade-up">
            <InspectionManager
              orderId={os.id}
              customerName={os.customerName}
              initialChecklist={os.checklist}
              initialFuelLevel={os.fuelLevel}
              initialMileageIn={os.mileageIn}
              initialAttachments={os.attachments || []}
              diagnosis={os.diagnosis}
              internalNotes={os.notes}
              mechanicId={os.mechanicId}
              promisedAt={toDateInput(os.promisedAt)}
              readOnly={os.status === "cancelada"}
            />
          </div>
        )}

        {/* 3. BOX OPERACIONAL & CRONÔMETRO DE HORAS */}
        {activeTab === "box" && (
          <div className="animate-fade-up">
            <WorkOrderTimerPanel
              workOrderId={os.id}
              mechanics={opts.mechanics}
              orderMechanicId={os.mechanicId}
              items={os.items}
              timeEntries={os.timeEntries || []}
              readOnly={os.status === "cancelada"}
            />
          </div>
        )}

        {/* 4. FICHA DE ENTRADA / PRANCHETA DA OFICINA */}
        {activeTab === "entrada" && (
          <div className="animate-fade-up">
            <div className="mb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-stone-100 rounded-xl p-3">
              <span className="text-xs font-bold text-stone-700">
                📄 Visualização prévia da Ficha de Recepção e Checklist A4
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowIntakeSigModal(true)}
                  className="btn btn-secondary btn-sm !bg-white font-bold"
                >
                  <PenLine className="size-3.5 text-graphite-900" />
                  Coletar Assinatura de Entrada
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="btn btn-primary btn-sm"
                >
                  <Printer className="size-3.5" />
                  Imprimir Ficha de Entrada
                </button>
              </div>
            </div>
            <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm max-w-4xl mx-auto">
              <CommercialOrderDocument order={os} workshop={workshop} mode="entrada" />
            </div>
          </div>
        )}

        {/* 4. TERMO DE SAÍDA & GARANTIA CDC */}
        {activeTab === "saida" && (
          <div className="animate-fade-up">
            <div className="mb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-stone-100 rounded-xl p-3">
              <span className="text-xs font-bold text-stone-700">
                📄 Visualização prévia do Termo de Retirada, Quitação e Garantia CDC
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowExitSigModal(true)}
                  className="btn btn-secondary btn-sm !bg-white font-bold"
                >
                  <PenLine className="size-3.5 text-emerald-600" />
                  {os.signatureUrl ? "Ver / Reassinar Retirada" : "Coletar Assinatura de Retirada"}
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="btn btn-primary btn-sm"
                >
                  <Printer className="size-3.5" />
                  Imprimir Termo de Garantia
                </button>
              </div>
            </div>
            <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm max-w-4xl mx-auto">
              <CommercialOrderDocument order={os} workshop={workshop} mode="saida" />
            </div>
          </div>
        )}
      </div>

      {/* Modal de Assinatura de Entrada */}
      {showIntakeSigModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs animate-fade-in">
          <div className="w-full max-w-lg rounded-3xl bg-white p-5 shadow-2xl relative">
            <button
              type="button"
              onClick={() => setShowIntakeSigModal(false)}
              className="absolute right-4 top-4 size-8 flex items-center justify-center rounded-full bg-stone-100 text-stone-600 hover:bg-stone-200"
            >
              <X className="size-4" />
            </button>
            <DigitalSignaturePad
              title="Assinatura de Recepção & Vistoria"
              description="Autorizo a realização de vistoria técnica e testes no veículo, conferindo os itens assinalados no checklist de entrada:"
              customerName={os.customerName}
              orderId={os.id}
              onSave={async (signatureBase64, signerName) => {
                const res = await signOrderIntake(os.id, signerName, signatureBase64);
                if (res.ok) {
                  setShowIntakeSigModal(false);
                }
                return res;
              }}
              onCancel={() => setShowIntakeSigModal(false)}
            />
          </div>
        </div>
      )}

      {/* Modal de Assinatura de Retirada & Garantia CDC */}
      {showExitSigModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs animate-fade-in">
          <div className="w-full max-w-lg rounded-3xl bg-white p-5 shadow-2xl relative">
            <button
              type="button"
              onClick={() => setShowExitSigModal(false)}
              className="absolute right-4 top-4 size-8 flex items-center justify-center rounded-full bg-stone-100 text-stone-600 hover:bg-stone-200"
            >
              <X className="size-4" />
            </button>
            <DigitalSignaturePad
              title="Assinatura de Retirada & Garantia CDC"
              description="Declaro ter recebido o veículo devidamente testado e reparado, ciente do termo de garantia legal de 90 dias:"
              customerName={os.customerName}
              orderId={os.id}
              initialSigned={Boolean(os.signatureUrl)}
              signatureUrl={os.signatureUrl}
              signedAt={os.signedAt}
              signedBy={os.signedBy}
              onSave={async (signatureBase64, signerName) => {
                const res = await signOrderDelivery(os.id, signerName, signatureBase64);
                if (res.ok) {
                  setShowExitSigModal(false);
                }
                return res;
              }}
              onCancel={() => setShowExitSigModal(false)}
            />
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* 2. VISUALIZAÇÃO FÍSICA A4 (EXIBIDA SOMENTE DURANTE A IMPRESSÃO)       */}
      {/* ===================================================================== */}
      <div className="hidden print:block w-full">
        <CommercialOrderDocument
          order={os}
          workshop={workshop}
          mode={activeTab === "entrada" ? "entrada" : "saida"}
        />
      </div>
    </>
  );
}
