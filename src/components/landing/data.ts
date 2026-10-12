export type OSStatus = "aguardando" | "diagnostico" | "peca" | "execucao" | "pronto";

export interface Vehicle {
  plate: string;
  model: string;
  year: string;
  color: string;
  km: string;
  fuel: string;
  owner: string;
  phone: string;
}

export interface OS {
  id: string;
  plate: string;
  vehicle: string;
  client: string;
  service: string;
  mechanic: string;
  initials: string;
  date: string;
  value: number; // cents
  status: OSStatus;
  box: string;
}

export const vehicles: Record<string, Vehicle> = {
  "BRA2E19": { plate: "BRA2E19", model: "Toyota Corolla XEi 2.0", year: "2022", color: "Prata", km: "48.320 km", fuel: "Flex", owner: "Marcos Oliveira", phone: "(11) 97654-3210" },
  "PLM8C05": { plate: "PLM8C05", model: "Hyundai HB20 Platinum", year: "2023", color: "Branco", km: "31.870 km", fuel: "Flex", owner: "Paulo Henrique Santos", phone: "(11) 93210-9876" },
  "FZK7H83": { plate: "FZK7H83", model: "Volkswagen Gol 1.6 MSI", year: "2021", color: "Preto", km: "62.140 km", fuel: "Flex", owner: "Juliana Costa", phone: "(11) 96543-2109" },
  "TYU2G56": { plate: "TYU2G56", model: "Volkswagen Polo Track", year: "2024", color: "Cinza", km: "12.400 km", fuel: "Flex", owner: "Lucas Pereira", phone: "(11) 97766-5544" },
  "GHT3B62": { plate: "GHT3B62", model: "Chevrolet Onix LTZ Turbo", year: "2023", color: "Vermelho", km: "27.980 km", fuel: "Flex", owner: "Fernanda Lima", phone: "(11) 94321-0987" },
};

export const initialOS: OS[] = [
  { id: "OS-0051", plate: "RIO4F21", vehicle: "Honda Civic", client: "Ana Beatriz Ferreira", service: "Barulho na suspensão dianteira", mechanic: "Rafael Souza", initials: "RS", date: "12 out", value: 0, status: "aguardando", box: "BOX 01" },
  { id: "OS-0053", plate: "FZK7H83", vehicle: "Volkswagen Gol", client: "Juliana Costa", service: "Freio chiando e pedal baixo", mechanic: "Rafael Souza", initials: "RS", date: "11 out", value: 12000, status: "diagnostico", box: "BOX 02" },
  { id: "OS-0052", plate: "JKD1A92", vehicle: "Jeep Compass", client: "Camila Rodrigues", service: "Luz de injeção acesa", mechanic: "Bruno Alves", initials: "BA", date: "12 out", value: 12000, status: "diagnostico", box: "BOX 03" },
  { id: "OS-0054", plate: "MNB6D38", vehicle: "Renault Duster", client: "Eduardo Martins", service: "Troca preventiva da correia dentada", mechanic: "Carlos Mendes", initials: "CM", date: "11 out", value: 120900, status: "peca", box: "BOX 04" },
  { id: "OS-0057", plate: "GHT3B62", vehicle: "Chevrolet Onix", client: "Fernanda Lima", service: "Ar-condicionado sem gelar", mechanic: "Bruno Alves", initials: "BA", date: "09 out", value: 57400, status: "execucao", box: "BOX 05" },
  { id: "OS-0056", plate: "QWE5J47", vehicle: "Fiat Strada", client: "Roberto Almeida", service: "Freios com barulho ao frear", mechanic: "Rafael Souza", initials: "RS", date: "10 out", value: 88300, status: "execucao", box: "BOX 06" },
  { id: "OS-0055", plate: "BRA2E19", vehicle: "Toyota Corolla", client: "Marcos Oliveira", service: "Revisão completa 40.000 km", mechanic: "Diego Lima", initials: "DL", date: "11 out", value: 119500, status: "execucao", box: "BOX 07" },
  { id: "OS-0059", plate: "TYU2G56", vehicle: "Volkswagen Polo", client: "Lucas Pereira", service: "Barulho suspensão dianteira", mechanic: "Rafael Souza", initials: "RS", date: "09 out", value: 94000, status: "pronto", box: "BOX 08" },
  { id: "OS-0058", plate: "PLM8C05", vehicle: "Hyundai HB20", client: "Paulo H. Santos", service: "Troca de óleo e filtros", mechanic: "Diego Lima", initials: "DL", date: "10 out", value: 36900, status: "pronto", box: "BOX 09" },
];

