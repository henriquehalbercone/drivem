"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { DigitalSignaturePad } from "@/components/DigitalSignaturePad";
import { approveOrderAdditionalItems } from "@/actions/public";
import {
  CalendarClock,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  ShieldCheck,
  Sparkles,
  User,
  Wrench,
} from "lucide-react";
import {
  fmtDate,
  fmtDateTime,
  fmtQty,
  formatPlate,
  money,
  orderNumber,
  relativeDay,
  whatsappUrl,
} from "@/lib/format";
import { OS_STATUS_META, type OsStatus } from "@/lib/domain";
import type { WorkshopConfig } from "@/lib/workshop";

type PublicTrackingProps = {
  order: {
    id: number;
    publicToken?: string;
    status: OsStatus;
    complaint?: string;
    diagnosis?: string;
    openedAt: Date | string;
    promisedAt?: Date | string | null;
    readyAt?: Date | string | null;
    deliveredAt?: Date | string | null;
    customerName: string;
    brand: string;
    model: string;
    year?: number | null;
    color?: string;
    plate: string;
    mileageIn: number;
    mechanicName?: string | null;
    events?: { id: number; kind: string; message: string; createdAt: Date | string }[];
    items: {
      id: number;
      type: "servico" | "peca";
      description: string;
      unit?: string;
      quantity: number;
      unitPrice: number;
    }[];
    total: number;
    paid: number;
    balance: number;
  };
  workshop: WorkshopConfig;
};

