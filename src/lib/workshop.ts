/**
 * Configurações e dados comerciais da oficina.
 * Utilizado para cabeçalhos de orçamentos, ordens de serviço, comprovantes e impressão A4.
 * Este arquivo é puro (sem dependência de banco) e pode ser importado com segurança no cliente e no servidor.
 */
export type WorkshopConfig = {
  id?: number;
  name: string;
  legalName: string;
  document: string; // CNPJ ou CPF
  stateRegistration?: string; // Inscrição Estadual
  phone: string;
  whatsapp: string;
  email: string;
  website?: string;
  pixKey: string;
  pixKeyType: string;
  pixRecipient: string;
  address: {
    street: string;
    number: string;
    complement?: string;
    neighborhood: string;
    city: string;
    state: string;
    zipCode: string;
  };
  technician: string;
  defaultWarranty: string;
  commercialConditions: string[];
  logoUrl?: string;
  followupDaysSatisfaction?: number;
  followupDaysWarranty?: number;
  followupDaysReview?: number;
};

export const WORKSHOP_CONFIG: WorkshopConfig = {
  name: "Oficina Central",
  legalName: "Oficina Central Auto Mecânica & Serviços Ltda.",
  document: "24.891.432/0001-85",
  stateRegistration: "109.876.543.110",
  phone: "(11) 3456-7890",
  whatsapp: "(11) 98765-4321",
  email: "contato@oficinacentral.com.br",
  website: "www.oficinacentral.com.br",
  pixKey: "24.891.432/0001-85",
  pixKeyType: "CNPJ",
  pixRecipient: "Oficina Central Ltda",
  address: {
    street: "Av. dos Bandeirantes",
    number: "2450",
    complement: "Galpão A",
    neighborhood: "Vila Olímpia",
    city: "São Paulo",
    state: "SP",
    zipCode: "04071-000",
  },
  technician: "Henrique Halbercone — Consultor Técnico Responsável",
  defaultWarranty:
    "Garantia legal de 90 (noventa) dias para serviços executados e peças novas aplicadas, conforme estabelece o Art. 26 da Lei Federal nº 8.078/1990 (Código de Defesa do Consumidor).",
  commercialConditions: [
    "Orçamento preliminar válido pelo prazo indicado a contar da data de emissão.",
    "Formas de pagamento: Pix, Cartão de Débito ou Cartão de Crédito em até 12x.",
    "Havendo necessidade de substituição de componentes adicionais ou serviços complementares identificados após a desmontagem técnica, será solicitada nova autorização prévia ao cliente antes da continuidade da execução.",
    "As peças substituídas ficarão à disposição do proprietário até a entrega do veículo.",
  ],
  followupDaysSatisfaction: 2,
  followupDaysWarranty: 30,
  followupDaysReview: 180,
};
