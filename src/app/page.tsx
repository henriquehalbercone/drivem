import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  FileText,
  HeartHandshake,
  Package,
  Percent,
  Receipt,
  Smile,
  TrendingDown,
  TrendingUp,
  Wallet,
  Wrench,
} from "lucide-react";
import { getDashboard } from "@/lib/queries";
import {
  OS_STATUS_META,
  TONE_DOT,
  type OsStatus,
} from "@/lib/domain";
import {
  dayDiff,
  fmtDateShort,
  firstName,
  money,
  moneyCompact,
  orderNumber,
  pct,
  plural,
  relativeDay,
  quoteNumber,
} from "@/lib/format";
import { Avatar, Card, EmptyState, OsBadge, PageHeader, Plate, Stat, cn } from "@/components/ui";
import { RevenueChart, SegmentBar } from "@/components/charts";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const d = await getDashboard();

  const inService = d.active.filter((o) => o.status !== "pronto").length;
  const delta = d.revenue.delta;

  const attention: {
    key: string;
    tone: "rose" | "amber" | "sky" | "emerald";
    icon: React.ReactNode;
    title: string;
    detail: string;
    href: string;
  }[] = [];

  if (d.lateOrders.length)
    attention.push({
      key: "late",
      tone: "rose",
      icon: <AlertTriangle className="size-4" />,
      title: `${d.lateOrders.length} ${plural(d.lateOrders.length, "OS atrasada", "OS atrasadas")}`,
      detail: d.lateOrders
        .slice(0, 2)
        .map((o) => `${orderNumber(o.id)} · ${o.plate}`)
        .join(", "),
      href: "/ordens",
    });
  if (d.ready.count)
    attention.push({
      key: "ready",
      tone: "emerald",
      icon: <CheckCircle2 className="size-4" />,
      title: `${d.ready.count} ${plural(d.ready.count, "veículo pronto", "veículos prontos")} p/ retirada`,
      detail: "Avise o cliente e registre o pagamento na entrega.",
      href: "/ordens",
    });
  if (d.quotes.approved.count)
    attention.push({
      key: "approved",
      tone: "sky",
      icon: <ClipboardCheck className="size-4" />,
      title: `${d.quotes.approved.count} ${plural(d.quotes.approved.count, "orçamento aprovado", "orçamentos aprovados")}`,
      detail: `${money(d.quotes.approved.value)} aguardando abertura de OS.`,
      href: "/orcamentos?status=aprovado",
    });
  if (d.quotes.expiring.length)
    attention.push({
      key: "expiring",
      tone: "amber",
      icon: <CalendarClock className="size-4" />,
      title: `${d.quotes.expiring.length} ${plural(d.quotes.expiring.length, "orçamento vence", "orçamentos vencem")} em até 24h`,
      detail: "Faça um contato rápido para fechar o serviço.",
      href: "/orcamentos?status=enviado",
    });
  if (d.quotes.expired.length)
    attention.push({
      key: "expired",
      tone: "amber",
      icon: <FileText className="size-4" />,
      title: `${d.quotes.expired.length} ${plural(d.quotes.expired.length, "orçamento expirado", "orçamentos expirados")}`,
      detail: "Renove a proposta ou registre a recusa.",
      href: "/orcamentos?status=expirado",
    });
  if (d.followups.overdue)
    attention.push({
      key: "followups",
      tone: "amber",
      icon: <HeartHandshake className="size-4" />,
      title: `${d.followups.overdue} ${plural(d.followups.overdue, "contato de pós-atendimento atrasado", "contatos de pós-atendimento atrasados")}`,
      detail: "Clientes aguardando pesquisa ou checagem de garantia.",
      href: "/pos-atendimento",
    });
  if (d.lowStock.length)
    attention.push({
      key: "stock",
      tone: "rose",
      icon: <Package className="size-4" />,
      title: `${d.lowStock.length} ${plural(d.lowStock.length, "peça com estoque baixo", "peças com estoque baixo")}`,
      detail: d.lowStock
        .slice(0, 2)
        .map((s) => s.name)
        .join(", "),
      href: "/estoque?filtro=baixo",
    });

  const toneBox = {
    rose: "bg-rose-50 text-rose-600 ring-rose-200",
    amber: "bg-amber-50 text-amber-700 ring-amber-200",
    sky: "bg-sky-50 text-sky-700 ring-sky-200",
    emerald: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  } as const;

  const journey = [
    {
      step: 1,
      label: "Orçamentos em aberto",
      value: d.quotes.open.count,
      sub: money(d.quotes.open.value),
      href: "/orcamentos?status=enviado",
      icon: <FileText className="size-4" />,
    },
    {
      step: 2,
      label: "Aprovados p/ virar OS",
      value: d.quotes.approved.count,
      sub: money(d.quotes.approved.value),
      href: "/orcamentos?status=aprovado",
      icon: <ClipboardCheck className="size-4" />,
    },
    {
      step: 3,
      label: "Veículos em serviço",
      value: inService,
      sub: d.lateOrders.length ? `${d.lateOrders.length} atrasada(s)` : "Tudo no prazo",
      href: "/ordens",
      icon: <Wrench className="size-4" />,
    },
    {
      step: 4,
      label: "Prontos / a receber",
      value: d.ready.count,
      sub: `${moneyCompact(d.receivable)} a receber`,
      href: "/financeiro",
      icon: <Wallet className="size-4" />,
    },
    {
      step: 5,
      label: "Pós-atendimento hoje",
      value: d.followups.due,
      sub: `${d.followups.pending} agendados no total`,
      href: "/pos-atendimento",
      icon: <HeartHandshake className="size-4" />,
    },
  ];

  const statusSegments = (Object.keys(OS_STATUS_META) as OsStatus[])
    .filter((s) => s !== "entregue" && s !== "cancelada")
    .map((s) => ({
      label: OS_STATUS_META[s].label,
      value: d.byStatus[s] ?? 0,
      color: TONE_DOT[OS_STATUS_META[s].tone],
      status: s,
    }));

  const maxLoad = Math.max(...d.mechanics.map((m) => m.count), 4);

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="Visão geral"
        subtitle="Acompanhe a jornada de cada cliente: do orçamento ao pós-atendimento."
        actions={
          <>
            <Link href="/orcamentos/novo" className="btn btn-secondary lg:hidden">
              Novo orçamento
            </Link>
            <Link href="/ordens/nova" className="btn btn-primary lg:hidden">
              Nova OS
            </Link>
          </>
        }
      />

      {/* Jornada do cliente */}
      <section className="card mb-5 overflow-hidden">
        <div className="grid divide-y divide-line sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-5 lg:divide-x">
          {journey.map((j, i) => (
            <Link
              key={j.step}
              href={j.href}
              className="group relative flex flex-col gap-3 p-5 transition-colors hover:bg-stone-50/80"
            >
              <div className="flex items-center gap-2">
                <span className="grid size-6 place-items-center rounded-full bg-graphite-900 text-[11px] font-semibold text-white">
                  {j.step}
                </span>
                <span className="text-[13px] font-medium text-muted">{j.label}</span>
              </div>
              <div className="flex items-end justify-between">
                <span className="text-3xl font-semibold leading-none tracking-tight tabular-nums">{j.value}</span>
                <span className="text-stone-300 transition-colors group-hover:text-brand-500">{j.icon}</span>
              </div>
              <p className="text-xs text-muted">{j.sub}</p>
              {i < journey.length - 1 && (
                <ChevronRight className="absolute -right-2.5 top-1/2 z-10 hidden size-5 -translate-y-1/2 rounded-full border border-line bg-white p-0.5 text-stone-400 lg:block" />
              )}
            </Link>
          ))}
        </div>
      </section>

      {/* KPIs */}
      <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat
          label="Faturamento do mês"
          value={money(d.revenue.current)}
          tone="emerald"
          icon={<Receipt className="size-4" />}
          href="/financeiro"
          hint={
            delta === null ? (
              <>
                Mês anterior:{" "}
                <b className="text-ink">{money(d.revenue.buckets[d.revenue.buckets.length - 2].total)}</b>
              </>
            ) : (
              <span className="flex items-center gap-1.5">
                <span
                  className={cn(
                    "inline-flex items-center gap-1 font-semibold",
                    delta >= 0 ? "text-emerald-600" : "text-rose-600",
                  )}
                >
                  {delta >= 0 ? <TrendingUp className="size-3.5" /> : <TrendingDown className="size-3.5" />}
                  {pct(Math.abs(delta))}
                </span>
                vs. mesmo período do mês anterior
              </span>
            )
          }
        />
        <Stat
          label="Ticket médio (30 dias)"
          value={money(d.avgTicket)}
          tone="sky"
          icon={<Wallet className="size-4" />}
          hint={`${d.deliveredCount} ${plural(d.deliveredCount, "OS entregue", "OS entregues")} no período`}
        />
        <Stat
          label="Conversão de orçamentos"
          value={d.quotes.conversion === null ? "—" : pct(d.quotes.conversion)}
          tone="violet"
          icon={<Percent className="size-4" />}
          href="/orcamentos"
          hint={`${d.quotes.sent30} ${plural(d.quotes.sent30, "orçamento decidido", "orçamentos decididos")} em 30 dias`}
        />
        <Stat
          label="Satisfação (NPS)"
          value={d.nps.nps === null ? "—" : d.nps.nps}
          tone="amber"
          icon={<Smile className="size-4" />}
          href="/pos-atendimento"
          hint={
            d.nps.avg === null
              ? "Nenhuma pesquisa respondida"
              : `Nota média ${d.nps.avg.toFixed(1).replace(".", ",")} · ${d.nps.total} respostas`
          }
        />
      </div>

      <div className="mb-5 grid gap-5 xl:grid-cols-3">
        <Card
          className="xl:col-span-2"
          title="Faturamento mensal"
          description="Valores recebidos nos últimos 6 meses"
          action={<span className="text-sm font-semibold tabular-nums">{money(d.revenue.current)}</span>}
        >
          <RevenueChart buckets={d.revenue.buckets} />
        </Card>

        <Card title="Atenção necessária" description="O que precisa de uma ação hoje" bodyClassName="p-2">
          {attention.length === 0 ? (
            <EmptyState
              icon={<CheckCircle2 className="size-6" />}
              title="Tudo em dia"
              description="Nenhuma pendência crítica no momento."
            />
          ) : (
            <ul className="max-h-[22rem] divide-y divide-line/70 overflow-y-auto">
              {attention.map((a) => (
                <li key={a.key}>
                  <Link href={a.href} className="group flex items-start gap-3 rounded-xl px-3 py-3 transition-colors hover:bg-stone-50">
                    <span className={cn("mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg ring-1 ring-inset", toneBox[a.tone])}>
                      {a.icon}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium text-ink">{a.title}</span>
                      <span className="block truncate text-xs text-muted">{a.detail}</span>
                    </span>
                    <ArrowRight className="mt-1.5 size-4 shrink-0 text-stone-300 transition-all group-hover:translate-x-0.5 group-hover:text-brand-500" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <div className="space-y-5">
        <Card
          title="Pátio da oficina"
          description={`${d.active.length} ${plural(d.active.length, "ordem de serviço ativa", "ordens de serviço ativas")}`}
          action={
            <Link href="/ordens" className="btn btn-secondary btn-sm">
              Ver quadro
              <ArrowRight className="size-3.5" />
            </Link>
          }
          bodyClassName="p-0"
        >
          <div className="border-b border-line px-5 py-4">
            <SegmentBar segments={statusSegments} />
            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5">
              {statusSegments.map((s) => (
                <span key={s.status} className="flex items-center gap-1.5 text-xs text-muted">
                  <span className={cn("size-2 rounded-full", s.color)} />
                  {OS_STATUS_META[s.status].short}
                  <b className="font-semibold text-ink tabular-nums">{s.value}</b>
                </span>
              ))}
            </div>
          </div>
          {d.active.length === 0 ? (
            <EmptyState icon={<Wrench className="size-6" />} title="Nenhum veículo no pátio" description="Abra uma nova OS ou converta um orçamento aprovado." />
          ) : (
            <div className="overflow-x-auto">
              <table className="tbl">
                <thead>
                  <tr>
                    <th>OS</th>
                    <th>Veículo</th>
                    <th>Cliente</th>
                    <th>Status</th>
                    <th>Previsão</th>
                    <th className="text-right">Valor</th>
                  </tr>
                </thead>
                <tbody>
                  {d.active.slice(0, 8).map((o) => {
                    const late = o.status !== "pronto" && o.promisedAt && dayDiff(o.promisedAt) < 0;
                    return (
                      <tr key={o.id} className="row-hover">
                        <td className="whitespace-nowrap">
                          <Link href={`/ordens/${o.id}`} className="font-semibold text-ink hover:text-brand-600">
                            {orderNumber(o.id)}
                          </Link>
                        </td>
                        <td>
                          <div className="flex items-center gap-3">
                            <Plate plate={o.plate} size="sm" />
                            <span className="hidden text-muted md:inline">{o.vehicle}</span>
                          </div>
                        </td>
                        <td className="max-w-[10rem] truncate">{o.customerName}</td>
                        <td>
                          <OsBadge status={o.status} />
                        </td>
                        <td className={cn("whitespace-nowrap", late && "font-medium text-rose-600")}>
                          {o.promisedAt ? (
                            <>
                              {fmtDateShort(o.promisedAt)}
                              <span className="ml-1 text-xs opacity-70">({relativeDay(o.promisedAt)})</span>
                            </>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td className="text-right font-medium tabular-nums">{money(o.total)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <div className="grid gap-5 lg:grid-cols-2">
          <Card title="Carga da equipe" description="Veículos ativos por mecânico">
            <ul className="space-y-4">
              {d.mechanics.map((m) => (
                <li key={m.id} className="flex items-center gap-3">
                  <Avatar name={m.name} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="truncate text-sm font-medium">{m.name}</span>
                      <span className="text-xs font-semibold tabular-nums">{m.count}</span>
                    </div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-stone-100">
                      <div
                        className={cn("h-full rounded-full", m.count >= 4 ? "bg-rose-500" : m.count >= 3 ? "bg-amber-500" : "bg-brand-500")}
                        style={{ width: `${(m.count / maxLoad) * 100}%` }}
                      />
                    </div>
                    <p className="mt-1 truncate text-[11px] text-muted">{m.specialty}</p>
                  </div>
                </li>
              ))}
            </ul>
          </Card>

          <Card
            title="Últimas avaliações"
            action={
              <Link href="/pos-atendimento" className="text-xs font-medium text-brand-600 hover:underline">
                Ver todas
              </Link>
            }
          >
            {d.recentReviews.length === 0 ? (
              <p className="text-sm text-muted">Ainda não há avaliações.</p>
            ) : (
              <ul className="space-y-4">
                {d.recentReviews.map((r) => (
                  <li key={r.id} className="flex gap-3">
                    <span
                      className={cn(
                        "grid size-9 shrink-0 place-items-center rounded-lg text-sm font-bold tabular-nums ring-1 ring-inset",
                        (r.rating ?? 0) >= 9
                          ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                          : (r.rating ?? 0) >= 7
                            ? "bg-amber-50 text-amber-700 ring-amber-200"
                            : "bg-rose-50 text-rose-700 ring-rose-200",
                      )}
                    >
                      {r.rating}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">
                        {firstName(r.customerName)} <span className="font-normal text-muted">· {r.vehicle}</span>
                      </p>
                      <p className="line-clamp-2 text-xs text-muted">{r.feedback || "Sem comentário."}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>

      {d.quotes.expired.length > 0 && (
        <p className="mt-6 text-center text-xs text-muted">
          Dica: orçamentos expirados como {quoteNumber(d.quotes.expired[0].id)} podem ser reenviados com nova validade.
        </p>
      )}
    </div>
  );
}
