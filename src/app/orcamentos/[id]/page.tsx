import Link from "next/link";
import { notFound } from "next/navigation";
import { Check, Mail, Phone } from "lucide-react";
import { getFormOptions, getQuote } from "@/lib/queries";
import { ItemsManager } from "@/components/ItemsManager";
import { QuoteActions } from "@/components/QuoteActions";
import { Avatar, Card, PageHeader, Plate, QuoteBadge, cn } from "@/components/ui";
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
  return { title: quoteNumber(Number(id) || 0) };
}

export default async function QuoteDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: raw } = await params;
  const id = Number(raw);
  if (!Number.isInteger(id)) notFound();
  const [quote, opts] = await Promise.all([getQuote(id), getFormOptions()]);
  if (!quote) notFound();

  const expired = quote.status === "enviado" && !!quote.validUntil && dayDiff(quote.validUntil) < 0;
  const editable = quote.status === "rascunho" || quote.status === "enviado";

  const message = [
    `Olá, ${firstName(quote.customerName)}! Aqui é da Mecora 🔧`,
    `Segue o orçamento ${quoteNumber(quote.id)} para o seu ${quote.brand} ${quote.model} (${quote.plate}):`,
    "",
    ...quote.items.map((i) => `• ${i.quantity}× ${i.description} — ${money(i.quantity * i.unitPrice)}`),
    quote.discount > 0 ? `Desconto: − ${money(quote.discount)}` : "",
    `*Total: ${money(quote.total)}*`,
    quote.validUntil ? `Válido até ${fmtDate(quote.validUntil)}.` : "",
    "",
    "Posso confirmar o serviço e agendar a entrada do veículo?",
  ]
    .filter((l, i, arr) => l !== "" || (arr[i - 1] !== "" && i !== arr.length - 1))
    .join("\n");

  const steps = [
    { label: "Criado", at: quote.createdAt, done: true },
    { label: "Enviado ao cliente", at: quote.sentAt, done: !!quote.sentAt },
    { label: "Aprovado", at: quote.approvedAt, done: !!quote.approvedAt },
    {
      label: quote.order ? `OS ${orderNumber(quote.order.id)} aberta` : "Ordem de serviço",
      at: null,
      done: quote.status === "convertido",
    },
  ];

  return (
    <div className="animate-fade-up">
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
          <QuoteActions
            id={quote.id}
            status={quote.status}
            expired={expired}
            whatsappHref={whatsappUrl(quote.customerPhone, message)}
            orderId={quote.order?.id ?? null}
            mechanics={opts.mechanics}
            defaultMileage={quote.mileage}
            defaultPromised={toDateInput(addDays(new Date(), 2))}
          />
        }
      />

      {/* Cabeçalho exclusivo para impressão */}
      <div className="mb-6 hidden border-b border-line pb-4 print:block">
        <p className="text-lg font-bold">Mecora · Oficina Central</p>
        <p className="text-sm text-muted">Orçamento de serviços automotivos</p>
      </div>

      <div className="grid items-start gap-5 xl:grid-cols-[1fr_22rem]">
        <div className="space-y-5">
          <Card title="Serviços e peças" bodyClassName="p-0">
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
            <Card title="Detalhes">
              {quote.complaint && (
                <div>
                  <p className="label">Queixa do cliente</p>
                  <p className="whitespace-pre-line text-sm">{quote.complaint}</p>
                </div>
              )}
              {quote.notes && (
                <div className={cn(quote.complaint && "mt-4")}>
                  <p className="label">Observações</p>
                  <p className="whitespace-pre-line text-sm">{quote.notes}</p>
                </div>
              )}
            </Card>
          )}
        </div>

        <div className="space-y-5">
          <Card title="Cliente">
            <div className="flex items-center gap-3">
              <Avatar name={quote.customerName} size="lg" />
              <div className="min-w-0">
                <Link href={`/clientes/${quote.customerId}`} className="block truncate font-semibold hover:text-brand-600">
                  {quote.customerName}
                </Link>
                {quote.customerDocument && <p className="text-xs text-muted">{quote.customerDocument}</p>}
              </div>
            </div>
            <ul className="mt-4 space-y-2 text-sm text-muted">
              {quote.customerPhone && (
                <li className="flex items-center gap-2">
                  <Phone className="size-4" />
                  {quote.customerPhone}
                </li>
              )}
              {quote.customerEmail && (
                <li className="flex items-center gap-2">
                  <Mail className="size-4" />
                  <span className="truncate">{quote.customerEmail}</span>
                </li>
              )}
            </ul>
          </Card>

          <Card title="Veículo">
            <div className="flex items-center gap-4">
              <Plate plate={quote.plate} size="lg" />
              <div className="text-sm">
                <p className="font-semibold">
                  {quote.brand} {quote.model}
                </p>
                <p className="text-muted">
                  {[quote.year, quote.color].filter(Boolean).join(" · ")}
                </p>
                {quote.mileage > 0 && <p className="text-muted">{quote.mileage.toLocaleString("pt-BR")} km</p>}
              </div>
            </div>
          </Card>

          <Card title="Andamento" className="print:hidden">
            <ol className="relative space-y-4">
              {steps.map((s, i) => (
                <li key={s.label} className="relative flex gap-3">
                  {i < steps.length - 1 && (
                    <span className={cn("absolute left-[11px] top-6 h-[calc(100%+4px)] w-px", s.done && steps[i + 1].done ? "bg-brand-300" : "bg-line")} />
                  )}
                  <span
                    className={cn(
                      "z-10 grid size-6 shrink-0 place-items-center rounded-full text-white",
                      s.done ? "bg-brand-500" : "border-2 border-line bg-white",
                    )}
                  >
                    {s.done && <Check className="size-3.5" />}
                  </span>
                  <div className="-mt-0.5">
                    <p className={cn("text-sm font-medium", !s.done && "text-muted")}>{s.label}</p>
                    {s.at && <p className="text-xs text-muted">{fmtDateTime(s.at)}</p>}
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

          {/* Termo e Assinatura exclusivo para impressão */}
          <div className="hidden border-t-2 border-dashed border-stone-300 pt-8 mt-10 print:block">
            <p className="text-xs text-stone-600 mb-8 leading-relaxed">
              Orçamento preliminar válido pelo prazo informado acima. Havendo necessidade de serviços ou peças adicionais decorrentes da desmontagem, será solicitada nova autorização prévia.
            </p>
            <div className="grid grid-cols-2 gap-12 text-center text-xs text-stone-700">
              <div>
                <div className="border-b border-stone-800 pb-1 mb-1 font-semibold">{quote.customerName}</div>
                <p>Aprovação do Cliente</p>
              </div>
              <div>
                <div className="border-b border-stone-800 pb-1 mb-1 font-semibold">Mecora · Gestão Automotiva</div>
                <p>Orçamentista / Consultor Técnico</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
