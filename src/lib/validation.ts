import { z } from "zod";
import { ITEM_TYPES, PAYMENT_METHODS } from "@/lib/domain";

export const itemInputSchema = z.object({
  catalogItemId: z.number().nullable().optional(),
  type: z.enum(ITEM_TYPES).default("servico"),
  description: z.string().min(1, "A descrição do item é obrigatória.").max(200),
  unit: z.string().max(10).default("un"),
  quantity: z.number().positive("A quantidade deve ser maior que zero.").default(1),
  unitPrice: z.number().min(0, "O preço unitário não pode ser negativo.").default(0),
});

export const createQuoteSchema = z.object({
  customerId: z.number().int().positive("Selecione um cliente válido."),
  vehicleId: z.number().int().positive("Selecione um veículo válido."),
  complaint: z.string().max(1000).default(""),
  notes: z.string().max(2000).default(""),
  discount: z.number().min(0).default(0),
  validUntil: z.string().optional().default(""),
  items: z.array(itemInputSchema).min(1, "Adicione ao menos um item ao orçamento."),
});

export const createWorkOrderSchema = z.object({
  customerId: z.number().int().positive("Selecione um cliente válido."),
  vehicleId: z.number().int().positive("Selecione um veículo válido."),
  mechanicId: z.number().int().positive().nullable().optional(),
  complaint: z.string().max(1000).default(""),
  notes: z.string().max(2000).default(""),
  discount: z.number().min(0).default(0),
  mileageIn: z.number().min(0).default(0),
  fuelLevel: z.string().default(""),
  checklist: z.string().default(""),
  promisedAt: z.string().optional().default(""),
  items: z.array(itemInputSchema).default([]),
});

export const addPaymentSchema = z.object({
  orderId: z.number().int().positive("ID da ordem inválido."),
  amount: z.number().int().positive("Informe um valor de pagamento maior que zero."),
  method: z.enum(PAYMENT_METHODS),
});

export const customerSchema = z.object({
  name: z.string().min(2, "O nome deve conter ao menos 2 caracteres.").max(120),
  phone: z.string().max(30).default(""),
  email: z.string().email("E-mail em formato inválido.").or(z.literal("")).default(""),
  document: z.string().max(30).default(""),
  notes: z.string().max(1000).default(""),
});

export const loginSchema = z.object({
  email: z.string().email("Informe um e-mail válido."),
  password: z.string().min(4, "A senha deve ter pelo menos 4 caracteres."),
});
