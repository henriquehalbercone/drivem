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
      <div className="flex h-72 items-end gap-3 sm:gap-5">
        {buckets.map((b, i) => {
          const last = i === buckets.length - 1;
          const h = Math.max((b.total / max) * 100, b.total > 0 ? 4 : 1.5);
          return (
            <div key={`${b.y}-${b.m}`} className="group flex h-full flex-1 flex-col justify-end" title={money(b.total)}>
              <span
                className={cn(
                  "mb-2 text-center text-[11px] font-medium tabular-nums transition-colors sm:text-xs",
                  last ? "text-brand-600" : "text-muted group-hover:text-ink",
                )}
              >
                {b.total > 0 ? moneyCompact(b.total).replace("R$ ", "") : "—"}
              </span>
              <div
                className={cn(
                  "w-full rounded-t-lg transition-all duration-300",
                  last
                    ? "bg-gradient-to-t from-brand-600 to-brand-400"
                    : "bg-stone-200 group-hover:bg-stone-300",
                )}
                style={{ height: `${h}%` }}
              />
            </div>
          );
        })}
      </div>
      <div className="mt-2 flex gap-3 border-t border-line pt-2 sm:gap-5">
        {buckets.map((b, i) => (
          <span
            key={`${b.y}-${b.m}`}
            className={cn(
              "flex-1 text-center text-xs font-medium uppercase tracking-wide",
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
  if (total === 0) return <div className={cn("h-2.5 rounded-full bg-stone-100", className)} />;
  return (
    <div className={cn("flex h-2.5 w-full overflow-hidden rounded-full bg-stone-100", className)}>
      {segments
        .filter((s) => s.value > 0)
        .map((s) => (
          <div
            key={s.label}
            className={cn("h-full first:rounded-l-full last:rounded-r-full", s.color)}
            style={{ width: `${(s.value / total) * 100}%` }}
            title={`${s.label}: ${s.value}`}
          />
        ))}
    </div>
  );
}
