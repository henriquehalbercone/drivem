import { notFound } from "next/navigation";
import { getWorkOrder } from "@/lib/queries";
import { getWorkshopConfig } from "@/lib/workshop-server";
import { PublicOrderTrackingView } from "@/components/PublicOrderTrackingView";
import { orderNumber } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const order = await getWorkOrder(id.trim());
  return {
    title: `Rastreio ${order ? orderNumber(order.id) : "da Ordem"} · Drivem`,
  };
}

export default async function PublicTrackingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: raw } = await params;
  if (!raw || !raw.trim()) notFound();

  const isNumeric = /^\d+$/.test(raw.trim());
  if (isNumeric && process.env.NODE_ENV === "production") {
    notFound();
  }

  const order = await getWorkOrder(raw.trim());
  if (!order) notFound();

  const workshop = await getWorkshopConfig(order.workshopId);

  return <PublicOrderTrackingView order={order} workshop={workshop} />;
}
