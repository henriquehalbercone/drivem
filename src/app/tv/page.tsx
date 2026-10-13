import { listWorkOrders } from "@/lib/queries";
import { getWorkshopConfig } from "@/lib/workshop-server";
import { TvBoard, type TvOrder } from "@/components/TvBoard";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Modo TV · Painel de Pátio ao Vivo · Drivem",
};

export default async function TvPage() {
  const [orders, workshop] = await Promise.all([
    listWorkOrders({ limit: 100 }),
    getWorkshopConfig(),
  ]);

  const tvOrders: TvOrder[] = orders.map((o: any) => ({
    id: o.id,
    status: o.status,
    plate: o.plate,
    vehicle: o.vehicle,
    customerName: o.customerName,
    complaint: o.complaint,
    mechanicName: o.mechanicName,
    promisedAt: o.promisedAt,
    openedAt: o.openedAt,
    total: o.total,
    balance: o.balance,
  }));

  return <TvBoard orders={tvOrders} workshopName={workshop.name} />;
}
