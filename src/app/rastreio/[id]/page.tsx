import { notFound } from "next/navigation";
import { getWorkOrder } from "@/lib/queries";
import { getWorkshopConfig } from "@/lib/workshop-server";
import { PublicOrderTrackingView } from "@/components/PublicOrderTrackingView";
import { orderNumber } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const oId = Number(id);
  return {
    title: `Rastreio ${Number.isInteger(oId) ? orderNumber(oId) : "da Ordem"} · Mecora`,
  };
}

export default async function PublicTrackingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: raw } = await params;
  const id = Number(raw);
  if (!Number.isInteger(id)) notFound();

  const [order, workshop] = await Promise.all([
    getWorkOrder(id),
    getWorkshopConfig(),
  ]);

  if (!order) notFound();

  return <PublicOrderTrackingView order={order} workshop={workshop} />;
}
