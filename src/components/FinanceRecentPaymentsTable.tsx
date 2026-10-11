"use client";

import { useState } from "react";
import Link from "next/link";
import { MessageCircle, Receipt } from "lucide-react";
import type { PaymentMethod } from "@/lib/domain";
import { PAYMENT_METHOD_LABEL } from "@/lib/domain";
import { fmtDateTime, money, orderNumber, whatsappUrl } from "@/lib/format";
import { Plate } from "@/components/ui";
import { PaymentReceiptModal, type ReceiptOrderData, type ReceiptPaymentData } from "@/components/PaymentReceiptModal";
import type { WorkshopConfig } from "@/lib/workshop";

export interface FinanceRecentPaymentItem {
  id: number;
  amount: number;
  method: PaymentMethod;
  paidAt: Date;
  workOrderId: number;
  customerName: string;
  customerPhone?: string | null;
  customerDocument?: string | null;
  vehicleBrand?: string | null;
  vehicleModel?: string | null;
  plate: string;
  workOrderSubtotal?: number | null;
  workOrderDiscount?: number | null;
  workOrderPaid?: number | null;
}

interface FinanceRecentPaymentsTableProps {
  payments: FinanceRecentPaymentItem[];
  workshop: WorkshopConfig;
}

export function FinanceRecentPaymentsTable({
  payments,
  workshop,
}: FinanceRecentPaymentsTableProps) {
  const [selectedPayment, setSelectedPayment] = useState<ReceiptPaymentData | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<ReceiptOrderData | null>(null);

  function openReceipt(p: FinanceRecentPaymentItem) {
    const total = Math.max(0, (p.workOrderSubtotal || 0) - (p.workOrderDiscount || 0));
    const paid = p.workOrderPaid || p.amount;
    const balance = Math.max(0, total - paid);

    setSelectedPayment({
      id: p.id,
      amount: p.amount,
      method: p.method,
      paidAt: p.paidAt,
    });

    setSelectedOrder({
      id: p.workOrderId,
      total: total || p.amount,
      paid,
      balance,
      customer: {
        name: p.customerName,
        phone: p.customerPhone || undefined,
        document: p.customerDocument || undefined,
      },
      vehicle: {
        brand: p.vehicleBrand || "Veículo",
        model: p.vehicleModel || "",
        plate: p.plate,
      },
    });
  }

  return (
    <div className="overflow-x-auto">
      <table className="tbl">
        <thead>
          <tr>
            <th>Data</th>
            <th>OS</th>
            <th>Cliente</th>
            <th>Veículo</th>
            <th>Forma</th>
            <th className="text-right">Valor</th>
            <th className="text-right w-44">Comprovante</th>
          </tr>
        </thead>
        <tbody>
          {payments.map((p) => {
            const receiptCode = `REC-${String(p.id).padStart(5, "0")}`;
            const msg = `*🧾 COMPROVANTE DE PAGAMENTO — ${workshop.name.toUpperCase()}*\n\nOlá, *${p.customerName}*! Confirmamos o recebimento de *${money(p.amount)}* (${PAYMENT_METHOD_LABEL[p.method]}) referente à *${orderNumber(p.workOrderId)}* (${p.plate}).\n\nRecibo: ${receiptCode}\nData: ${fmtDateTime(p.paidAt)}\n\nAgradecemos a preferência!`;
            const waLink = p.customerPhone ? whatsappUrl(p.customerPhone, msg) : "";

            return (
              <tr key={p.id} className="row-hover">
                <td className="whitespace-nowrap text-muted text-xs">{fmtDateTime(p.paidAt)}</td>
                <td>
                  <Link href={`/ordens/${p.workOrderId}`} className="font-semibold text-brand-600 hover:text-brand-700">
                    {orderNumber(p.workOrderId)}
                  </Link>
                </td>
                <td className="font-medium text-stone-900">{p.customerName}</td>
                <td>
                  <Plate plate={p.plate} size="sm" />
                </td>
                <td>
                  <span className="inline-flex items-center rounded-md bg-stone-100 px-2 py-0.5 text-xs font-medium text-stone-700 ring-1 ring-inset ring-stone-200">
                    {PAYMENT_METHOD_LABEL[p.method]}
                  </span>
                </td>
                <td className="text-right font-bold tabular-nums text-emerald-700">
                  + {money(p.amount)}
                </td>
                <td className="text-right">
                  <div className="flex items-center justify-end gap-1.5 print:hidden">
                    <button
                      type="button"
                      onClick={() => openReceipt(p)}
                      className="btn btn-secondary btn-sm inline-flex items-center gap-1.5 text-xs font-semibold"
                      title="Emitir Recibo A4 ou Cupom Térmico 80mm"
                    >
                      <Receipt className="size-3.5 text-emerald-600" />
                      <span>Recibo</span>
                    </button>
                    {waLink && (
                      <a
                        href={waLink}
                        target="_blank"
                        rel="noreferrer"
                        className="btn btn-ghost btn-sm p-1.5 text-emerald-700 hover:bg-emerald-50"
                        title="Enviar recibo de quitação no WhatsApp"
                      >
                        <MessageCircle className="size-4" />
                      </a>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      {/* Modal de Recibo Integrado */}
      <PaymentReceiptModal
        open={!!selectedPayment}
        onClose={() => {
          setSelectedPayment(null);
          setSelectedOrder(null);
        }}
        payment={selectedPayment}
        order={selectedOrder}
        workshop={workshop}
      />
    </div>
  );
}
