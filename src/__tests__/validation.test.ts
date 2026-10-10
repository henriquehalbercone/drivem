import { describe, it, expect } from "vitest";
import {
  createQuoteSchema,
  createWorkOrderSchema,
  addPaymentSchema,
  customerSchema,
} from "@/lib/validation";

describe("Validação de Entradas com Zod", () => {
  it("valida criação de orçamento corretamente", () => {
    const valid = createQuoteSchema.safeParse({
      customerId: 1,
      vehicleId: 2,
      complaint: "Freios chiando",
      notes: "Urgente",
      discount: 0,
      validUntil: "2026-10-20",
      items: [
        {
          type: "servico",
          description: "Troca de pastilhas dianteiras",
          quantity: 1,
          unit: "un",
          unitPrice: 15000,
        },
      ],
    });
    expect(valid.success).toBe(true);

    const invalid = createQuoteSchema.safeParse({
      customerId: 0,
      vehicleId: 2,
      items: [],
    });
    expect(invalid.success).toBe(false);
  });

  it("rejeita pagamento com valor zero ou método inválido", () => {
    const validPayment = addPaymentSchema.safeParse({
      orderId: 1,
      amount: 5000,
      method: "pix",
    });
    expect(validPayment.success).toBe(true);

    const zeroPayment = addPaymentSchema.safeParse({
      orderId: 1,
      amount: 0,
      method: "pix",
    });
    expect(zeroPayment.success).toBe(false);

    const badMethod = addPaymentSchema.safeParse({
      orderId: 1,
      amount: 5000,
      method: "bitcoin",
    });
    expect(badMethod.success).toBe(false);
  });

  it("valida cadastro de cliente", () => {
    const validCust = customerSchema.safeParse({
      name: "Carlos Alberto de Souza",
      phone: "(11) 98765-4321",
      email: "carlos@gmail.com",
    });
    expect(validCust.success).toBe(true);

    const shortName = customerSchema.safeParse({
      name: "C",
    });
    expect(shortName.success).toBe(false);
  });
});
