import { notFound } from "next/navigation";
import { getWorkOrder } from "@/lib/queries";
import { getWorkshopConfig } from "@/lib/workshop-server";
import { PublicNpsRatingView } from "@/components/PublicNpsRatingView";
import { orderNumber } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const order = await getWorkOrder(id.trim());
  return {
    title: `Avaliação do Atendimento ${order ? orderNumber(order.id) : ""} · Drivem`,
  };
}

export default async function PublicNpsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: raw } = await params;
  if (!raw || !raw.trim()) notFound();

  const isNumeric = /^\d+$/.test(raw.trim());
  if (isNumeric && process.env.NODE_ENV === "production") {
    notFound();
  }

  const [order, workshop] = await Promise.all([
    getWorkOrder(raw.trim()),
    getWorkshopConfig(),
  ]);

  if (!order) notFound();

  return (
    <PublicNpsRatingView
      order={{
        id: order.id,
        publicToken: order.publicToken,
        customerName: order.customerName,
        brand: order.brand,
        model: order.model,
        plate: order.plate,
        workshopName: workshop.name,
      }}
      workshop={workshop}
    />
  );
}
