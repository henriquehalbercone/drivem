import Link from "next/link";
import { CalendarCheck, CheckCircle2, HeartHandshake, MessageCircle, Settings, ShieldCheck, Smile, Star } from "lucide-react";
import { getFollowups } from "@/lib/queries";
import { FOLLOWUP_META, ratingTone, type FollowupType } from "@/lib/domain";
import {
  firstName,
  fmtDate,
  orderNumber,
  plural,
  whatsappUrl,
} from "@/lib/format";
import { FollowupCard, type FollowupItem } from "@/components/FollowupCard";
import { Avatar, Badge, Card, EmptyState, PageHeader, Stat, cn } from "@/components/ui";

import { getWorkshopConfig } from "@/lib/workshop-server";

export const dynamic = "force-dynamic";
export const metadata = { title: "Pós-atendimento" };

function message(
  type: FollowupType,
  name: string,
  vehicle: string,
  workshopName: string,
  baseUrl: string,
  publicToken?: string | null,
) {
  const n = firstName(name);
  if (type === "satisfacao") {
    const link = publicToken
      ? `\n\nVocê também pode avaliar em 10 segundos pelo celular no link abaixo:\n${baseUrl}/avaliar/${publicToken}`
      : "";
    return `Olá, ${n}! Aqui é da ${workshopName} 🚗\nComo foi sua experiência com o serviço no seu ${vehicle}?\nDe 0 a 10, quanto você recomendaria nossa oficina a um amigo? Sua opinião nos ajuda a melhorar sempre.${link}`;
  }
  if (type === "retorno") {
    return `Olá, ${n}! Aqui é da ${workshopName}.\nPassando para saber se o seu ${vehicle} segue tudo bem após o serviço!\nNotou algum barulho ou comportamento diferente?\nLembre-se que você conta com nossa garantia de 90 dias.`;
  }
  return `Olá, ${n}! Aqui é da ${workshopName}.\nEstá chegando a hora da revisão preventiva periódica do seu ${vehicle} (óleo, filtros e checagem preventiva).\nQuer que a gente prepare um orçamento sem compromisso e agende o melhor dia para você?`;
}

function getMeta(type: string | null | undefined) {
  if (type && type in FOLLOWUP_META) {
    return FOLLOWUP_META[type as FollowupType];
  }
  return { label: "Acompanhamento", tone: "slate" as const };
}

