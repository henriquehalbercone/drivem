import { notFound } from "next/navigation";
import { getQuote } from "@/lib/queries";
import { getWorkshopConfig } from "@/lib/workshop-server";
import { PublicQuoteView } from "@/components/PublicQuoteView";
import { quoteNumber } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const quote = await getQuote(id.trim());
  return {
    title: `Proposta ${quote ? quoteNumber(quote.id) : "Comercial"} · Drivem`,
  };
}

export default async function PublicQuotePage({ params }: { params: Promise<{ id: string }> }) {
  const { id: raw } = await params;
  if (!raw || !raw.trim()) notFound();

  const isNumeric = /^\d+$/.test(raw.trim());
  if (isNumeric && process.env.NODE_ENV === "production") {
    notFound();
  }

  const quote = await getQuote(raw.trim());
  if (!quote) notFound();

  const workshop = await getWorkshopConfig(quote.workshopId);

  return <PublicQuoteView quote={quote} workshop={workshop} />;
}
