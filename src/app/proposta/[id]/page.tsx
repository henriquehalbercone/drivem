import { notFound } from "next/navigation";
import { getQuote } from "@/lib/queries";
import { getWorkshopConfig } from "@/lib/workshop-server";
import { PublicQuoteView } from "@/components/PublicQuoteView";
import { quoteNumber } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const qId = Number(id);
  return {
    title: `Proposta ${Number.isInteger(qId) ? quoteNumber(qId) : "Comercial"} · Mecora`,
  };
}

export default async function PublicQuotePage({ params }: { params: Promise<{ id: string }> }) {
  const { id: raw } = await params;
  const id = Number(raw);
  if (!Number.isInteger(id)) notFound();

  const [quote, workshop] = await Promise.all([
    getQuote(id),
    getWorkshopConfig(),
  ]);

  if (!quote) notFound();

  return <PublicQuoteView quote={quote} workshop={workshop} />;
}
