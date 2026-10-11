export const TZ = "America/Sao_Paulo";
export const DAY_MS = 86_400_000;

const brl = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

export function money(cents: number): string {
  return brl.format((cents || 0) / 100);
}

export function moneyCompact(cents: number): string {
  const c = cents || 0;
  if (Math.abs(c) >= 100_000) {
    const v = c / 100;
    return (
      "R$ " +
      new Intl.NumberFormat("pt-BR", {
        maximumFractionDigits: 1,
      }).format(v / 1000) +
      " mil"
    );
  }
  return brl.format(c / 100);
}

/** Converte "1.234,56" | "1234.56" | "150" em centavos. */
export function parseMoney(input: string): number {
  let s = (input ?? "").trim().replace(/[^\d,.-]/g, "");
  if (!s) return 0;
  if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
  const n = Number(s);
  return Number.isFinite(n) ? Math.round(n * 100) : 0;
}

export function centsToInput(cents: number): string {
  return ((cents || 0) / 100).toFixed(2).replace(".", ",");
}

const dateFmt = new Intl.DateTimeFormat("pt-BR", {
  timeZone: TZ,
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});
const dateShortFmt = new Intl.DateTimeFormat("pt-BR", {
  timeZone: TZ,
  day: "2-digit",
  month: "short",
});
const dateTimeFmt = new Intl.DateTimeFormat("pt-BR", {
  timeZone: TZ,
  day: "2-digit",
  month: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
});
const longDateFmt = new Intl.DateTimeFormat("pt-BR", {
  timeZone: TZ,
  weekday: "long",
  day: "numeric",
  month: "long",
});

type D = Date | string | null | undefined;

export const fmtDate = (d: D) => (d ? dateFmt.format(new Date(d)) : "—");
export const fmtDateShort = (d: D) =>
  d ? dateShortFmt.format(new Date(d)).replace(".", "").replace(" de ", " ") : "—";
export const fmtDateTime = (d: D) =>
  d ? dateTimeFmt.format(new Date(d)).replace(",", " ·") : "—";
export const fmtLongDate = (d: D) => (d ? longDateFmt.format(new Date(d)) : "—");

/** Chave AAAA-MM-DD no fuso de São Paulo. */
export function dayKey(d: Date | string): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(d));
  return parts;
}

export function dayDiff(target: Date | string, from: Date | string = new Date()) {
  const a = Date.parse(dayKey(target) + "T00:00:00Z");
  const b = Date.parse(dayKey(from) + "T00:00:00Z");
  return Math.round((a - b) / DAY_MS);
}

export function relativeDay(d: D): string {
  if (!d) return "—";
  const diff = dayDiff(d);
  if (diff === 0) return "hoje";
  if (diff === 1) return "amanhã";
  if (diff === -1) return "ontem";
  if (diff > 1) return `em ${diff} dias`;
  return `há ${Math.abs(diff)} dias`;
}

/** Valor para <input type="date"> */
export function toDateInput(d: D): string {
  return d ? dayKey(d) : "";
}