export function PublicOrderTrackingView({ order, workshop }: PublicTrackingProps) {
  const router = useRouter();
  const [copiedPix, setCopiedPix] = useState(false);
  const [isPendingAddition, startAdditionTransition] = useTransition();
  const [isAdditionApproved, setIsAdditionApproved] = useState(false);

  // Polling em tempo real (atualiza automaticamente a cada 4 segundos)
  useEffect(() => {
    const timer = setInterval(() => {
      router.refresh();
    }, 4000);
    return () => clearInterval(timer);
  }, [router]);

  // Identifica se há itens adicionados durante os trabalhos técnicos
  const itemEvents = order.events?.filter((e) => e.kind === "item") || [];
  const hasAdditions = itemEvents.length > 0;
  const hasApprovedAdditions =
    order.events?.some((e) => e.message.includes("aprovou online os novos itens")) || false;

  function handleApproveAdditions() {
    if (!confirm("Confirmar a aprovação das inclusões e novos itens da sua Ordem de Serviço?")) return;
    startAdditionTransition(async () => {
      const res = await approveOrderAdditionalItems(order.publicToken || order.id);
      if (res.ok) {
        setIsAdditionApproved(true);
      } else {
        alert(res.error || "Não foi possível confirmar a aprovação.");
      }
    });
  }

  const steps = [
    {
      id: "recebido",
      title: "1. Veículo Recebido",
      desc: "Entrada registrada no pátio e vistoria inicial realizada.",
      done: true,
      current: order.status === "aguardando",
    },
    {
      id: "diagnostico",
      title: "2. Diagnóstico & Desmontagem",
      desc: "Avaliação técnica dos componentes e aprovação das peças.",
      done: order.status !== "aguardando",
      current: order.status === "diagnostico" || order.status === "aguardando_peca",
    },
    {
      id: "execucao",
      title: "3. Serviços em Execução",
      desc: "Mão de obra mecânica e substituição de peças no box.",
      done: ["execucao", "pronto", "entregue"].includes(order.status),
      current: order.status === "execucao",
    },
    {
      id: "pronto",
      title: "4. Pronto p/ Retirada! 🎉",
      desc: "Serviço finalizado, testes de rodagem concluídos.",
      done: ["pronto", "entregue"].includes(order.status),
      current: order.status === "pronto",
    },
    {
      id: "entregue",
      title: "5. Entregue com Garantia",
      desc: "Veículo entregue com garantia legal de 90 dias.",
      done: order.status === "entregue",
      current: false,
    },
  ];

  function handleCopyPix() {
    if (!workshop.pixKey) return;
    navigator.clipboard.writeText(workshop.pixKey);
    setCopiedPix(true);
    setTimeout(() => setCopiedPix(false), 3000);
  }

  const isReady = order.status === "pronto";
  const isDelivered = order.status === "entregue";
  const msgDuvida = `Olá, ${workshop.name}! Gostaria de saber uma informação sobre a OS ${orderNumber(order.id)} do meu ${order.brand} ${order.model} (${order.plate}).`;

  const mapQuery = encodeURIComponent(
    `${workshop.address.street}, ${workshop.address.number}, ${workshop.address.city} ${workshop.address.state}`,
  );
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${mapQuery}`;

  return (
    <div className="min-h-screen bg-[#f4f5fa] py-6 px-3 sm:px-6 font-sans text-stone-900">
      <div className="mx-auto max-w-2xl space-y-5">
        {/* BADGE DE RASTREAMENTO EM TEMPO REAL */}
        <div className="flex items-center justify-between px-4 py-2.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-xs font-medium text-emerald-900 shadow-2xs animate-fade-in">
          <div className="flex items-center gap-2.5">
            <span className="relative flex size-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full size-2.5 bg-emerald-500"></span>
            </span>
            <span className="font-black text-emerald-950 uppercase tracking-wider text-[11px]">
              Rastreamento ao Vivo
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
                🚗
              </div>
              <div>
                <h1 className="text-xl font-black text-stone-950 tracking-tight">
                  {workshop.name}
                </h1>
                <p className="text-xs text-stone-600 font-medium">Acompanhamento de Serviço em Tempo Real</p>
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
                  WhatsApp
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

        {/* ALERTA DE VEÍCULO PRONTO */}
        {isReady && (
          <div className="rounded-3xl bg-emerald-600 text-white p-6 shadow-lg shadow-emerald-600/20 text-center animate-fade-in">
            <div className="mx-auto grid size-14 place-items-center rounded-full bg-white text-emerald-600 mb-3 shadow-sm">
              <Sparkles className="size-8" />
            </div>
            <h2 className="text-xl sm:text-2xl font-black">Seu Veículo Está Pronto!</h2>
            <p className="mt-1 text-xs sm:text-sm text-emerald-100 max-w-md mx-auto">
              Todos os serviços e testes foram concluídos com sucesso. Você já pode vir retirar seu carro na oficina!
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              <a
                href={mapsUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-white text-stone-900 px-4 py-2 text-xs font-black shadow-md hover:bg-stone-50"
              >
                <Navigation className="size-4 text-emerald-600" />
                Como Chegar (Google Maps / Waze)
              </a>
            </div>
          </div>
        )}

        {/* DADOS DO VEÍCULO & ORDEM */}
        <div className="rounded-3xl bg-white p-5 sm:p-6 shadow-sm border border-stone-200/80 space-y-4">
          <div className="flex items-center justify-between border-b border-stone-100 pb-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
                Ordem de Serviço {orderNumber(order.id)}
              </p>
              <h2 className="text-lg sm:text-xl font-black text-stone-950">
                {order.brand} {order.model}
              </h2>
              <p className="text-xs text-stone-600">
                {[order.year, order.color].filter(Boolean).join(" · ")}
              </p>
            </div>
            <div className="inline-flex items-center px-3 py-1 rounded-xl border-2 border-stone-900 bg-white font-mono text-sm font-black tracking-wider shadow-2xs">
              {formatPlate(order.plate)}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
            <div className="bg-stone-50 rounded-2xl p-3 border border-stone-200/60">
              <span className="text-[10px] text-stone-500 font-bold uppercase block">Entrada</span>
              <span className="font-bold text-stone-900">{fmtDate(order.openedAt)}</span>
            </div>

            <div className="bg-stone-50 rounded-2xl p-3 border border-stone-200/60">
              <span className="text-[10px] text-stone-500 font-bold uppercase block">Previsão</span>
              <span className="font-bold text-stone-900">
                {order.promisedAt ? fmtDate(order.promisedAt) : "A confirmar"}
              </span>
            </div>

            <div className="col-span-2 sm:col-span-1 bg-stone-50 rounded-2xl p-3 border border-stone-200/60">
              <span className="text-[10px] text-stone-500 font-bold uppercase block">Mecânico</span>
              <span className="font-bold text-stone-900 truncate block">
                {order.mechanicName || "Equipe Técnica"}
              </span>
            </div>
          </div>
        </div>

        {/* LINHA DO TEMPO EM ETAPAS VISUAIS */}
        <div className="rounded-3xl bg-white p-5 sm:p-6 shadow-sm border border-stone-200/80 space-y-4">
          <h3 className="text-sm font-black text-stone-950 uppercase tracking-wider border-b border-stone-100 pb-2">
            Status do Serviço no Pátio
          </h3>

          <div className="space-y-4 pt-1">
            {steps.map((st, i) => (
              <div key={st.id} className="flex items-start gap-3.5">
                <div className="flex flex-col items-center">
                  <div
                    className={`grid size-8 place-items-center rounded-full text-xs font-bold transition-all ${
                      st.current
                        ? "bg-[#cbf348] text-stone-950 ring-4 ring-[#cbf348]/30 font-black scale-110"
                        : st.done
                          ? "bg-emerald-500 text-white"
                          : "bg-stone-100 text-stone-400 border border-stone-200"
                    }`}
                  >
                    {st.done ? <Check className="size-4" /> : i + 1}
                  </div>
                  {i < steps.length - 1 && (
                    <div
                      className={`w-0.5 h-10 my-1 ${
                        st.done ? "bg-emerald-500" : "bg-stone-200"
                      }`}
                    />
                  )}
                </div>

                <div className="pt-0.5">
                  <p
                    className={`text-sm font-bold ${
                      st.current
                        ? "text-stone-950 font-black"
                        : st.done
                          ? "text-stone-900"
                          : "text-stone-400"
                    }`}
                  >
                    {st.title}
                    {st.current && (
                      <span className="ml-2 inline-block rounded-full bg-stone-900 px-2 py-0.5 text-[10px] font-bold text-white uppercase">
                        Agora
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-stone-500 mt-0.5 leading-relaxed">
                    {st.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ITENS QUE ESTÃO SENDO FEITOS */}
        {order.items.length > 0 && (
          <div className="rounded-3xl bg-white p-5 sm:p-6 shadow-sm border border-stone-200/80 space-y-4">
            <div className="flex items-center justify-between border-b border-stone-100 pb-2">
              <h3 className="text-sm font-black text-stone-950 uppercase tracking-wider">
                Serviços e Peças ({order.items.length})
              </h3>
              <span className="text-xs font-black text-stone-900 tabular-nums">
                Total: {money(order.total)}
              </span>
            </div>

            {/* ALERTA DE ADICIONAIS / NOVOS ITENS IDENTIFICADOS */}
            {hasAdditions && (
              <div className="rounded-2xl bg-amber-500/10 border border-amber-500/30 p-3.5 space-y-2.5">
                <div className="flex items-start gap-2.5">
                  <div className="text-base select-none">⚠️</div>
                  <div className="flex-1 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-black text-amber-950">Inclusão de Novos Itens / Serviços</span>
                      <span className="text-[10px] font-bold uppercase bg-amber-200 text-amber-900 px-2 py-0.5 rounded-full">
                        Atualizado
                      </span>
                    </div>
                    <p className="text-amber-800 mt-1 leading-relaxed">
                      Durante a revisão técnica no box mecânico, foram identificados itens adicionais necessários para a conclusão segura do serviço.
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {hasApprovedAdditions || isAdditionApproved ? (
                    <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 text-emerald-800 px-3 py-1 text-xs font-bold">
                      <CheckCircle2 className="size-3.5 text-emerald-600" />
                      Alterações Aprovadas por Você
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={isPendingAddition}
                      onClick={handleApproveAdditions}
                      className="btn btn-primary !bg-[#cbf348] !text-stone-950 hover:!bg-[#bce437] text-xs font-black py-1.5 px-3"
                    >
                      {isPendingAddition ? "Confirmando..." : "✅ Confirmar & Aprovar Novos Itens"}
                    </button>
                  )}
                  {workshop.whatsapp && (
                    <a
                      href={whatsappUrl(
                        workshop.whatsapp,
                        `Olá, ${workshop.name}! Vi os novos itens adicionados na OS ${orderNumber(order.id)} e gostaria de tirar uma dúvida.`,
                      )}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-bold text-stone-600 hover:text-stone-900 bg-white border border-stone-200 rounded-full px-3 py-1 shadow-2xs"
                    >
                      <MessageCircle className="size-3 text-emerald-600" />
                      Dúvidas no WhatsApp
                    </a>
                  )}
                </div>
              </div>
            )}

            <div className="divide-y divide-stone-100">
              {order.items.map((it) => (
                <div key={it.id} className="py-2.5 flex items-center justify-between text-xs gap-3">
                  <div>
                    <p className="font-bold text-stone-900">{it.description}</p>
                    <p className="text-[11px] text-stone-500">
                      {it.type === "servico" ? "Serviço / Mão de Obra" : "Peça Nova"} · {fmtQty(it.quantity)} {it.unit || "un"} × {money(it.unitPrice)}
                    </p>
                  </div>
                  <span className="text-xs font-black text-stone-950 tabular-nums shrink-0">
                    {money(Math.round(it.quantity * it.unitPrice))}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* RESUMO FINANCEIRO & CHAVE PIX */}
        <div className="rounded-3xl bg-white p-5 sm:p-6 shadow-sm border border-stone-200/80 space-y-4">
          <h3 className="text-sm font-black text-stone-950 uppercase tracking-wider border-b border-stone-100 pb-2">
            Resumo Financeiro
          </h3>

          <div className="rounded-2xl bg-stone-50 p-4 border border-stone-200/80 space-y-2 text-xs">
            <div className="flex justify-between text-stone-600">
              <span>Valor Total dos Serviços:</span>
              <span className="tabular-nums font-semibold">{money(order.total)}</span>
            </div>
            <div className="flex justify-between text-emerald-700 font-bold">
              <span>Total Já Pago:</span>
              <span className="tabular-nums">− {money(order.paid)}</span>
            </div>
            <div className="border-t border-stone-200 pt-2 flex items-baseline justify-between">
              <span className="text-sm font-black text-stone-950">SALDO A PAGAR NA RETIRADA:</span>
              <span
                className={`text-lg font-black tabular-nums ${
                  order.balance > 0 ? "text-rose-700" : "text-emerald-700"
                }`}
              >
                {order.balance > 0 ? money(order.balance) : "QUITADO"}
              </span>
            </div>
          </div>

          {order.balance > 0 && workshop.pixKey && (
            <div className="rounded-2xl bg-emerald-50/50 border border-emerald-200/80 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div>
                <p className="font-bold text-emerald-900">
                  Chave Pix da Oficina ({workshop.pixKeyType}):
                </p>
                <p className="font-mono font-bold text-stone-900 break-all">{workshop.pixKey}</p>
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
          )}
        </div>

        {/* LOCALIZAÇÃO E CONTATO DA OFICINA */}
        <div className="rounded-3xl bg-white p-5 sm:p-6 shadow-sm border border-stone-200/80 space-y-3">
          <div className="flex items-center gap-2">
            <MapPin className="size-4 text-rose-600" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-stone-800">
              Endereço da Oficina para Retirada
            </h3>
          </div>
          <div className="text-xs text-stone-700 space-y-1">
            <p className="font-bold text-stone-900">
              {workshop.address.street}, {workshop.address.number}
              {workshop.address.complement && ` · ${workshop.address.complement}`}
            </p>
            <p>
              {workshop.address.neighborhood} — {workshop.address.city}/{workshop.address.state} — CEP{" "}
              {workshop.address.zipCode}
            </p>
            <p className="text-stone-500">Horário: Segunda a sexta, das 8h às 18h</p>
          </div>
          <div className="pt-2">
            <a
              href={mapsUrl}
              target="_blank"
              rel="noreferrer"
              className="btn btn-secondary btn-sm inline-flex items-center gap-1.5"
            >
              <Navigation className="size-3.5 text-stone-600" />
              Abrir no Google Maps / Waze
            </a>
          </div>
        </div>

        {/* ASSINATURA DIGITAL DE RETIRADA */}
        {(order.status === "pronto" || order.status === "entregue") && (
          <DigitalSignaturePad
            orderToken={order.publicToken || String(order.id)}
            customerName={order.customerName}
            orderId={order.id}
          />
        )}

        {/* AVALIAÇÃO NPS */}
        {order.status === "entregue" && (
          <div className="rounded-3xl bg-emerald-500/10 border border-emerald-500/20 p-5 sm:p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <Sparkles className="size-6 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-bold text-emerald-950">Como foi a sua experiência com o serviço?</p>
                <p className="text-xs text-emerald-800 mt-0.5">
                  Sua opinião ajuda nossa equipe técnica a manter o mais alto padrão de transparência e agilidade.
                </p>
              </div>
            </div>
            <Link
              href={`/avaliar/${order.publicToken || order.id}`}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-5 py-3 text-xs font-black text-[#14151b] hover:brightness-105 transition-all shadow-md shadow-emerald-500/20 shrink-0"
            >
              <span>Avaliar Atendimento</span>
            </Link>
          </div>
        )}

        {/* GARANTIA */}
        <div className="rounded-3xl bg-white p-5 shadow-sm border border-stone-200/80 flex items-start gap-3">
          <ShieldCheck className="size-6 text-emerald-600 shrink-0 mt-0.5" />
          <div className="text-xs">
            <p className="font-bold text-stone-950">Garantia Legal de 90 Dias</p>
            <p className="text-stone-600 leading-relaxed mt-0.5">
              Todos os serviços realizados pela {workshop.name} possuem garantia legal de 90 dias conforme Art. 26 do Código de Defesa do Consumidor.
            </p>
          </div>
        </div>

        {/* RODAPÉ */}
        <footer className="text-center text-xs text-stone-500 py-4">
          <p>
            {workshop.name} · Tel: {workshop.phone} · WhatsApp: {workshop.whatsapp}
          </p>
          <p className="mt-1 text-[11px] text-stone-400">
            Plataforma de Atendimento Drivem
          </p>
        </footer>
      </div>
    </div>
  );
}
