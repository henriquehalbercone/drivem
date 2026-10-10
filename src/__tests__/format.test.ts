import { describe, it, expect } from "vitest";
import { money, moneyCompact, quoteNumber, orderNumber } from "@/lib/format";
import { parseCents } from "@/lib/server-utils";

describe("Cálculos Financeiros e Formatação (Padrão Centavos Inteiros)", () => {
  it("formata centavos para Real brasileiro (BRL) corretamente", () => {
    expect(money(0)).toBe("R$ 0,00");
    expect(money(100)).toBe("R$ 1,00");
    expect(money(125050)).toBe("R$ 1.250,50");
  });

  it("converte valores para centavos inteiros via parseCents evitando distorção float", () => {
    expect(parseCents(0)).toBe(0);
    expect(parseCents(1050)).toBe(1050);
    expect(parseCents("10.50")).toBe(1050);
    expect(parseCents("1.250,75")).toBe(125075);
    expect(parseCents("150")).toBe(150);
    expect(parseCents(undefined)).toBe(0);
  });

  it("formata valores compactos com limite correto de 100.000 centavos", () => {
    expect(moneyCompact(50000)).toContain("500,00");
    expect(moneyCompact(1000000)).toBe("R$ 10 mil");
    expect(moneyCompact(2500000)).toBe("R$ 25 mil");
  });

  it("gera numeração legível de orçamento e OS com prefixo padronizado", () => {
    expect(quoteNumber(1)).toBe("ORC-0001");
    expect(quoteNumber(42)).toBe("ORC-0042");
    expect(orderNumber(7)).toBe("OS-0007");
  });
});
