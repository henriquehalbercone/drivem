import { describe, it, expect } from "vitest";
import {
  nextOsStatus,
  ratingTone,
  OS_MAIN_STEPS,
  OS_STATUSES,
  QUOTE_STATUSES,
} from "@/lib/domain";

describe("Regras de Negócio de Domínio e Máquina de Estados", () => {
  it("avança os passos principais do stepper da OS sequencialmente", () => {
    expect(nextOsStatus("aguardando")).toBe("diagnostico");
    expect(nextOsStatus("diagnostico")).toBe("execucao");
    expect(nextOsStatus("execucao")).toBe("pronto");
    expect(nextOsStatus("pronto")).toBe("entregue");
    expect(nextOsStatus("entregue")).toBeNull();
  });

  it("retoma 'aguardando_peca' diretamente para 'execucao'", () => {
    expect(nextOsStatus("aguardando_peca")).toBe("execucao");
  });

  it("atribui a cor correta de NPS (promotor, neutro e detrator)", () => {
    expect(ratingTone(10)).toContain("bg-emerald-500");
    expect(ratingTone(9)).toContain("bg-emerald-500");
    expect(ratingTone(8)).toContain("bg-amber-400");
    expect(ratingTone(7)).toContain("bg-amber-400");
    expect(ratingTone(6)).toContain("bg-rose-500");
    expect(ratingTone(0)).toContain("bg-rose-500");
  });

  it("garante integridade das listas de status fechadas", () => {
    expect(OS_STATUSES).toContain("aguardando");
    expect(OS_STATUSES).toContain("entregue");
    expect(QUOTE_STATUSES).toContain("rascunho");
    expect(QUOTE_STATUSES).toContain("aprovado");
    expect(QUOTE_STATUSES).toContain("convertido");
  });
});
