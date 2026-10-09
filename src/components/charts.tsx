import { MONTHS_SHORT, moneyCompact, money } from "@/lib/format";
import { cn } from "@/components/ui";

export function RevenueChart({
  buckets,
}: {
  buckets: { y: number; m: number; total: number }[];
}) {
  const max = Math.max(...buckets.map((b) => b.total), 1);
  return (
    <div>
      <div className="flex h-56 items-end gap-3 sm:gap-6 pt-4">
        {buckets.map((b, i) => {
          const last = i === buckets.length - 1;
          const h = Math.max((b.total / max) * 100, b.total > 0 ? 8 : 3);
          return (
            <div key={`${b.y}-${b.m}`} className="group flex h-full flex-1 flex-col justify-end items-center" title={money(b.total)}>
              {/* Tooltip valor */}
              <span
                className={cn(
                  "mb-2 text-center text-[11px] font-bold tabular-nums transition-all sm:text-xs",
                  last ? "text-ink bg-[#cbf348] px-2 py-0.5 rounded-full shadow-xs" : "text-muted group-hover:text-ink",
                )}
              >
                {b.total > 0 ? moneyCompact(b.total).replace("R$ ", "") : "—"}
              </span>

              {/* Barra estilo Eduplex (barras finas/médias pretas, com a barra em destaque verde-limão) */}
              <div
                className={cn(
                  "w-3 sm:w-4.5 rounded-full transition-all duration-300",
                  last
                    ? "bg-[#cbf348] shadow-sm shadow-[#cbf348]/40 ring-4 ring-[#cbf348]/20"
                    : "bg-[#14151b] group-hover:bg-stone-700",
                )}
                style={{ height: `${h}%` }}
              />
            </div>
          );
        })}
      </div>
      <div className="mt-4 flex gap-3 border-t border-line/80 pt-3 sm:gap-6">
        {buckets.map((b, i) => (
          <span
            key={`${b.y}-${b.m}`}
            className={cn(
              "flex-1 text-center text-[11px] font-bold uppercase tracking-wider",
              i === buckets.length - 1 ? "text-ink" : "text-muted",
            )}
          >
            {MONTHS_SHORT[b.m]}
          </span>
        ))}
      </div>
    </div>
  );
}

export function SegmentBar({
  segments,
  className,
}: {
  segments: { label: string; value: number; color: string }[];
  className?: string;
}) {
  const total = segments.reduce((s, x) => s + x.value, 0);
  if (total === 0) return <div className={cn("h-3 rounded-full bg-stone-100", className)} />;
  return (
    <div className={cn("flex h-3 w-full overflow-hidden rounded-full bg-stone-100 p-0.5 ring-1 ring-black/5", className)}>
      {segments
        .filter((s) => s.value > 0)
        .map((s) => (
          <div
            key={s.label}
            className={cn("h-full first:rounded-l-full last:rounded-r-full transition-all", s.color)}
            style={{ width: `${(s.value / total) * 100}%` }}
            title={`${s.label}: ${s.value}`}
          />
        ))}
    </div>
  );
}