/** Converte "AAAA-MM-DD" em Date (meio-dia em Brasília). */
export function fromDateInput(v: string | null | undefined): Date | null {
  if (!v || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return null;
  const d = new Date(`${v}T12:00:00-03:00`);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function addDays(d: Date, days: number): Date {
  return new Date(d.getTime() + days * DAY_MS);
}

export function pad(n: number, size = 4) {
  return String(n).padStart(size, "0");
}
export const quoteNumber = (id: number) => `ORC-${pad(id)}`;
export const orderNumber = (id: number) => `OS-${pad(id)}`;

export function digits(s: string) {
  return (s ?? "").replace(/\D/g, "");
}

export function whatsappUrl(phone: string | null | undefined, text: string) {
  let d = digits(phone ?? "");
  if (d.length >= 10 && d.length <= 11) d = "55" + d;
  return `https://wa.me/${d}?text=${encodeURIComponent(text)}`;
}

export function firstName(name: string) {
  return (name ?? "").trim().split(/\s+/)[0] ?? "";
}

export function initials(name: string) {
  const parts = (name ?? "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function normalizePlate(p: string) {
  return (p ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 7);
}

export function formatPlate(p: string) {
  const n = normalizePlate(p);
  return n.length > 3 ? `${n.slice(0, 3)}-${n.slice(3)}` : n;
}

export function pct(n: number, digitsAfter = 0) {
  return `${n.toFixed(digitsAfter).replace(".", ",")}%`;
}

/** Formata quantidade com até 2 casas decimais, omitindo zeros à direita (ex: 1, 1,5, 3,75) */
export function fmtQty(q: number | string | null | undefined): string {
  const n = Number(q) || 0;
  if (Number.isInteger(n)) return String(n);
  return n.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 2 });
}

export function plural(n: number, one: string, many: string) {
  return n === 1 ? one : many;
}

export const MONTHS_SHORT = [
  "jan",
  "fev",
  "mar",
  "abr",
  "mai",
  "jun",
  "jul",
  "ago",
  "set",
  "out",
  "nov",
  "dez",
];

/** Retorna ano/mês/dia no fuso de São Paulo. */
export function brParts(d: Date | string) {
  const [y, m, day] = dayKey(d).split("-").map(Number);
  return { y, m, d: day };
}

/** Converte valor monetário em centavos para texto por extenso em reais (pt-BR). */
export function numberToWordsBRL(cents: number): string {
  if (!cents || cents <= 0) return "Zero reais";
  const reais = Math.floor(cents / 100);
  const centavos = cents % 100;

  const unidades = ["", "um", "dois", "três", "quatro", "cinco", "seis", "sete", "oito", "nove"];
  const dezenas10 = ["dez", "onze", "doze", "treze", "quatorze", "quinze", "dezesseis", "dezessete", "dezoito", "dezenove"];
  const dezenas = ["", "", "vinte", "trinta", "quarenta", "cinquenta", "sessenta", "setenta", "oitenta", "noventa"];
  const centenas = ["", "cento", "duzentos", "trezentos", "quatrocentos", "quinhentos", "seiscentos", "setecentos", "oitocentos", "novecentos"];

  function converterGrupo(n: number): string {
    if (n === 0) return "";
    if (n === 100) return "cem";
    const c = Math.floor(n / 100);
    const d = Math.floor((n % 100) / 10);
    const u = n % 10;
    const partes: string[] = [];
    if (c > 0) partes.push(centenas[c]);
    if (d === 1) {
      partes.push(dezenas10[u]);
    } else {
      if (d > 1) partes.push(dezenas[d]);
      if (u > 0) partes.push(unidades[u]);
    }
    return partes.join(" e ");
  }

  const partesTexto: string[] = [];
  const milhar = Math.floor(reais / 1000);
  const resto = reais % 1000;

  if (milhar > 0) {
    if (milhar === 1) {
      partesTexto.push("um mil");
    } else {
      partesTexto.push(`${converterGrupo(milhar)} mil`);
    }
  }

  if (resto > 0) {
    partesTexto.push(converterGrupo(resto));
  }

  let resultado = "";
  if (reais > 0) {
    const textoReais = partesTexto.join(resto > 0 && (resto < 100 || resto % 100 === 0) ? " e " : " ");
    resultado = `${textoReais} ${reais === 1 ? "real" : "reais"}`;
  }

  if (centavos > 0) {
    const textoCentavos = converterGrupo(centavos);
    const sufixoCentavos = `${textoCentavos} ${centavos === 1 ? "centavo" : "centavos"}`;
    if (reais > 0) {
      resultado += ` e ${sufixoCentavos}`;
    } else {
      resultado = sufixoCentavos;
    }
  }

  return resultado ? resultado.charAt(0).toUpperCase() + resultado.slice(1) : "Zero reais";
}

