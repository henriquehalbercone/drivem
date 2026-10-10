import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  Calendar as CalendarIcon,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileText,
  HeartHandshake,
  MessageCircle,
  Package,
  Plus,
  Receipt,
  Smile,
  Sparkles,
  TrendingUp,
  UserCheck,
  Wallet,
  Wrench,
} from "lucide-react";
import { getDashboard } from "@/lib/queries";
import { OS_STATUS_META, TONE_DOT, type OsStatus } from "@/lib/domain";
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
  whatsappUrl,
} from "@/lib/format";
import { Avatar, Card, EmptyState, OsBadge, Plate, cn } from "@/components/ui";
import { RevenueChart, SegmentBar } from "@/components/charts";
import { getSession } from "@/lib/auth";
import { LandingPage } from "@/components/landing/LandingPage";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const session = await getSession();
  if (!session) {
    return <LandingPage />;
  }

  const d = await getDashboard();

  const inService = d.active.filter((o) => o.status !== "pronto").length;
  const delta = d.revenue.delta;

  // Dias da semana para o mini-calendário do Bento Grid
  const currentDate = new Date();
  const currentDay = currentDate.getDate();
  const currentMonth = currentDate.getMonth();
  const currentYear = currentDate.getFullYear();
  const currentMonthName = currentDate.toLocaleString("pt-BR", { month: "long" });
  const titleMonth = currentMonthName.charAt(0).toUpperCase() + currentMonthName.slice(1) + `, ${currentYear}`;
  const daysInCurrentMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const firstDayOfWeek = new Date(currentYear, currentMonth, 1).getDay();

  return (
    <div className="space-y-5 sm:space-y-6 animate-fade-up">
      {/* LINHA SUPERIOR: Cards de Resumo Rápido ("New Courses" no modelo Eduplex) + Card "Go Premium / Oficina Pro" */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
        {/* Card 1: Orçamentos em Aberto */}
        <Link
          href="/orcamentos"
          className="card p-5 hover:border-line-strong hover:shadow-md transition-all flex flex-col justify-between group"
        >
          <div className="flex items-start gap-3.5">
            <div className="grid size-11 place-items-center rounded-2xl bg-amber-50 text-amber-700 ring-1 ring-amber-200">
              <FileText className="size-5.5" />
            </div>
            <div>
              <p className="text-sm font-bold text-ink group-hover:text-amber-800 transition-colors">
                Orçamentos Abertos
              </p>
              <p className="text-xs text-muted font-medium">
                {d.quotes.open.count} aguardando resposta
              </p>
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-line/60 flex items-center justify-between text-xs">
            <span className="font-semibold text-muted">Volume:</span>
            <span className="font-bold text-ink tabular-nums">{money(d.quotes.open.value)}</span>
          </div>
        </Link>

        {/* Card 2: Veículos em Manutenção */}
        <Link
          href="/ordens"
          className="card p-5 hover:border-line-strong hover:shadow-md transition-all flex flex-col justify-between group"
        >
          <div className="flex items-start gap-3.5">
            <div className="grid size-11 place-items-center rounded-2xl bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200">
              <Wrench className="size-5.5" />
            </div>
            <div>
              <p className="text-sm font-bold text-ink group-hover:text-indigo-800 transition-colors">
                Veículos no Box
              </p>
              <p className="text-xs text-muted font-medium">
                {inService} em diagnóstico/execução
              </p>
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-line/60 flex items-center justify-between text-xs">
            <span className="font-semibold text-muted">Atrasadas:</span>
            <span className={cn("font-bold tabular-nums", d.lateOrders.length ? "text-rose-600" : "text-emerald-700")}>
              {d.lateOrders.length ? `${d.lateOrders.length} OS no alerta` : "Zero atrasos"}
            </span>
          </div>
        </Link>

        {/* Card 3: Prontos para Retirada */}
        <Link
          href="/ordens?status=pronto"
          className="card p-5 hover:border-line-strong hover:shadow-md transition-all flex flex-col justify-between group"
        >
          <div className="flex items-start gap-3.5">
            <div className="grid size-11 place-items-center rounded-2xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200">
              <CheckCircle2 className="size-5.5" />
            </div>
            <div>
              <p className="text-sm font-bold text-ink group-hover:text-emerald-800 transition-colors">
                Prontos p/ Retirada
              </p>
              <p className="text-xs text-muted font-medium">
                {d.ready.count} {plural(d.ready.count, "veículo", "veículos")} finalizados
              </p>
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-line/60 flex items-center justify-between text-xs">
            <span className="font-semibold text-muted">A receber:</span>
            <span className="font-bold text-emerald-800 tabular-nums">{moneyCompact(d.receivable)}</span>
          </div>
        </Link>

        {/* Card 4 Destaque Dark: Estilo "Go Premium / Mecora Pro" */}
        <div className="relative overflow-hidden rounded-3xl bg-[#14151b] p-5 text-white shadow-lg border border-white/5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="size-2 rounded-full bg-[#cbf348] animate-pulse" />
              <span className="text-[11px] font-bold uppercase tracking-wider text-stone-300">
                Oficina Pro
              </span>
            </div>
            <Sparkles className="size-4 text-[#cbf348]" />
          </div>

          <div className="my-3">
            <p className="text-lg font-extrabold tracking-tight text-white leading-tight">
              Metas do Mês
            </p>
            <p className="text-xs text-stone-400 mt-1">
              Faturamento atingiu {moneyCompact(d.revenue.current)}
            </p>
          </div>

          <Link
            href="/financeiro"
            className="btn btn-primary !py-2 text-xs font-bold w-full !rounded-xl justify-between"
          >
            <span>Ver Métricas & DRE</span>
            <ArrowRight className="size-3.5" />
          </Link>
        </div>
      </div>

      {/* 3. GRID PRINCIPAL BENTO: Gráfico de Atividade + Agenda do Dia + Calendário & Tarefas */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* BLOCO DA ESQUERDA (8 colunas no desktop) */}
        <div className="lg:col-span-8 space-y-5">
          {/* Gráfico de Faturamento / Horas de Produção (Hours Activity) */}
          <Card
            title="Produção & Faturamento"
            description="Histórico comparativo dos últimos 6 meses"
            action={
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full ring-1 ring-emerald-200">
                <TrendingUp className="size-3.5" />
                {delta !== null ? `${delta >= 0 ? "+" : "−"}${pct(Math.abs(delta))} vs anterior` : "Mês atual"}
              </div>
            }
          >
            <RevenueChart buckets={d.revenue.buckets} />
          </Card>

          {/* Lista de Ordens de Serviço Ativas no Pátio ("Courses You're Taking" no modelo) */}
          <Card
            title="Ordens em Andamento no Box"
            description={`${d.active.length} ordens ativas no momento`}
            action={
              <Link href="/ordens" className="text-xs font-bold text-ink hover:text-stone-600 flex items-center gap-1">
                Ver todas <ArrowUpRight className="size-3.5" />
              </Link>
            }
            bodyClassName="p-0"
          >
            {d.active.length === 0 ? (
              <EmptyState title="Nenhum veículo no pátio" description="Abra uma nova OS para iniciar o fluxo." />
            ) : (
              <div className="divide-y divide-line/70">
                {d.active.slice(0, 4).map((o) => {
                  const late = o.status !== "pronto" && !!o.promisedAt && dayDiff(o.promisedAt) < 0;
                  return (
                    <div key={o.id} className="p-3.5 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 hover:bg-stone-50/60 transition-colors">
                      <div className="flex items-center gap-3 min-w-0">
                        {/* Ícone estilizado com caixinha colorida */}
                        <div className="grid size-10 sm:size-12 shrink-0 place-items-center rounded-2xl bg-stone-100 text-stone-700 font-mono font-bold text-xs ring-1 ring-black/5">
                          {orderNumber(o.id).replace("#", "")}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <Plate plate={o.plate} size="sm" />
                            <p className="font-bold text-sm text-ink truncate">{o.vehicle}</p>
                          </div>
                          <p className="text-xs text-muted truncate mt-0.5">
                            Cliente: <span className="text-ink font-medium">{o.customerName}</span> · Mecânico: {o.mechanicName || "A definir"}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-3 sm:gap-6 pt-2 sm:pt-0 border-t border-line/40 sm:border-none">
                        <div className="text-left sm:text-right">
                          <p className="text-[11px] sm:text-xs font-semibold text-muted">Previsão</p>
                          <p className={cn("text-xs font-bold", late ? "text-rose-600" : "text-ink")}>
                            {o.promisedAt ? fmtDateShort(o.promisedAt) : "Sem data"}
                          </p>
                        </div>

                        <div className="text-left sm:text-right min-w-16">
                          <p className="text-[11px] sm:text-xs font-semibold text-muted">Total</p>
                          <p className="text-sm font-extrabold text-ink tabular-nums">{money(o.total)}</p>
                        </div>

                        <OsBadge status={o.status} />

                        <Link
                          href={`/ordens/${o.id}`}
                          className="grid size-8 place-items-center rounded-xl bg-stone-100 hover:bg-[#cbf348] hover:text-[#14151b] transition-all text-stone-600 shrink-0"
                        >
                          <ChevronRight className="size-4" />
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </div>

        {/* BLOCO DA DIREITA (4 colunas no desktop) */}
        <div className="lg:col-span-4 space-y-5">
          {/* Mini Calendário idêntico ao modelo Eduplex */}
          <Card className="p-5">
            <div className="flex items-center justify-between pb-3 border-b border-line/70">
              <span className="text-sm font-bold text-ink">{titleMonth}</span>
              <div className="flex items-center gap-1 text-stone-400">
                <button type="button" className="p-1 hover:text-ink rounded-lg"><ChevronLeft className="size-4" /></button>
                <button type="button" className="p-1 hover:text-ink rounded-lg"><ChevronRight className="size-4" /></button>
              </div>
            </div>

            {/* Grid dos dias */}
            <div className="mt-3 grid grid-cols-7 gap-1 text-center text-xs">
              {["D", "S", "T", "Q", "Q", "S", "S"].map((d, i) => (
                <span key={i} className="text-[11px] font-bold text-muted py-1">{d}</span>
              ))}
              {Array.from({ length: firstDayOfWeek }).map((_, idx) => (
                <span key={`empty-${idx}`} className="size-8 mx-auto" />
              ))}
              {Array.from({ length: daysInCurrentMonth }).map((_, idx) => {
                const dayNum = idx + 1;
                const isToday = dayNum === currentDay;
                return (
                  <span
                    key={dayNum}
                    className={cn(
                      "grid size-8 place-items-center rounded-xl font-semibold transition-colors mx-auto text-xs",
                      isToday
                        ? "bg-[#cbf348] text-[#14151b] font-extrabold shadow-sm ring-2 ring-[#cbf348]/40"
                        : "text-ink-muted hover:bg-stone-100",
                    )}
                  >
                    {dayNum}
                  </span>
                );
              })}
            </div>
          </Card>

          {/* Agenda / Compromissos de Pós-Atendimento e Revisão ("Assignments" no modelo) */}
          <Card
            title="Lembretes & Revisões"
            description="Contatos prioritários para hoje"
            action={
              <Link href="/pos-atendimento" className="grid size-7 place-items-center rounded-full bg-[#cbf348] text-[#14151b] hover:scale-105 transition-transform">
                <Plus className="size-4 stroke-[3]" />
              </Link>
            }
          >
            {d.recentReviews.length === 0 && d.followups.due === 0 ? (
              <p className="text-xs text-muted">Nenhum lembrete pendente para hoje.</p>
            ) : (
              <ul className="space-y-3">
                {d.recentReviews.slice(0, 3).map((r) => (
                  <li key={r.id} className="p-3 rounded-2xl bg-stone-50 border border-line flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="grid size-8 place-items-center rounded-xl bg-amber-100 text-amber-800 font-bold text-xs">
                        {r.rating || 10}★
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-ink truncate">{r.customerName}</p>
                        <p className="text-[11px] text-muted truncate">{r.vehicle}</p>
                      </div>
                    </div>
                    <span className="text-[10.5px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                      Feito
                    </span>
                  </li>
                ))}

                <li className="p-3 rounded-2xl bg-stone-50 border border-line flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="grid size-8 place-items-center rounded-xl bg-[#cbf348]/40 text-[#14151b] font-bold text-xs">
                      OS
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-ink truncate">Troca de Óleo / Revisão</p>
                      <p className="text-[11px] text-muted truncate">{d.followups.pending} agendados</p>
                    </div>
                  </div>
                  <span className="text-[10.5px] font-bold px-2 py-0.5 rounded-full bg-[#cbf348] text-[#14151b]">
                    Ativo
                  </span>
                </li>
              </ul>
            )}
          </Card>

          {/* Equipe & Produtividade Rápida */}
          <Card title="Carga da Oficina" description="Distribuição de veículos por mecânico">
            <ul className="space-y-3.5">
              {d.mechanics.map((m) => (
                <li key={m.id} className="flex items-center gap-3">
                  <Avatar name={m.name} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-ink truncate">{m.name}</span>
                      <span className="font-extrabold text-ink tabular-nums">{m.count} OS</span>
                    </div>
                    <div className="mt-1.5 h-2 rounded-full bg-stone-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#14151b]"
                        style={{ width: `${Math.min(100, Math.max(10, (m.count / 4) * 100))}%` }}
                      />
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}
