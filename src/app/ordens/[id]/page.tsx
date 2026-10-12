import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { getFormOptions, getWorkOrder } from "@/lib/queries";
import { getWorkshopConfig } from "@/lib/workshop-server";
import { OrderDetailView } from "@/components/OrderDetailView";
import { orderNumber } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return { title: orderNumber(Number(id) || 0) };
}

export default async function OrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: raw } = await params;
  const id = Number(raw);
  if (!Number.isInteger(id)) notFound();

  const [os, opts, workshop] = await Promise.all([
    getWorkOrder(id),
    getFormOptions(),
    getWorkshopConfig(),
  ]);

  if (!os) notFound();

  const headerList = await headers();
  const host = headerList.get("x-forwarded-host") || headerList.get("host") || "";
  const proto = headerList.get("x-forwarded-proto") || "https";
  const baseUrl = host
    ? `${proto}://${host}`
    : (process.env.NEXT_PUBLIC_APP_URL || "https://drivem.henriquehalbercone.workers.dev");

  return <OrderDetailView os={os} opts={opts} workshop={workshop} baseUrl={baseUrl} />;
}
