import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { listWorkOrders } from "@/lib/queries";
import { fmtDate, orderNumber } from "@/lib/format";

export const dynamic = "force-dynamic";

function escapeCsv(val: string | null | undefined): string {
  if (!val) return '""';
  let s = String(val).replace(/"/g, '""');
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s}"`;
}

export async function GET() {
  await requireAuth();
  const orders = await listWorkOrders({ limit: 1000 });

  const headers = [
    "Número OS",
    "Data Abertura",
    "Data Entrega",
    "Status",
    "Cliente",
    "Veículo",
    "Placa",
    "Mecânico",
    "Subtotal (R$)",
    "Desconto (R$)",
    "Total (R$)",
    "Pago (R$)",
    "Saldo a Receber (R$)",
  ];

  const rows = orders.map((o) => {
    return [
      orderNumber(o.id),
      o.openedAt ? fmtDate(o.openedAt) : "",
      o.deliveredAt ? fmtDate(o.deliveredAt) : "",
      o.status,
      escapeCsv(o.customerName),
      escapeCsv(o.vehicle),
      o.plate,
      escapeCsv(o.mechanicName),
      ((o.subtotal || 0) / 100).toFixed(2).replace(".", ","),
      ((o.discount || 0) / 100).toFixed(2).replace(".", ","),
      ((o.total || 0) / 100).toFixed(2).replace(".", ","),
      ((o.paid || 0) / 100).toFixed(2).replace(".", ","),
      ((o.balance || 0) / 100).toFixed(2).replace(".", ","),
    ].join(";");
  });

  const csv = "\uFEFF" + [headers.join(";"), ...rows].join("\r\n");
  const dateStr = new Date().toISOString().split("T")[0];

  return new Response(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="drivem-relatorio-financeiro-${dateStr}.csv"`,
    },
  });
}
