import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowUpRight,
  CalendarClock,
  FileText,
  Gauge,
  HeartHandshake,
  MessageCircle,
  Phone,
  ShieldCheck,
  User,
} from "lucide-react";
import { getFormOptions, getWorkOrder } from "@/lib/queries";
import { ItemsManager } from "@/components/ItemsManager";
import { OrderDetailsForm, PaymentPanel } from "@/components/OrderForms";
import { OrderStatusPanel } from "@/components/OrderStatusPanel";
import { PrintButton } from "@/components/QuoteActions";
import { Avatar, Badge, Card, OsBadge, PageHeader, Plate, cn } from "@/components/ui";
import { FOLLOWUP_META, OS_STATUS_META, WARRANTY_DAYS } from "@/lib/domain";
import {
  addDays,
  dayDiff,
  firstName,
  fmtDate,
  fmtDateTime,
  money,
  orderNumber,
  quoteNumber,
  relativeDay,
  toDateInput,
  whatsappUrl,
} from "@/lib/format";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return { title: orderNumber(Number(id) || 0) };
}

const EVENT_DOT: Record<string, string> = {
  status: "bg-brand-500",
  payment: "bg-emerald-500",
  item: "bg-sky-500",
  info: "bg-stone-400",
};

export default async function OrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: raw } = await params;
  const id = Number(raw);
  if (!Number.isInteger(id)) notFound();
  const [os, opts] = await Promise.all([getWorkOrder(id), getFormOptions()]);
  if (!os) notFound();

  const finished = os.status === "entregue" || os.status === "cancelada";
  const late = !finished && os.status !== "pronto" && !!os.promisedAt && dayDiff(os.promisedAt) < 0;

  const message =
    os.status === "pronto"
      ? [
          `Olá, ${firstName(os.customerName)}! Boa notícia: o seu ${os.brand} ${os.model} (${os.plate}) já está pronto para retirada na Mecora.`,
          os.balance > 0 ? `O valor do serviço é ${money(os.total)}${os.paid > 0 ? ` (saldo de ${money(os.balance)})` : ""}.` : "",
          "Nosso horário é de segunda a sexta, das 8h às 18h. Até já!",
        ]
          .filter(Boolean)
          .join("\n")
      : `Olá, ${firstName(os.customerName)}! Atualização da ${orderNumber(os.id)} do seu ${os.brand} ${os.model} (${os.plate}): ${OS_STATUS_META[os.status].label.toLowerCase()}.`;

  const warrantyUntil = os.deliveredAt ? addDays(new Date(os.deliveredAt), WARRANTY_DAYS) : null;

  return (
    <div className="animate-fade-up">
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
          <>
            <PrintButton />
            {os.status !== "cancelada" && (
              <a href={whatsappUrl(os.customerPhone, message)} target="_blank" rel="noreferrer" className="btn btn-secondary">
                <MessageCircle className="size-4 text-emerald-600" />
                {os.status === "pronto" ? "Avisar que está pronto" : "WhatsApp"}
              </a>
            )}
          </>
        }
      />

      <div className="mb-6 hidden border-b border-line pb-4 print:block">
        <p className="text-lg font-bold">Mecora · Oficina Central</p>
        <p className="text-sm text-muted">Ordem de serviço {orderNumber(os.id)}</p>
      </div>

      <div className="mb-5">
        <OrderStatusPanel id={os.id} status={os.status} balance={os.balance} />
      </div>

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

          <Card title="Diagnóstico e responsáveis" className="print:break-inside-avoid">
            <OrderDetailsForm
              id={os.id}
              readOnly={finished}
              mechanics={opts.mechanics}
              initial={{
                diagnosis: os.diagnosis,
                notes: os.notes,
                mechanicId: os.mechanicId,
                promisedAt: toDateInput(os.promisedAt),
                mileageIn: os.mileageIn,
                fuelLevel: os.fuelLevel,
                checklist: os.checklist,
              }}
            />
          </Card>

          <Card title="Linha do tempo" className="print:hidden">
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
              <li className={cn("flex items-center gap-2", late && "font-medium text-rose-600")}>
                <CalendarClock className="size-4" />
                {os.deliveredAt
                  ? `Entregue em ${fmtDate(os.deliveredAt)}`
                  : os.promisedAt
                    ? `Previsão: ${fmtDate(os.promisedAt)} (${relativeDay(os.promisedAt)})`
                    : "Sem previsão de entrega"}
              </li>
            </ul>
          </Card>

          <Card title="Pagamento">
            <PaymentPanel
              orderId={os.id}
              total={os.total}
              paid={os.paid}
              balance={os.balance}
              disabled={os.status === "cancelada"}
              payments={os.payments}
            />
          </Card>

          {os.status === "entregue" && (
            <Card
              title="Pós-atendimento"
              action={
                <Link href="/pos-atendimento" className="inline-flex items-center gap-1 text-xs font-medium text-brand-600 hover:underline">
                  Abrir <ArrowUpRight className="size-3" />
                </Link>
              }
              className="print:hidden"
            >
              {warrantyUntil && (
                <div className="mb-4 flex items-start gap-3 rounded-xl bg-emerald-50 px-3.5 py-3 ring-1 ring-inset ring-emerald-200">
                  <ShieldCheck className="mt-0.5 size-5 shrink-0 text-emerald-600" />
                  <div className="text-sm">
                    <p className="font-semibold text-emerald-800">Garantia de {WARRANTY_DAYS} dias</p>
                    <p className="text-emerald-700">
                      {dayDiff(warrantyUntil) >= 0 ? "Válida até" : "Venceu em"} {fmtDate(warrantyUntil)}
                    </p>
                  </div>
                </div>
              )}
              <ul className="space-y-3">
                {os.followups.map((f) => (
                  <li key={f.id} className="flex items-start gap-3">
                    <HeartHandshake className="mt-0.5 size-4 shrink-0 text-stone-400" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium">{FOLLOWUP_META[f.type].label}</p>
                      <p className="text-xs text-muted">
                        {f.status === "concluido"
                          ? `Concluído em ${fmtDate(f.completedAt)}${f.rating !== null ? ` · nota ${f.rating}` : ""}`
                          : f.status === "dispensado"
                            ? "Dispensado"
                            : `Previsto ${fmtDate(f.dueAt)} (${relativeDay(f.dueAt)})`}
                      </p>
                    </div>
                    {f.status === "concluido" ? (
                      <Badge tone="emerald">Feito</Badge>
                    ) : f.status === "pendente" ? (
                      <Badge tone="amber">Pendente</Badge>
                    ) : null}
                  </li>
                ))}
              </ul>
            </Card>
          )}

          {os.quoteId && (
            <Link href={`/orcamentos/${os.quoteId}`} className="card flex items-center gap-3 p-4 transition-shadow hover:shadow-md print:hidden">
              <span className="grid size-9 place-items-center rounded-lg bg-violet-50 text-violet-700 ring-1 ring-inset ring-violet-200">
                <FileText className="size-4" />
              </span>
              <span className="text-sm">
                <span className="block font-medium">Orçamento de origem</span>
                <span className="text-muted">{quoteNumber(os.quoteId)}</span>
              </span>
              <ArrowUpRight className="ml-auto size-4 text-stone-400" />
            </Link>
          )}

          {/* Termo e Assinatura exclusivo para impressão / via do cliente */}
          <div className="hidden border-t-2 border-dashed border-stone-300 pt-8 mt-10 print:block">
            <p className="text-xs text-stone-600 mb-8 leading-relaxed">
              Declaro que recebi o veículo acima especificado com os serviços concluídos a contento e os itens/peças conferidos.
              Garantia legal de 90 dias conforme Código de Defesa do Consumidor (CDC) para serviços executados e peças novas aplicadas.
            </p>
            <div className="grid grid-cols-2 gap-12 text-center text-xs text-stone-700">
              <div>
                <div className="border-b border-stone-800 pb-1 mb-1 font-semibold">{os.customerName}</div>
                <p>Assinatura do Cliente</p>
              </div>
              <div>
                <div className="border-b border-stone-800 pb-1 mb-1 font-semibold">Mecora · Gestão Automotiva</div>
                <p>Responsável Técnico / Oficina</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
