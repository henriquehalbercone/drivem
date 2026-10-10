import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import {
  OS_STATUS_META,
  QUOTE_STATUS_META,
  TONE_CLASSES,
  TONE_DOT,
  type OsStatus,
  type QuoteStatus,
  type Tone,
} from "@/lib/domain";
import { initials } from "@/lib/format";

export function cn(...parts: (string | false | null | undefined)[]) {
  return parts.filter(Boolean).join(" ");
}

/* Novo LogoMark Mecora inspirado no visual moderno com toque arredondado */
export function LogoMark({ size = 32 }: { size?: number }) {
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden className="shrink-0">
      <rect width="32" height="32" rx="10" fill="#cbf348" />
      <circle cx="16" cy="16" r="7" fill="#14151b" />
      <path
        d="M12 16a4 4 0 0 1 8 0"
        stroke="#cbf348"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function Badge({
  tone = "slate",
  dot,
  children,
  className,
}: {
  tone?: Tone;
  dot?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset",
        TONE_CLASSES[tone],
        className,
      )}
    >
      {dot && <span className={cn("size-1.5 rounded-full", TONE_DOT[tone])} />}
      {children}
    </span>
  );
}

export function QuoteBadge({ status, expired }: { status: QuoteStatus; expired?: boolean }) {
  if (expired && status === "enviado") {
    return (
      <Badge tone="amber" dot>
        Expirado
      </Badge>
    );
  }
  const m = QUOTE_STATUS_META[status];
  return (
    <Badge tone={m.tone} dot>
      {m.label}
    </Badge>
  );
}

export function OsBadge({ status }: { status: OsStatus }) {
  const m = OS_STATUS_META[status];
  return (
    <Badge tone={m.tone} dot>
      {m.label}
    </Badge>
  );
}

export function PageHeader({
  title,
  subtitle,
  actions,
  back,
  badge,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
  back?: { href: string; label: string };
  badge?: ReactNode;
}) {
  return (
    <div className="mb-6 print:mb-4">
      {back && (
        <Link
          href={back.href}
          className="mb-2.5 inline-flex items-center gap-1.5 text-sm font-medium text-muted transition-colors hover:text-ink print:hidden"
        >
          <ArrowLeft className="size-4" />
          {back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-[1.8rem]">{title}</h1>
            {badge}
          </div>
          {subtitle && <p className="mt-1 text-sm text-ink-muted">{subtitle}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2 print:hidden">{actions}</div>}
      </div>
    </div>
  );
}

export function Card({
  title,
  description,
  action,
  children,
  className,
  bodyClassName,
}: {
  title?: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section className={cn("card", className)}>
      {(title || action) && (
        <header className="flex items-start justify-between gap-3 border-b border-line/80 px-6 py-4">
          <div>
            {title && <h2 className="text-[15px] font-bold tracking-tight text-ink">{title}</h2>}
            {description && <p className="mt-0.5 text-xs text-ink-muted">{description}</p>}
          </div>
          {action}
        </header>
      )}
      <div className={cn("p-6", bodyClassName)}>{children}</div>
    </section>
  );
}

export function Stat({
  label,
  value,
  hint,
  icon,
  tone = "slate",
  href,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon?: ReactNode;
  tone?: Tone;
  href?: string;
}) {
  const body = (
    <div className="card h-full p-6 transition-all hover:border-line-strong hover:shadow-[0_8px_24px_rgba(20,21,27,0.05)]">
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-semibold text-muted uppercase tracking-wider">{label}</p>
        {icon && (
          <span className={cn("grid size-9 place-items-center rounded-2xl ring-1 ring-inset", TONE_CLASSES[tone])}>
            {icon}
          </span>
        )}
      </div>
      <p className="mt-4 text-[1.8rem] font-bold leading-none tracking-tight text-ink tabular-nums">{value}</p>
      {hint && <div className="mt-3 text-xs text-ink-muted">{hint}</div>}
    </div>
  );
  return href ? (
    <Link href={href} className="block h-full">
      {body}
    </Link>
  ) : (
    body
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center px-6 py-12 text-center">
      {icon && <div className="mb-3 grid size-12 place-items-center rounded-2xl bg-stone-100 text-stone-500">{icon}</div>}
      <p className="text-sm font-semibold text-ink">{title}</p>
      {description && <p className="mt-1 max-w-sm text-sm text-muted">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

/** Placa no padrão Mercosul. */
export function Plate({ plate, size = "md" }: { plate: string; size?: "sm" | "md" | "lg" }) {
  const p = plate.toUpperCase();
  const text = p.length > 3 ? `${p.slice(0, 3)}${p.slice(3)}` : p;
  const sizes = {
    sm: { wrap: "rounded-[6px]", top: "px-1.5 py-px text-[5.5px]", txt: "px-1.5 py-0.5 text-[11px]" },
    md: { wrap: "rounded-lg", top: "px-2 py-[2px] text-[6.5px]", txt: "px-2 py-[3px] text-[13px]" },
    lg: { wrap: "rounded-xl", top: "px-3 py-[3px] text-[8px]", txt: "px-3 py-1 text-[18px]" },
  }[size];
  return (
    <span
      className={cn(
        "inline-flex flex-col overflow-hidden border border-slate-300 bg-white text-center font-mono leading-none shadow-sm",
        sizes.wrap,
      )}
    >
      <span className={cn("bg-[#1d4ba5] font-bold tracking-[0.25em] text-white", sizes.top)}>BRASIL</span>
      <span className={cn("font-bold tracking-[0.14em] text-slate-900", sizes.txt)}>{text}</span>
    </span>
  );
}

const AVATAR_TONES = [
  "bg-amber-100 text-amber-800",
  "bg-sky-100 text-sky-800",
  "bg-emerald-100 text-emerald-800",
  "bg-violet-100 text-violet-800",
  "bg-rose-100 text-rose-800",
  "bg-lime-bg text-lime-text",
];

export function Avatar({ name, size = "md" }: { name: string; size?: "sm" | "md" | "lg" }) {
  const idx = [...name].reduce((s, c) => s + c.charCodeAt(0), 0) % AVATAR_TONES.length;
  const sz = { sm: "size-8 text-[11px]", md: "size-10 text-xs", lg: "size-12 text-sm" }[size];
  return (
    <span className={cn("grid shrink-0 place-items-center rounded-2xl font-bold tracking-tight shadow-xs", sz, AVATAR_TONES[idx])}>
      {initials(name)}
    </span>
  );
}

export function ProgressBar({
  value,
  tone = "emerald",
  className,
}: {
  value: number;
  tone?: "emerald" | "brand" | "amber" | "rose";
  className?: string;
}) {
  const colors = {
    emerald: "bg-emerald-500",
    brand: "bg-lime-primary",
    amber: "bg-amber-500",
    rose: "bg-rose-500",
  };
  return (
    <div className={cn("h-2.5 w-full overflow-hidden rounded-full bg-stone-100", className)}>
      <div
        className={cn("h-full rounded-full transition-all duration-500", colors[tone])}
        style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
      />
    </div>
  );
}

export function Field({
  label,
  children,
  hint,
  className,
}: {
  label: ReactNode;
  children: ReactNode;
  hint?: string;
  className?: string;
}) {
  return (
    <label className={cn("block", className)}>
      <span className="label">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  );
}
