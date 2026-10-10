import Link from "next/link";
import { CheckCircle2, Download, MessageCircle, PiggyBank, Receipt, TrendingUp, UserCheck, Wallet } from "lucide-react";
import { getFinance } from "@/lib/queries";
import { PAYMENT_METHODS, PAYMENT_METHOD_LABEL } from "@/lib/domain";
import {
  dayDiff,
  firstName,
  fmtDate,
  fmtDateTime,
  money,
  orderNumber,
  pct,
  plural,
  whatsappUrl,
} from "@/lib/format";
import { RevenueChart } from "@/components/charts";
import { Card, EmptyState, OsBadge, PageHeader, Plate, Stat, cn } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Financeiro" };

export default async function FinancePage() {
  const f = await getFinance();
  const methodTotal = Object.values(f.methodTotals).reduce((s, v) => s + v, 0);
  const diff = f.receivedPrev > 0 ? ((f.received - f.receivedPrev) / f.receivedPrev) * 100 : null;

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="Financeiro"
        subtitle="Recebimentos, contas a receber e rentabilidade das ordens de serviço."
        actions={
          <a
            href="/api/financeiro/export"
            download
            className="btn btn-secondary inline-flex items-center gap-2"
            title="Exportar dados financeiros para planilha Excel / CSV"
          >
            <Download className="size-4 text-emerald-600" />
            <span>Exportar CSV</span>
          </a>
        }
      />

      <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat
          label="Recebido no mês"
          value={money(f.received)}
          tone="emerald"
          icon={<Receipt className="size-4" />}
          hint={
            <>
              Mês anterior: <b className="text-ink">{money(f.receivedPrev)}</b>
              {diff !== null && <span className="ml-1">({diff >= 0 ? "+" : "−"}{pct(Math.abs(diff))} no mês fechado)</span>}
            </>
          }
        />
        <Stat
          label="A receber"
          value={money(f.receivable)}
          tone="rose"
          icon={<Wallet className="size-4" />}
          hint={`${money(f.receivableDelivered)} em veículos já entregues`}
        />
        <Stat
          label="Ticket médio do mês"
          value={money(f.avgTicket)}
          tone="sky"
          icon={<TrendingUp className="size-4" />}
          hint={`${f.deliveredCount} ${plural(f.deliveredCount, "OS entregue", "OS entregues")} no mês`}
        />
        <Stat
          label="Margem estimada do mês"
          value={money(f.margin)}
          tone="violet"
          icon={<PiggyBank className="size-4" />}
          hint={`${pct(f.marginPct, 1)} sobre o faturamento das OS entregues`}
        />
      </div>

      <div className="mb-5 grid gap-5 xl:grid-cols-3">
        <Card className="xl:col-span-2" title="Recebimentos por mês" description="Últimos 6 meses">
          <RevenueChart buckets={f.buckets} />
        </Card>

        <Card title="Formas de pagamento" description="Mês atual">
          {methodTotal === 0 ? (
            <p className="text-sm text-muted">Nenhum recebimento neste mês ainda.</p>
          ) : (
            <ul className="space-y-4">
              {PAYMENT_METHODS.filter((m) => f.methodTotals[m]).sort((a, b) => f.methodTotals[b] - f.methodTotals[a]).map((m) => {
                const v = f.methodTotals[m];
                const p = (v / methodTotal) * 100;
                return (
                  <li key={m}>
                    <div className="mb-1.5 flex items-baseline justify-between text-sm">
                      <span className="font-medium">{PAYMENT_METHOD_LABEL[m]}</span>
                      <span className="tabular-nums">
                        {money(v)} <span className="text-xs text-muted">· {pct(p)}</span>
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-stone-100">
                      <div className="h-full rounded-full bg-brand-500" style={{ width: `${p}%` }} />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>

      <Card
        className="mb-5 overflow-hidden"
        title="Contas a receber"
        description={`${f.receivables.length} ${plural(f.receivables.length, "ordem de serviço", "ordens de serviço")} com saldo em aberto`}
        bodyClassName="p-0"
      >
        {f.receivables.length === 0 ? (
          <EmptyState icon={<CheckCircle2 className="size-6" />} title="Nenhuma pendência financeira" description="Todas as ordens de serviço estão quitadas." />
        ) : (
          <div className="overflow-x-auto">
            <table className="tbl">
              <thead>
                <tr>
                  <th>OS</th>
                  <th>Cliente</th>
                  <th>Veículo</th>
                  <th>Status</th>
                  <th className="text-right">Total</th>
                  <th className="text-right">Recebido</th>
                  <th className="text-right">Saldo</th>
                  <th className="w-40" />
                </tr>
              </thead>
              <tbody>
                {f.receivables.map((r) => {
                  const overdue = r.status === "entregue" && r.deliveredAt && dayDiff(r.deliveredAt) < 0;
                  const msg = `Olá, ${firstName(r.customerName)}! Aqui é da Mecora. Identificamos um saldo de ${money(r.balance)} referente à ${orderNumber(r.id)} do seu ${r.vehicle} (${r.plate}). Podemos enviar a chave Pix para pagamento?`;
                  return (
                    <tr key={r.id} className="row-hover">
                      <td>
                        <Link href={`/ordens/${r.id}`} className="font-semibold hover:text-brand-600">
                          {orderNumber(r.id)}
                        </Link>
                        {r.deliveredAt && <p className="text-xs text-muted">Entregue {fmtDate(r.deliveredAt)}</p>}
                      </td>
                      <td>{r.customerName}</td>
                      <td>
                        <Plate plate={r.plate} size="sm" />
                      </td>
                      <td>
                        <OsBadge status={r.status} />
                      </td>
                      <td className="text-right tabular-nums">{money(r.total)}</td>
                      <td className="text-right tabular-nums text-muted">{money(r.paid)}</td>
                      <td className={cn("text-right font-semibold tabular-nums", overdue ? "text-rose-600" : "text-ink")}>
                        {money(r.balance)}
                      </td>
                      <td>
                        <div className="flex justify-end gap-1.5">
                          {r.customerPhone && (
                            <a href={whatsappUrl(r.customerPhone, msg)} target="_blank" rel="noreferrer" className="btn btn-secondary btn-sm" title="Cobrar pelo WhatsApp">
                              <MessageCircle className="size-3.5 text-emerald-600" />
                              Cobrar
                            </a>
                          )}
                          <Link href={`/ordens/${r.id}`} className="btn btn-primary btn-sm">
                            Receber
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card title="Produtividade e comissões dos mecânicos" description="Calculado sobre o faturamento de OS entregues no mês atual" bodyClassName="p-0" className="mb-5 overflow-hidden">
        {f.commissions.length === 0 ? (
          <EmptyState title="Nenhum mecânico ativo cadastrado" />
        ) : (
          <div className="overflow-x-auto">
            <table className="tbl">
              <thead>
                <tr>
                  <th>Mecânico</th>
                  <th>Especialidade</th>
                  <th className="text-center">Taxa de comissão</th>
                  <th className="text-center">OS entregues</th>
                  <th className="text-right">Volume produzido</th>
                  <th className="text-right">Comissão a pagar</th>
                </tr>
              </thead>
              <tbody>
                {f.commissions.map((m) => (
                  <tr key={m.id} className="row-hover">
                    <td className="font-semibold text-ink flex items-center gap-2">
                      <UserCheck className="size-4 text-brand-600" />
                      {m.name}
                    </td>
                    <td className="text-muted">{m.specialty || "Geral"}</td>
                    <td className="text-center font-medium">{m.rate}%</td>
                    <td className="text-center tabular-nums">{m.orderCount}</td>
                    <td className="text-right tabular-nums text-muted">{money(m.volume)}</td>
                    <td className="text-right font-bold tabular-nums text-emerald-700">{money(m.commission)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card title="Últimos recebimentos" bodyClassName="p-0" className="overflow-hidden">
        {f.recent.length === 0 ? (
          <EmptyState title="Nenhum recebimento registrado" />
        ) : (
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
                </tr>
              </thead>
              <tbody>
                {f.recent.map((p) => (
                  <tr key={p.id} className="row-hover">
                    <td className="whitespace-nowrap text-muted">{fmtDateTime(p.paidAt)}</td>
                    <td>
                      <Link href={`/ordens/${p.workOrderId}`} className="font-semibold hover:text-brand-600">
                        {orderNumber(p.workOrderId)}
                      </Link>
                    </td>
                    <td>{p.customerName}</td>
                    <td>
                      <Plate plate={p.plate} size="sm" />
                    </td>
                    <td>{PAYMENT_METHOD_LABEL[p.method]}</td>
                    <td className="text-right font-semibold tabular-nums text-emerald-700">+ {money(p.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
