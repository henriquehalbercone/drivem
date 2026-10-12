// Constantes de domínio do Drivem — puras (sem dependência de banco), usáveis no cliente e no servidor.

export type Tone =
  | "slate"
  | "sky"
  | "amber"
  | "orange"
  | "violet"
  | "emerald"
  | "rose"
  | "indigo";

export const TONE_CLASSES: Record<Tone, string> = {
  slate: "bg-slate-100 text-slate-700 ring-slate-200",
  sky: "bg-sky-50 text-sky-700 ring-sky-200",
  amber: "bg-amber-50 text-amber-800 ring-amber-200",
  orange: "bg-orange-50 text-orange-700 ring-orange-200",
  violet: "bg-violet-50 text-violet-700 ring-violet-200",
  emerald: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  rose: "bg-rose-50 text-rose-700 ring-rose-200",
  indigo: "bg-indigo-50 text-indigo-700 ring-indigo-200",
};

export const TONE_DOT: Record<Tone, string> = {
  slate: "bg-slate-400",
  sky: "bg-sky-500",
  amber: "bg-amber-500",
  orange: "bg-orange-500",
  violet: "bg-violet-500",
  emerald: "bg-emerald-500",
  rose: "bg-rose-500",
  indigo: "bg-indigo-500",
};

/* ------------------------------ Orçamentos ------------------------------ */

export const QUOTE_STATUSES = [
  "rascunho",
  "enviado",
  "aprovado",
  "recusado",
  "convertido",
] as const;
export type QuoteStatus = (typeof QUOTE_STATUSES)[number];

export const QUOTE_STATUS_META: Record<
  QuoteStatus,
  { label: string; tone: Tone }
> = {
  rascunho: { label: "Rascunho", tone: "slate" },
  enviado: { label: "Enviado", tone: "sky" },
  aprovado: { label: "Aprovado", tone: "emerald" },
  recusado: { label: "Recusado", tone: "rose" },
  convertido: { label: "Convertido em OS", tone: "violet" },
};

/* ---------------------------- Ordens de serviço --------------------------- */

export const OS_STATUSES = [
  "aguardando",
  "diagnostico",
  "aguardando_peca",
  "execucao",
  "pronto",
  "entregue",
  "cancelada",
] as const;
export type OsStatus = (typeof OS_STATUSES)[number];

export const OS_ACTIVE_STATUSES: OsStatus[] = [
  "aguardando",
  "diagnostico",
  "aguardando_peca",
  "execucao",
  "pronto",
];

export const OS_STATUS_META: Record<
  OsStatus,
  { label: string; short: string; tone: Tone; hint: string }
> = {
  aguardando: {
    label: "Aguardando",
    short: "Recepção",
    tone: "slate",
    hint: "Veículo recebido, aguardando início",
  },
  diagnostico: {
    label: "Em diagnóstico",
    short: "Diagnóstico",
    tone: "sky",
    hint: "Mecânico avaliando o veículo",
  },
  aguardando_peca: {
    label: "Aguardando peça",
    short: "Aguard. peça",
    tone: "amber",
    hint: "Serviço pausado até a chegada de peças",
  },
  execucao: {
    label: "Em execução",
    short: "Execução",
    tone: "violet",
    hint: "Serviço sendo realizado",
  },
  pronto: {
    label: "Pronto p/ retirada",
    short: "Pronto",
    tone: "emerald",
    hint: "Serviço concluído, cliente deve ser avisado",
  },
  entregue: {
    label: "Entregue",
    short: "Entregue",
    tone: "indigo",
    hint: "Veículo entregue ao cliente",
  },
  cancelada: {
    label: "Cancelada",
    short: "Cancelada",
    tone: "rose",
    hint: "Ordem de serviço cancelada",
  },
};

// Passos principais exibidos no stepper da OS.
export const OS_MAIN_STEPS: OsStatus[] = [
  "aguardando",
  "diagnostico",
  "execucao",
  "pronto",
  "entregue",
];

export function nextOsStatus(status: OsStatus): OsStatus | null {
  if (status === "aguardando_peca") return "execucao";
  const i = OS_MAIN_STEPS.indexOf(status);
  if (i === -1 || i === OS_MAIN_STEPS.length - 1) return null;
  return OS_MAIN_STEPS[i + 1];
}

/* ------------------------------- Catálogo -------------------------------- */

export const ITEM_TYPES = ["servico", "peca"] as const;
export type ItemType = (typeof ITEM_TYPES)[number];
export const ITEM_TYPE_LABEL: Record<ItemType, string> = {
  servico: "Serviço",
  peca: "Peça",
};

/* ------------------------------ Pagamentos ------------------------------- */

export const PAYMENT_METHODS = [
  "pix",
  "credito",
  "debito",
  "dinheiro",
  "boleto",
] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];
export const PAYMENT_METHOD_LABEL: Record<PaymentMethod, string> = {
  pix: "Pix",
  credito: "Cartão de crédito",
  debito: "Cartão de débito",
  dinheiro: "Dinheiro",
  boleto: "Boleto",
};

/* ---------------------------- Pós-atendimento ---------------------------- */

export const FOLLOWUP_TYPES = ["satisfacao", "retorno", "revisao"] as const;
export type FollowupType = (typeof FOLLOWUP_TYPES)[number];
export const FOLLOWUP_META: Record<
  FollowupType,
  { label: string; description: string; tone: Tone }
> = {
  satisfacao: {
    label: "Pesquisa de satisfação",
    description: "Como foi a experiência do cliente?",
    tone: "amber",
  },
  retorno: {
    label: "Checagem de garantia",
    description: "O serviço continua sem problemas?",
    tone: "sky",
  },
  revisao: {
    label: "Lembrete de revisão",
    description: "Oferecer a próxima revisão preventiva",
    tone: "violet",
  },
};

/** Cor da nota NPS: promotores (9–10), neutros (7–8) e detratores (0–6). */
export function ratingTone(r: number) {
  return r >= 9
    ? "bg-emerald-500 text-white"
    : r >= 7
      ? "bg-amber-400 text-white"
      : "bg-rose-500 text-white";
}

export const FOLLOWUP_STATUSES = ["pendente", "concluido", "dispensado"] as const;
export type FollowupStatus = (typeof FOLLOWUP_STATUSES)[number];

export const WARRANTY_DAYS = 90;

/* ------------------------- Apontamento de Horas -------------------------- */
export type TimeEntryStatus = "running" | "paused" | "completed";

