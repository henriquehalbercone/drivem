import { revalidatePath } from "next/cache";
import { inArray } from "drizzle-orm";
import { db } from "@/db";
import { catalogItems } from "@/db/schema";
import { ITEM_TYPES, type ItemType } from "@/lib/domain";

export type ActionResult<T = object> =
  | ({ ok: true } & T)
  | { ok: false; error: string };

export function fail(error: string) {
  return { ok: false as const, error };
}

export function ok<T extends object>(data: T): { ok: true } & T {
  return { ok: true as const, ...data };
}

export function refreshAll() {
  try {
    revalidatePath("/", "layout");
  } catch {
    // Ignora quando executado fora do contexto de requisição HTTP (ex: testes automatizados)
  }
}

export type ItemInput = {
  catalogItemId: number | null;
  type: ItemType;
  description: string;
  unit?: string;
  quantity: number;
  unitPrice: number;
};

import { parseMoney } from "@/lib/format";

export function parseCents(v: unknown, fallback = 0): number {
  if (typeof v === "number") return Number.isFinite(v) ? Math.round(v) : fallback;
  if (typeof v === "string") {
    const s = v.trim();
    if (!s) return fallback;
    if (s.includes(",")) return parseMoney(s);
    if (/^\d+\.\d{1,2}$/.test(s)) return Math.round(Number(s) * 100);
    const n = Number(s);
    return Number.isFinite(n) ? Math.round(n) : fallback;
  }
  return fallback;
}

export function toInt(v: unknown, fallback = 0) {
  if (typeof v === "number") return Number.isFinite(v) ? Math.round(v) : fallback;
  if (typeof v === "string") {
    const s = v.trim();
    if (!s) return fallback;
    const n = Number(s);
    if (Number.isFinite(n)) return Math.round(n);
    if (s.includes(",")) return parseMoney(s);
  }
  return fallback;
}

export function toFloat(v: unknown, fallback = 0): number {
  if (typeof v === "number") return Number.isFinite(v) ? v : fallback;
  const s = String(v ?? "").trim().replace(",", ".");
  const n = Number(s);
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : fallback;
}

/** Valida/normaliza itens e resolve o custo unitário a partir do catálogo. */
export async function resolveItems(items: ItemInput[]) {
  const clean = (items ?? [])
    .map((i) => ({
      catalogItemId: i.catalogItemId ? toInt(i.catalogItemId) : null,
      type: (ITEM_TYPES as readonly string[]).includes(i.type) ? i.type : ("servico" as ItemType),
      description: String(i.description ?? "").trim().slice(0, 200),
      unit: String(i.unit ?? "un").trim().slice(0, 10) || "un",
      quantity: Math.max(0.01, toFloat(i.quantity, 1)),
      unitPrice: Math.max(0, parseCents(i.unitPrice)),
    }))
    .filter((i) => i.description.length > 0);

  const ids = clean.map((i) => i.catalogItemId).filter((x): x is number => !!x);
  const costs = new Map<number, number>();
  if (ids.length) {
    const rows = await db
      .select({ id: catalogItems.id, cost: catalogItems.cost })
      .from(catalogItems)
      .where(inArray(catalogItems.id, ids));
    for (const r of rows) costs.set(r.id, r.cost);
  }
  return clean.map((i) => ({
    ...i,
    unitCost: i.catalogItemId ? (costs.get(i.catalogItemId) ?? 0) : 0,
  }));
}