export default async function FollowupsPage() {
  const [data, workshop] = await Promise.all([
    getFollowups(),
    getWorkshopConfig(),
  ]);
  const { stats } = data;
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://drivem-kappa.vercel.app";
  const workshopName = workshop.name || "Drivem";

  const toItem = (r: (typeof data.due)[number]): FollowupItem => ({
    id: r.id,
    type: r.type,
    dueAt: r.dueAt,
    customerId: r.customerId,
    customerName: r.customerName,
    vehicleId: r.vehicleId,
    vehicle: r.vehicle,
    plate: r.plate,
    workOrderId: r.workOrderId,
    publicToken: r.publicToken,
    whatsappHref: r.customerPhone
      ? whatsappUrl(
          r.customerPhone,
          message(r.type, r.customerName, r.vehicle, workshopName, baseUrl, r.publicToken),
        )
      : null,
  });

  const maxDist = Math.max(...stats.distribution, 1);
  const total = stats.total || 1;

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="Pós-atendimento"
        subtitle="Pesquisas de satisfação, checagem de garantia e lembretes de revisão — gerados automaticamente na entrega do veículo."
        actions={
          <Link
            href="/configuracoes?tab=pos_atendimento"
            className="btn btn-secondary inline-flex items-center gap-2 text-xs font-bold"
          >
            <Settings className="size-3.5 text-pink-500" />
            Configurar Prazos ({workshop.followupDaysSatisfaction ?? 2}d / {workshop.followupDaysWarranty ?? 30}d / {workshop.followupDaysReview ?? 180}d)
          </Link>
        }
      />

      <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat
          label="NPS"
          value={stats.nps === null ? "—" : stats.nps}
          tone="amber"
          icon={<Smile className="size-4" />}
          hint={
            stats.nps === null
              ? "Aguardando as primeiras respostas"
              : stats.nps >= 50
                ? "Zona de excelência (acima de 50)"
                : stats.nps >= 0
                  ? "Zona de qualidade — dá para melhorar"
                  : "Zona crítica — priorize os detratores"
          }
        />
        <Stat
          label="Nota média"
          value={stats.avg === null ? "—" : stats.avg.toFixed(1).replace(".", ",")}
          tone="emerald"
          icon={<Star className="size-4" />}
          hint={`${stats.total} ${plural(stats.total, "pesquisa respondida", "pesquisas respondidas")}`}
        />
        <Stat
          label="Contatos para hoje"
          value={data.due.length}
          tone={data.due.length ? "rose" : "slate"}
          icon={<HeartHandshake className="size-4" />}
          hint={`${data.upcoming.length} nos próximos 45 dias`}
        />
        <Stat
          label="Veículos em garantia"
          value={stats.warranty}
          tone="sky"
          icon={<ShieldCheck className="size-4" />}
          hint="Garantia de 90 dias após a entrega"
        />
      </div>

      <div className="grid items-start gap-5 xl:grid-cols-[1fr_24rem]">
        <div className="space-y-5">
          <section>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-semibold">
                Para contatar agora <span className="ml-1 text-sm font-normal text-muted">({data.due.length})</span>
              </h2>
            </div>
            {data.due.length === 0 ? (
              <Card>
                <EmptyState
                  icon={<CheckCircle2 className="size-6" />}
                  title="Nenhum contato pendente"
                  description="Quando um veículo for entregue, os acompanhamentos são agendados automaticamente."
                />
              </Card>
            ) : (
              <div className="grid gap-3 lg:grid-cols-2">
                {data.due.map((r) => (
                  <FollowupCard key={r.id} f={toItem(r)} />
                ))}
              </div>
            )}
          </section>

          <Card
            title="Próximos acompanhamentos"
            description="Agendados para os próximos 45 dias"
            bodyClassName="p-0"
            className="overflow-hidden"
          >
            {data.upcoming.length === 0 ? (
              <EmptyState icon={<CalendarCheck className="size-6" />} title="Nada agendado" />
            ) : (
              <ul className="divide-y divide-line/70">
                {data.upcoming.slice(0, 12).map((r: any) => (
                  <li key={r.id} className="flex flex-wrap items-center gap-3 px-5 py-3 text-sm">
                    <Avatar name={r.customerName} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{r.customerName}</p>
                      <p className="truncate text-xs text-muted">
                        {r.vehicle} · <Link href={`/ordens/${r.workOrderId}`} className="hover:text-brand-600">{orderNumber(r.workOrderId)}</Link>
                      </p>
                    </div>
                    <Badge tone={getMeta(r.type).tone}>{getMeta(r.type).label}</Badge>
                    <span className="w-16 text-right text-xs font-medium tabular-nums text-muted">{fmtDate(r.dueAt).slice(0, 5)}</span>
                  </li>
                ))}
              </ul>
            )}
            {data.later.length > 0 && (
              <p className="border-t border-line bg-stone-50/60 px-5 py-3 text-xs text-muted">
                + {data.later.length} {plural(data.later.length, "lembrete de revisão agendado", "lembretes de revisão agendados")} para mais de 45 dias.
              </p>
            )}
          </Card>

          <Card title="Concluídos recentemente" bodyClassName="p-0" className="overflow-hidden">
            {data.done.length === 0 ? (
              <EmptyState title="Nenhum acompanhamento concluído" />
            ) : (
              <ul className="divide-y divide-line/70">
                {data.done.slice(0, 8).map((r: any) => (
                  <li key={r.id} className="flex items-start gap-3 px-5 py-3.5">
                    {r.rating !== null ? (
                      <span className={cn("grid size-9 shrink-0 place-items-center rounded-lg text-sm font-bold tabular-nums", ratingTone(r.rating))}>
                        {r.rating}
                      </span>
                    ) : (
                      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-sky-50 text-sky-600 ring-1 ring-inset ring-sky-200">
                        <ShieldCheck className="size-4" />
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-sm">
                        <span className="font-medium">{r.customerName}</span>
                        <span className="text-muted"> · {r.vehicle}</span>
                      </p>
                      <p className="line-clamp-2 text-xs text-muted">{r.feedback || getMeta(r.type).label}</p>
                    </div>
                    <div className="shrink-0 text-right text-xs text-muted">
                      <p>{fmtDate(r.completedAt)}</p>
                      <p>{getMeta(r.type).label}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <div className="space-y-5">
          <Card title="Distribuição das notas" description={`${stats.total} respostas`}>
            <div className="flex h-36 items-end gap-1.5">
              {stats.distribution.map((n, i) => (
                <div key={i} className="group flex h-full flex-1 flex-col justify-end" title={`Nota ${i}: ${n}`}>
                  <div
                    className={cn(
                      "w-full rounded-t-md transition-opacity group-hover:opacity-80",
                      i >= 9 ? "bg-emerald-500" : i >= 7 ? "bg-amber-400" : "bg-rose-400",
                    )}
                    style={{ height: `${Math.max((n / maxDist) * 100, n ? 6 : 2)}%`, opacity: n ? 1 : 0.25 }}
                  />
                </div>
              ))}
            </div>
            <div className="mt-1.5 flex gap-1.5 border-t border-line pt-1.5">
              {stats.distribution.map((_, i) => (
                <span key={i} className="flex-1 text-center text-[10px] font-medium tabular-nums text-muted">
                  {i}
                </span>
              ))}
            </div>
            <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
              {[
                { l: "Promotores", v: stats.promoters, c: "text-emerald-600" },
                { l: "Neutros", v: stats.passives, c: "text-amber-600" },
                { l: "Detratores", v: stats.detractors, c: "text-rose-600" },
              ].map((s) => (
                <div key={s.l} className="rounded-xl bg-stone-50 px-2 py-2.5">
                  <dd className={cn("text-xl font-semibold tabular-nums", s.c)}>{Math.round((s.v / total) * 100)}%</dd>
                  <dt className="text-[11px] text-muted">{s.l}</dt>
                </div>
              ))}
            </dl>
          </Card>

          <Card title="Clientes para recuperar" description="Notas de 0 a 6 — retome o contato">
            {data.detractors.length === 0 ? (
              <p className="text-sm text-muted">Nenhum detrator recente. Ótimo trabalho!</p>
            ) : (
              <ul className="space-y-4">
                {data.detractors.map((r: any) => (
                  <li key={r.id} className="flex gap-3">
                    <span className={cn("grid size-9 shrink-0 place-items-center rounded-lg text-sm font-bold tabular-nums", ratingTone(r.rating ?? 0))}>
                      {r.rating}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">
                        {r.customerName} <span className="font-normal text-muted">· {r.plate}</span>
                      </p>
                      <p className="line-clamp-2 text-xs text-muted">{r.feedback || "Sem comentário."}</p>
                    </div>
                    {r.customerPhone && (
                      <a
                        href={whatsappUrl(
                          r.customerPhone,
                          `Olá, ${firstName(r.customerName)}! Aqui é da Drivem. Vimos o seu feedback sobre o serviço no ${r.vehicle} e gostaríamos de resolver. Pode nos contar mais sobre o que aconteceu?`,
                        )}
                        target="_blank"
                        rel="noreferrer"
                        className="btn btn-secondary btn-sm self-start"
                        aria-label={`Chamar ${r.customerName} no WhatsApp`}
                      >
                        <MessageCircle className="size-3.5 text-emerald-600" />
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
