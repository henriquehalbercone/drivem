import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { getFormOptions, getQuote } from "@/lib/queries";
import { getWorkshopConfig } from "@/lib/workshop-server";
import { QuoteDetailView } from "@/components/QuoteDetailView";
import {
  dayDiff,
  firstName,
  fmtDate,
  fmtQty,
  money,
  orderNumber,
  quoteNumber,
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

  const [quote, opts, workshop] = await Promise.all([
    getQuote(id),
    getFormOptions(),
    getWorkshopConfig(),
  ]);

  if (!quote) notFound();

  const expired = quote.status === "enviado" && !!quote.validUntil && dayDiff(quote.validUntil) < 0;
  const editable = quote.status === "rascunho";

  const headerList = await headers();
  const host = headerList.get("x-forwarded-host") || headerList.get("host") || "";
  const proto = headerList.get("x-forwarded-proto") || "https";
  const baseUrl = host
    ? `${proto}://${host}`
    : (process.env.NEXT_PUBLIC_APP_URL || "https://mecora.henriquehalbercone.workers.dev");
  const proposalUrl = `${baseUrl}/proposta/${quote.publicToken || quote.id}`;

  const message = [
    `Olá, ${firstName(quote.customerName)}! Aqui é da ${workshop.name} 🔧`,
    `Segue o orçamento ${quoteNumber(quote.id)} para o seu ${quote.brand} ${quote.model} (${quote.plate}):`,
    "",
    ...quote.items.map((i) => `• ${fmtQty(i.quantity)} ${i.unit || (i.type === "servico" ? "h" : "un")} × ${i.description} — ${money(Math.round(i.quantity * i.unitPrice))}`),
    quote.discount > 0 ? `Desconto: − ${money(quote.discount)}` : "",
    `*Total: ${money(quote.total)}*`,
    quote.validUntil ? `Válido até ${fmtDate(quote.validUntil)}.` : "",
    "",
    `Você também pode visualizar todos os detalhes e aprovar online pelo celular:`,
    proposalUrl,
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
    <QuoteDetailView
      quote={quote}
      opts={opts}
      expired={expired}
      editable={editable}
      whatsappHref={whatsappUrl(quote.customerPhone, message)}
      steps={steps}
      workshop={workshop}
    />
  );
}