export const statusMeta: Record<OSStatus, { label: string; dot: string; pill: string; total?: string }> = {
  aguardando: { label: "Aguardando", dot: "bg-slate-400", pill: "bg-slate-100 text-slate-700 border-slate-200" },
  diagnostico: { label: "Em diagnóstico", dot: "bg-sky-500", pill: "bg-sky-50 text-sky-700 border-sky-200" },
  peca: { label: "Aguardando peça", dot: "bg-amber-500", pill: "bg-amber-50 text-amber-700 border-amber-200" },
  execucao: { label: "Em execução", dot: "bg-violet-500", pill: "bg-violet-50 text-violet-700 border-violet-200" },
  pronto: { label: "Pronto p/ retirada", dot: "bg-emerald-500", pill: "bg-emerald-50 text-emerald-700 border-emerald-200" },
};

export const stockItems = [
  { code: "PEC-002", name: "Filtro de óleo", price: 3800, cost: 1900, stock: 24, min: 8 },
  { code: "PEC-001", name: "Óleo 5W30 sintético (litro)", price: 4800, cost: 2900, stock: 36, min: 12 },
  { code: "PEC-006", name: "Pastilha de freio dianteira (jogo)", price: 18900, cost: 10400, stock: 9, min: 4 },
  { code: "PEC-009", name: "Kit correia dentada + tensor", price: 69000, cost: 41000, stock: 2, min: 3 },
  { code: "PEC-004", name: "Filtro de combustível", price: 7200, cost: 3600, stock: 3, min: 5 },
  { code: "PEC-010", name: "Vela de ignição", price: 4200, cost: 2100, stock: 28, min: 12 },
];

export const quoteCatalog = [
  { id: "oleo", name: "Óleo 5W30 sintético", unit: "L", price: 4800, qty: 3.5, type: "Peça" },
  { id: "filtro", name: "Filtro de óleo", unit: "un", price: 3800, qty: 1, type: "Peça" },
  { id: "mo", name: "Mão de obra — troca de óleo + filtros", unit: "h", price: 8000, qty: 1, type: "Serviço" },
  { id: "alinh", name: "Alinhamento e balanceamento", unit: "un", price: 16000, qty: 1, type: "Serviço" },
];

export const fmtBRL = (cents: number) =>
  (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export const plates = Object.keys(vehicles);

export const testimonials = [
  {
    name: "Ricardo Nogueira",
    role: "Oficina Nogueira · São Paulo/SP",
    text: "Saímos do caderno e do Excel. Hoje a recepção leva 40 segundos por carro e o cliente aprova o orçamento no WhatsApp em minutos. Faturamento subiu 31% em 3 meses.",
    metric: "+31%",
    metricLabel: "faturamento em 90 dias",
    initials: "RN",
    color: "bg-lime-300",
  },
  {
    name: "Camila Duarte",
    role: "Centro Automotivo Duarte · Curitiba/PR",
    text: "O Kanban de pátio + TV no galpão acabou com o 'cadê meu carro?'. Minha equipe se organiza sozinha e eu acompanho tudo do celular, até de casa.",
    metric: "10x",
    metricLabel: "mais agilidade no pátio",
    initials: "CD",
    color: "bg-violet-300",
  },
  {
    name: "Marcos Teles",
    role: "Teles Auto Service · Belo Horizonte/MG",
    text: "O rastreio com assinatura digital na retirada mudou a percepção de valor. NPS foi de 42 para 78. Cliente indica, volta e paga sem chorar desconto.",
    metric: "78",
    metricLabel: "NPS médio pós-Drivem",
    initials: "MT",
    color: "bg-sky-300",
  },
];

export const singlePlan = {
  name: "Oficina Completa",
  badge: "Plano Único · Tudo Liberado",
  desc: "Todas as funcionalidades liberadas, sem limites de ordens ou de mecânicos. Do balcão ao pós-venda.",
  price: "R$ 79,90",
  period: "/mês",
  trial: "30 dias grátis",
  features: [
    "Ordens de Serviço e Orçamentos ilimitados",
    "Kanban de pátio em tempo real + Painel TV de galpão (/tv)",
    "Cronômetro de box digital com medição de produtividade e comissões",
    "Checklist de entrada com fotos no celular (R2) + diagrama de avarias",
    "Proposta comercial timbrada com aprovação via WhatsApp em 1 clique",
    "Rastreio público ao vivo para o cliente (sem app, sem login)",
    "Recibo comercial A4 formal + comprovante térmico 80mm com quitação WhatsApp",
    "Controle de estoque de peças com baixa atômica e alerta de reposição",
    "Pós-atendimento com pesquisa NPS 0–10, termos de garantia e lembretes de revisão",
    "Usuários, mecânicos e frotas ilimitados na mesma oficina",
    "Migração gratuita de planilhas Excel e suporte humanizado",
  ],
  cta: "Começar 30 dias grátis",
};

export const pricing = [singlePlan];
