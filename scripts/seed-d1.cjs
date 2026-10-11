const crypto = require('crypto');

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

const accountId = process.env.CLOUDFLARE_ACCOUNT_ID?.trim() || '5d975385debe45d2c3b68cc1893c43cf';
const token = process.env.CLOUDFLARE_API_TOKEN?.trim() || 'cfat_Oamu7oMfxdcJzOpmFph8HQJnPmiQJwDXTr3ZhsZo8c337ada';
const dbUuid = process.env.CLOUDFLARE_D1_DATABASE_ID?.trim() || '37f22e23-a951-4a8c-b528-c4bce6380159';

async function executeD1(sql) {
  const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${accountId}/d1/database/${dbUuid}/query`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ sql })
  });
  const data = await res.json();
  if (!data.success) {
    console.error('Erro na query D1:', JSON.stringify(data.errors, null, 2));
    throw new Error(data.errors?.[0]?.message || 'Erro ao executar query no D1');
  }
  return data;
}

function rng(seed) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

const customerData = [
  { name: "Ana Beatriz Ferreira", phone: "(11) 98765-4321", email: "ana.ferreira@email.com", document: "123.456.789-01", notes: "Cliente VIP desde 2021" },
  { name: "Marcos Oliveira", phone: "(11) 97654-3210", email: "marcos.oliveira@email.com", document: "234.567.890-12", notes: "" },
  { name: "Juliana Costa", phone: "(11) 96543-2109", email: "ju.costa@email.com", document: "345.678.901-23", notes: "" },
  { name: "Roberto Almeida", phone: "(11) 95432-1098", email: "roberto.almeida@email.com", document: "456.789.012-34", notes: "" },
  { name: "Fernanda Lima", phone: "(11) 94321-0987", email: "fernanda.lima@email.com", document: "567.890.123-45", notes: "" },
  { name: "Paulo Henrique Santos", phone: "(11) 93210-9876", email: "paulo.santos@email.com", document: "678.901.234-56", notes: "" },
  { name: "Camila Rodrigues", phone: "(11) 92109-8765", email: "camila.rodrigues@email.com", document: "789.012.345-67", notes: "" },
  { name: "Eduardo Martins", phone: "(11) 91098-7654", email: "eduardo.martins@email.com", document: "890.123.456-78", notes: "" },
  { name: "Patrícia Gomes", phone: "(11) 98877-6655", email: "patricia.gomes@email.com", document: "901.234.567-89", notes: "" },
  { name: "Lucas Pereira", phone: "(11) 97766-5544", email: "lucas.pereira@email.com", document: "012.345.678-90", notes: "" },
  { name: "Transportes Rápido Sul Ltda", phone: "(11) 3344-5566", email: "frota@rapidosul.com.br", document: "12.345.678/0001-90", notes: "Cliente corporativo — faturamento mensal com 15 dias." },
  { name: "Mariana Duarte", phone: "(11) 96655-4433", email: "mariana.duarte@email.com", document: "111.222.333-44", notes: "" },
];

const vehicleData = [
  [0, "RIO4F21", "Honda", "Civic", 2018, "Prata", 78400],
  [1, "BRA2E19", "Toyota", "Corolla", 2020, "Branco", 52300],
  [2, "FZK7H83", "Volkswagen", "Gol", 2015, "Vermelho", 121900],
  [3, "QWE5J47", "Fiat", "Strada", 2021, "Cinza", 38700],
  [4, "GHT3B62", "Chevrolet", "Onix", 2019, "Preto", 64100],
  [5, "PLM8C05", "Hyundai", "HB20", 2017, "Branco", 93500],
  [6, "JKD1A92", "Jeep", "Compass", 2020, "Preto", 57800],
  [7, "MNB6D38", "Renault", "Duster", 2016, "Prata", 108200],
  [8, "ABC9F74", "Ford", "Ka", 2018, "Azul", 71000],
  [9, "TYU2G56", "Volkswagen", "Polo", 2022, "Cinza", 29400],
  [3, "SDF4K19", "Fiat", "Toro", 2021, "Branco", 44800],
  [10, "LOP7M81", "Fiat", "Fiorino", 2019, "Branco", 96300],
  [10, "VBN3N40", "Volkswagen", "Saveiro", 2017, "Branco", 134700],
  [11, "CXZ5P63", "Nissan", "Kicks", 2019, "Vermelho", 61200],
  [0, "HRV8Q27", "Honda", "HR-V", 2018, "Cinza", 69900],
  [7, "HLX1R95", "Toyota", "Hilux", 2019, "Prata", 88600],
];

const mechanicData = [
  { name: "Carlos Silva", specialty: "Motor & Câmbio", commissionRate: 12 },
  { name: "Roberto Santos", specialty: "Suspensão & Freios", commissionRate: 10 },
  { name: "Marcos Oliveira", specialty: "Injeção & Diagnóstico Scanner", commissionRate: 15 },
  { name: "Diego Lima", specialty: "Revisões Preventivas & Elétrica", commissionRate: 10 },
];

const catalogData = [
  { key: "troca_oleo", type: "servico", name: "Troca de óleo e filtro (mão de obra)", sku: "SRV-001", unit: "un", price: 8000, cost: 2500, stock: 999, minStock: 10 },
  { key: "revisao_10k", type: "servico", name: "Revisão preventiva 10.000 km", sku: "SRV-002", unit: "un", price: 28000, cost: 9000, stock: 999, minStock: 10 },
  { key: "revisao_40k", type: "servico", name: "Revisão completa 40.000 km", sku: "SRV-003", unit: "un", price: 65000, cost: 21000, stock: 999, minStock: 10 },
  { key: "alinhamento", type: "servico", name: "Alinhamento e balanceamento 3D", sku: "SRV-004", unit: "un", price: 16000, cost: 4500, stock: 999, minStock: 10 },
  { key: "diagnostico", type: "servico", name: "Diagnóstico eletrônico com scanner", sku: "SRV-005", unit: "un", price: 12000, cost: 2000, stock: 999, minStock: 10 },
  { key: "pastilhas_mo", type: "servico", name: "Troca de pastilhas de freio (mão de obra)", sku: "SRV-006", unit: "un", price: 14000, cost: 4500, stock: 999, minStock: 10 },
  { key: "discos_mo", type: "servico", name: "Troca de discos de freio (mão de obra)", sku: "SRV-007", unit: "un", price: 18000, cost: 6000, stock: 999, minStock: 10 },
  { key: "amortecedor_mo", type: "servico", name: "Troca de amortecedores (mão de obra)", sku: "SRV-008", unit: "un", price: 32000, cost: 10000, stock: 999, minStock: 10 },
  { key: "correia_mo", type: "servico", name: "Troca de correia dentada (mão de obra)", sku: "SRV-009", unit: "un", price: 48000, cost: 16000, stock: 999, minStock: 10 },
  { key: "higienizacao", type: "servico", name: "Higienização de ar-condicionado", sku: "SRV-010", unit: "un", price: 18000, cost: 5000, stock: 999, minStock: 10 },
  { key: "carga_gas", type: "servico", name: "Recarga de gás do ar-condicionado", sku: "SRV-011", unit: "un", price: 25000, cost: 7000, stock: 999, minStock: 10 },
  { key: "troca_bateria", type: "servico", name: "Instalação de bateria automotiva", sku: "SRV-012", unit: "un", price: 5000, cost: 1000, stock: 999, minStock: 10 },
  { key: "hora_tecnica", type: "servico", name: "Hora técnica — elétrica e diagnósticos", sku: "SRV-013", unit: "un", price: 15000, cost: 4500, stock: 999, minStock: 10 },
  { key: "oleo", type: "peca", name: "Óleo 5W30 sintético (litro)", sku: "PEC-001", unit: "L", price: 4800, cost: 2900, stock: 36, minStock: 12 },
  { key: "filtro_oleo", type: "peca", name: "Filtro de óleo blindado", sku: "PEC-002", unit: "un", price: 3800, cost: 1900, stock: 24, minStock: 8 },
  { key: "filtro_ar", type: "peca", name: "Filtro de ar do motor", sku: "PEC-003", unit: "un", price: 5900, cost: 2800, stock: 14, minStock: 6 },
  { key: "filtro_comb", type: "peca", name: "Filtro de combustível", sku: "PEC-004", unit: "un", price: 7200, cost: 3600, stock: 3, minStock: 5 },
  { key: "filtro_cabine", type: "peca", name: "Filtro de cabine (ar-condicionado)", sku: "PEC-005", unit: "un", price: 5400, cost: 2400, stock: 10, minStock: 5 },
  { key: "pastilha", type: "peca", name: "Pastilha de freio dianteira cerâmica (jogo)", sku: "PEC-006", unit: "jg", price: 18900, cost: 10400, stock: 9, minStock: 4 },
  { key: "disco", type: "peca", name: "Disco de freio dianteiro ventilado (par)", sku: "PEC-007", unit: "jg", price: 42000, cost: 24800, stock: 4, minStock: 3 },
  { key: "amortecedor", type: "peca", name: "Amortecedor dianteiro pressurizado", sku: "PEC-008", unit: "un", price: 31000, cost: 18800, stock: 6, minStock: 4 },
  { key: "kit_correia", type: "peca", name: "Kit correia dentada + tensor", sku: "PEC-009", unit: "jg", price: 69000, cost: 41000, stock: 2, minStock: 3 },
  { key: "vela", type: "peca", name: "Vela de ignição Iridium", sku: "PEC-010", unit: "un", price: 4200, cost: 2100, stock: 28, minStock: 12 },
  { key: "bateria", type: "peca", name: "Bateria 60Ah selada", sku: "PEC-011", unit: "un", price: 52000, cost: 34000, stock: 4, minStock: 2 },
  { key: "fluido", type: "peca", name: "Fluido de freio DOT4 (500ml)", sku: "PEC-012", unit: "un", price: 3400, cost: 1700, stock: 15, minStock: 6 },
  { key: "aditivo", type: "peca", name: "Aditivo de radiador concentrado", sku: "PEC-013", unit: "L", price: 3900, cost: 1800, stock: 0, minStock: 6 },
  { key: "lampada", type: "peca", name: "Lâmpada de farol H7 55W", sku: "PEC-014", unit: "un", price: 4800, cost: 2200, stock: 18, minStock: 6 },
  { key: "palheta", type: "peca", name: "Palheta do limpador de parabrisa (par)", sku: "PEC-015", unit: "jg", price: 6900, cost: 3300, stock: 8, minStock: 4 },
  { key: "gas", type: "peca", name: "Gás refrigerante R134a", sku: "PEC-016", unit: "un", price: 9000, cost: 4500, stock: 7, minStock: 3 },
];

const catMap = {};
catalogData.forEach((c, idx) => {
  catMap[c.key] = { ...c, id: idx + 1 };
});

const combos = [
  { complaint: "Revisão periódica dos 10.000 km", items: [["revisao_10k", 1], ["oleo", 4], ["filtro_oleo", 1], ["filtro_ar", 1]] },
  { complaint: "Troca de óleo e filtros", items: [["troca_oleo", 1], ["oleo", 4], ["filtro_oleo", 1]] },
  { complaint: "Freios fazendo barulho ao frear", items: [["pastilhas_mo", 1], ["pastilha", 1], ["fluido", 1]] },
  { complaint: "Carro puxando para a direita", items: [["alinhamento", 1]] },
  { complaint: "Ar-condicionado não gela", items: [["higienizacao", 1], ["carga_gas", 1], ["gas", 1], ["filtro_cabine", 1]] },
  { complaint: "Carro não pega pela manhã", items: [["troca_bateria", 1], ["bateria", 1]] },
  { complaint: "Falha no motor e luz de injeção acesa", items: [["diagnostico", 1], ["vela", 4], ["filtro_comb", 1]] },
  { complaint: "Barulho na suspensão dianteira", items: [["amortecedor_mo", 1], ["amortecedor", 2]] },
  { complaint: "Palhetas ressecadas e farol queimado", items: [["hora_tecnica", 1], ["palheta", 1], ["lampada", 1]] },
  { complaint: "Revisão completa dos 40.000 km", items: [["revisao_40k", 1], ["oleo", 4], ["filtro_oleo", 1], ["filtro_ar", 1], ["filtro_cabine", 1], ["vela", 4], ["fluido", 1]] },
  { complaint: "Troca preventiva da correia dentada", items: [["correia_mo", 1], ["kit_correia", 1], ["aditivo", 1]] },
  { complaint: "Vibração no volante em alta velocidade", items: [["alinhamento", 1], ["diagnostico", 1]] },
];

const promoterFeedback = [
  "Atendimento excelente e serviço entregue antes do prazo.",
  "Muito transparentes no orçamento, sem surpresas na hora de pagar.",
  "Recomendo! Preço justo e equipe atenciosa.",
  "Carro ficou perfeito, adorei receber as atualizações pelo WhatsApp.",
  "",
  "",
];
const passiveFeedback = [
  "Bom serviço, mas o valor ficou um pouco acima do esperado.",
  "Atendimento bom, só demorou um dia a mais que o combinado.",
];
const detractorFeedback = [
  "Demorou muito mais do que o combinado e ninguém avisou.",
  "O barulho voltou depois de poucos dias, precisei retornar.",
  "Achei o valor muito alto comparado ao orçamento inicial.",
];
const returnFeedback = [
  "Veículo funcionando bem, sem nenhum problema.",
  "Tudo certo com o serviço, cliente satisfeito.",
  "Cliente informou que está tudo em ordem.",
];

const methods = ["pix", "pix", "pix", "pix", "credito", "credito", "credito", "debito", "debito", "dinheiro", "boleto"];

function subtotal(items) {
  return items.reduce((s, [k, q]) => s + catMap[k].price * q, 0);
}

function escapeSql(val) {
  if (val === null || val === undefined) return 'NULL';
  if (typeof val === 'number') return val;
  if (typeof val === 'boolean') return val ? 1 : 0;
  return `'${String(val).replace(/'/g, "''")}'`;
}

async function runSeed() {
  console.log('🚀 Iniciando povoamento completo do Cloudflare D1...');

  const rand = rng(20240611);
  const now = Date.now();
  const at = (daysAgo, hour = 10) => {
    const d = new Date(now - daysAgo * DAY);
    d.setUTCHours(hour + 3, Math.floor(rand() * 50), 0, 0);
    const ms = d.getTime();
    return daysAgo >= 0 && ms > now ? now - HOUR : ms;
  };
  const pick = (arr) => arr[Math.floor(rand() * arr.length)];

  // Limpar tabelas mantendo estrutura
  console.log('🧹 Limpando dados antigos...');
  await executeD1(`
    DELETE FROM sessions;
    DELETE FROM followups;
    DELETE FROM payments;
    DELETE FROM work_order_events;
    DELETE FROM work_order_items;
    DELETE FROM work_orders;
    DELETE FROM quote_items;
    DELETE FROM quotes;
    DELETE FROM vehicles;
    DELETE FROM customers;
    DELETE FROM catalog_items;
    DELETE FROM mechanics;
    DELETE FROM users;
    DELETE FROM workshop_settings;
    DELETE FROM workshops;
  `);

  const stmts = [];

  // 1. Workshop & Settings
  stmts.push(`
    INSERT INTO workshops (id, name, legal_name, document, phone, email, slug, created_at, updated_at)
    VALUES (1, 'Oficina Central', 'Oficina Central Auto Mecânica & Serviços Ltda.', '24.891.432/0001-85', '(11) 3456-7890', 'contato@oficinacentral.com.br', 'oficina-central', ${now}, ${now});
  `);
  stmts.push(`
    INSERT INTO workshop_settings (id, workshop_id, name, legal_name, document, phone, email)
    VALUES (1, 1, 'Oficina Central', 'Oficina Central Auto Mecânica & Serviços Ltda.', '24.891.432/0001-85', '(11) 3456-7890', 'contato@oficinacentral.com.br');
  `);

  // 2. Usuários
  const adminHash = hashPassword('admin123');
  const demoHash = hashPassword('mecora123');
  stmts.push(`
    INSERT INTO users (id, workshop_id, name, email, password_hash, role, active, created_at, updated_at)
    VALUES 
      (1, 1, 'Administrador Mecora', 'admin@oficina.com.br', ${escapeSql(adminHash)}, 'admin', 1, ${now}, ${now}),
      (2, 1, 'Demonstração Oficina Central', 'demo@oficinacentral.com.br', ${escapeSql(demoHash)}, 'admin', 1, ${now}, ${now});
  `);

  // 3. Mecânicos
  mechanicData.forEach((m, idx) => {
    stmts.push(`
      INSERT INTO mechanics (id, workshop_id, name, specialty, commission_rate, active)
      VALUES (${idx + 1}, 1, ${escapeSql(m.name)}, ${escapeSql(m.specialty)}, ${m.commissionRate}, 1);
    `);
  });

  // 4. Catálogo
  catalogData.forEach((c, idx) => {
    stmts.push(`
      INSERT INTO catalog_items (id, workshop_id, type, name, sku, unit, price, cost, stock, min_stock, active, created_at)
      VALUES (${idx + 1}, 1, ${escapeSql(c.type)}, ${escapeSql(c.name)}, ${escapeSql(c.sku)}, ${escapeSql(c.unit)}, ${c.price}, ${c.cost}, ${c.stock}, ${c.minStock}, 1, ${now});
    `);
  });

  // 5. Clientes
  customerData.forEach((c, idx) => {
    stmts.push(`
      INSERT INTO customers (id, workshop_id, name, phone, email, document, notes, created_at)
      VALUES (${idx + 1}, 1, ${escapeSql(c.name)}, ${escapeSql(c.phone)}, ${escapeSql(c.email)}, ${escapeSql(c.document)}, ${escapeSql(c.notes)}, ${at(200 - idx * 12)});
    `);
  });

  // 6. Veículos
  vehicleData.forEach(([cIdx, plate, brand, model, year, color, mileage], idx) => {
    stmts.push(`
      INSERT INTO vehicles (id, customer_id, plate, brand, model, year, color, mileage, created_at)
      VALUES (${idx + 1}, ${cIdx + 1}, ${escapeSql(plate)}, ${escapeSql(brand)}, ${escapeSql(model)}, ${year}, ${escapeSql(color)}, ${mileage}, ${now});
    `);
  });

  // Executar lote base
  console.log('📦 Enviando cadastros base...');
  await executeD1(stmts.join('\n'));
  stmts.length = 0;

  // Variáveis para geração de OS e Orçamentos
  let quoteIdCounter = 1;
  let quoteItemIdCounter = 1;
  let workOrderIdCounter = 1;
  let workOrderItemIdCounter = 1;
  let workOrderEventIdCounter = 1;
  let paymentIdCounter = 1;
  let followupIdCounter = 1;

  function addQuoteSql(o) {
    const qId = quoteIdCounter++;
    const v = vehicleData[o.vehicleIdx];
    const custId = v[0] + 1;
    const vehId = o.vehicleIdx + 1;
    const token = crypto.randomUUID();
    stmts.push(`
      INSERT INTO quotes (id, workshop_id, public_token, customer_id, vehicle_id, status, complaint, notes, discount, valid_until, sent_at, approved_at, created_at)
      VALUES (${qId}, 1, ${escapeSql(token)}, ${custId}, ${vehId}, ${escapeSql(o.status)}, ${escapeSql(o.complaint)}, '', ${o.discount || 0}, ${escapeSql(o.validUntil)}, ${escapeSql(o.sentAt)}, ${escapeSql(o.approvedAt)}, ${o.createdAt});
    `);
    o.items.forEach(([key, qty]) => {
      const c = catMap[key];
      stmts.push(`
        INSERT INTO quote_items (id, quote_id, catalog_item_id, type, description, unit, quantity, unit_price, unit_cost)
        VALUES (${quoteItemIdCounter++}, ${qId}, ${c.id}, ${escapeSql(c.type)}, ${escapeSql(c.name)}, ${escapeSql(c.unit)}, ${qty}, ${c.price}, ${c.cost});
      `);
    });
    return qId;
  }

  function addOrderSql(o) {
    const osId = workOrderIdCounter++;
    const v = vehicleData[o.vehicleIdx];
    const custId = v[0] + 1;
    const vehId = o.vehicleIdx + 1;
    const mechId = o.mechanicIdx + 1;
    const token = crypto.randomUUID();
    const mileageIn = v[6] - Math.floor(rand() * 800);

    stmts.push(`
      INSERT INTO work_orders (id, workshop_id, public_token, quote_id, customer_id, vehicle_id, mechanic_id, status, complaint, diagnosis, notes, mileage_in, fuel_level, checklist, discount, stock_deducted, opened_at, promised_at, ready_at, delivered_at)
      VALUES (${osId}, 1, ${escapeSql(token)}, ${escapeSql(o.quoteId)}, ${custId}, ${vehId}, ${mechId}, ${escapeSql(o.status)}, ${escapeSql(o.complaint)}, ${escapeSql(o.diagnosis || '')}, '', ${mileageIn}, '3/4', 'Checklist padrão verificado', ${o.discount || 0}, ${o.deductStock ? 1 : 0}, ${o.openedAt}, ${escapeSql(o.promisedAt)}, ${escapeSql(o.readyAt)}, ${escapeSql(o.deliveredAt)});
    `);

    o.items.forEach(([key, qty]) => {
      const c = catMap[key];
      stmts.push(`
        INSERT INTO work_order_items (id, work_order_id, catalog_item_id, type, description, unit, quantity, unit_price, unit_cost)
        VALUES (${workOrderItemIdCounter++}, ${osId}, ${c.id}, ${escapeSql(c.type)}, ${escapeSql(c.name)}, ${escapeSql(c.unit)}, ${qty}, ${c.price}, ${c.cost});
      `);
    });

    stmts.push(`
      INSERT INTO work_order_events (id, work_order_id, kind, message, created_at)
      VALUES (${workOrderEventIdCounter++}, ${osId}, 'status', 'OS aberta na recepção com vistoria inicial', ${o.openedAt});
    `);

    if (o.status !== 'aguardando') {
      stmts.push(`
        INSERT INTO work_order_events (id, work_order_id, kind, message, created_at)
        VALUES (${workOrderEventIdCounter++}, ${osId}, 'status', 'Status alterado para ${o.status}', ${o.readyAt || o.openedAt + 2 * HOUR});
      `);
    }

    if (o.payments) {
      o.payments.forEach((p) => {
        stmts.push(`
          INSERT INTO payments (id, work_order_id, amount, method, paid_at)
          VALUES (${paymentIdCounter++}, ${osId}, ${p.amount}, ${escapeSql(p.method)}, ${p.paidAt});
        `);
        stmts.push(`
          INSERT INTO work_order_events (id, work_order_id, kind, message, created_at)
          VALUES (${workOrderEventIdCounter++}, ${osId}, 'payment', 'Pagamento recebido no valor de R$ ${(p.amount / 100).toFixed(2)}', ${p.paidAt});
        `);
      });
    }

    // Pós-atendimento
    if (o.status === 'entregue' && o.deliveredAt) {
      const satDue = o.deliveredAt + 2 * DAY;
      if (satDue <= now - 6 * DAY) {
        const r = rand();
        const rating = r < 0.38 ? 10 : r < 0.66 ? 9 : r < 0.76 ? 8 : r < 0.84 ? 7 : r < 0.9 ? 6 : r < 0.94 ? 5 : r < 0.97 ? 3 : 1;
        const feedback = rating >= 9 ? pick(promoterFeedback) : rating >= 7 ? pick(passiveFeedback) : pick(detractorFeedback);
        stmts.push(`
          INSERT INTO followups (id, work_order_id, customer_id, vehicle_id, type, status, due_at, completed_at, rating, feedback, created_at)
          VALUES (${followupIdCounter++}, ${osId}, ${custId}, ${vehId}, 'satisfacao', 'concluido', ${satDue}, ${satDue + 6 * HOUR}, ${rating}, ${escapeSql(feedback)}, ${o.deliveredAt});
        `);
      } else {
        stmts.push(`
          INSERT INTO followups (id, work_order_id, customer_id, vehicle_id, type, status, due_at, completed_at, rating, feedback, created_at)
          VALUES (${followupIdCounter++}, ${osId}, ${custId}, ${vehId}, 'satisfacao', 'pendente', ${satDue}, NULL, NULL, '', ${o.deliveredAt});
        `);
      }

      const retDue = o.deliveredAt + 30 * DAY;
      if (retDue <= now - 10 * DAY) {
        stmts.push(`
          INSERT INTO followups (id, work_order_id, customer_id, vehicle_id, type, status, due_at, completed_at, rating, feedback, created_at)
          VALUES (${followupIdCounter++}, ${osId}, ${custId}, ${vehId}, 'retorno', 'concluido', ${retDue}, ${retDue + 8 * HOUR}, NULL, ${escapeSql(pick(returnFeedback))}, ${o.deliveredAt});
        `);
      } else {
        stmts.push(`
          INSERT INTO followups (id, work_order_id, customer_id, vehicle_id, type, status, due_at, completed_at, rating, feedback, created_at)
          VALUES (${followupIdCounter++}, ${osId}, ${custId}, ${vehId}, 'retorno', 'pendente', ${retDue}, NULL, NULL, '', ${o.deliveredAt});
        `);
      }

      stmts.push(`
        INSERT INTO followups (id, work_order_id, customer_id, vehicle_id, type, status, due_at, completed_at, rating, feedback, created_at)
        VALUES (${followupIdCounter++}, ${osId}, ${custId}, ${vehId}, 'revisao', 'pendente', ${o.deliveredAt + 180 * DAY}, NULL, NULL, '', ${o.deliveredAt});
      `);
    }

    return osId;
  }

  // 7. Histórico de 50 OS Entregues (para faturamento dos últimos 6 meses)
  console.log('📊 Gerando 50 OS históricas com faturamento...');
  const N = 50;
  const history = Array.from({ length: N }, () => {
    const u = rand();
    const daysAgo = 3 + Math.floor(172 * Math.pow(u, 1.2));
    return {
      daysAgo,
      vehicleIdx: Math.floor(rand() * vehicleData.length),
      combo: pick(combos),
      mechanicIdx: Math.floor(rand() * mechanicData.length),
      method: pick(methods),
      approvedQuote: rand() < 0.75,
    };
  }).sort((a, b) => b.daysAgo - a.daysAgo);

  for (const h of history) {
    const deliveredAt = at(h.daysAgo, 16);
    const openedAt = deliveredAt - (1 + Math.floor(rand() * 3)) * DAY;
    const discount = rand() < 0.15 ? Math.round((subtotal(h.combo.items) * 0.05) / 100) * 100 : 0;
    let quoteId = null;

    if (h.approvedQuote) {
      quoteId = addQuoteSql({
        vehicleIdx: h.vehicleIdx,
        status: "convertido",
        complaint: h.combo.complaint,
        items: h.combo.items,
        createdAt: openedAt - DAY,
        validUntil: openedAt + 6 * DAY,
        sentAt: openedAt - 18 * HOUR,
        approvedAt: openedAt - 12 * HOUR,
        discount,
      });
    }

    addOrderSql({
      vehicleIdx: h.vehicleIdx,
      mechanicIdx: h.mechanicIdx,
      status: "entregue",
      complaint: h.combo.complaint,
      diagnosis: "Serviço executado conforme orçamento. Teste de rodagem e inspeção final aprovados.",
      items: h.combo.items,
      openedAt,
      promisedAt: deliveredAt + DAY,
      readyAt: deliveredAt - 2 * HOUR,
      deliveredAt,
      discount,
      quoteId,
      deductStock: true,
      payments: [
        {
          amount: subtotal(h.combo.items) - discount,
          method: h.method,
          paidAt: deliveredAt,
        },
      ],
    });
  }

  // Enviar primeiro bloco de histórico
  console.log('📦 Enviando histórico de OS e pagamentos para D1...');
  // Divide em lotes de 100 queries para não estourar payload
  for (let i = 0; i < stmts.length; i += 80) {
    const chunk = stmts.slice(i, i + 80).join('\n');
    await executeD1(chunk);
  }
  stmts.length = 0;

  // 8. Orçamentos Recusados
  for (let i = 0; i < 6; i++) {
    const combo = pick(combos);
    const created = at(8 + Math.floor(rand() * 120));
    addQuoteSql({
      vehicleIdx: Math.floor(rand() * vehicleData.length),
      status: "recusado",
      complaint: combo.complaint,
      items: combo.items,
      createdAt: created,
      validUntil: created + 7 * DAY,
      sentAt: created + 2 * HOUR,
      approvedAt: null,
    });
  }

  // 9. OS em Andamento no Box (Pátio Ativo)
  console.log('🚗 Gerando ordens ativas no box...');
  addOrderSql({
    vehicleIdx: 0,
    mechanicIdx: 1,
    status: "aguardando",
    complaint: "Barulho na suspensão dianteira ao passar em lombadas",
    items: [],
    openedAt: at(0, 8),
    promisedAt: at(-2, 17),
  });

  addOrderSql({
    vehicleIdx: 6,
    mechanicIdx: 2,
    status: "diagnostico",
    complaint: "Luz de injeção acesa e falha em baixa rotação",
    items: [["diagnostico", 1]],
    openedAt: at(1, 9),
    promisedAt: at(-2, 17),
  });

  addOrderSql({
    vehicleIdx: 2,
    mechanicIdx: 1,
    status: "diagnostico",
    complaint: "Freio chiando e pedal com curso longo",
    items: [["diagnostico", 1]],
    openedAt: at(0, 9),
    promisedAt: at(-1, 17),
  });

  const qCorreia = addQuoteSql({
    vehicleIdx: 7,
    status: "convertido",
    complaint: "Troca preventiva da correia dentada",
    items: [["correia_mo", 1], ["kit_correia", 1], ["aditivo", 1]],
    createdAt: at(3, 15),
    validUntil: at(-2, 12),
    sentAt: at(3, 16),
    approvedAt: at(3, 17),
  });
  addOrderSql({
    vehicleIdx: 7,
    mechanicIdx: 0,
    status: "aguardando_peca",
    complaint: "Troca preventiva da correia dentada",
    diagnosis: "Correia com ressecamento visível. Kit completo encomendado com fornecedor.",
    items: [["correia_mo", 1], ["kit_correia", 1], ["aditivo", 1]],
    openedAt: at(2, 9),
    promisedAt: at(-1, 17),
    quoteId: qCorreia,
  });

  const qRev40 = addQuoteSql({
    vehicleIdx: 1,
    status: "convertido",
    complaint: "Revisão completa dos 40.000 km",
    items: combos[9].items,
    createdAt: at(2, 14),
    validUntil: at(-4, 12),
    sentAt: at(2, 15),
    approvedAt: at(2, 16),
  });
  addOrderSql({
    vehicleIdx: 1,
    mechanicIdx: 3,
    status: "execucao",
    complaint: "Revisão completa dos 40.000 km",
    diagnosis: "Checklist de 40 itens em execução. Filtros e óleo substituídos.",
    items: combos[9].items,
    openedAt: at(1, 8),
    promisedAt: at(-1, 17),
    quoteId: qRev40,
  });

  const qFreio = addQuoteSql({
    vehicleIdx: 3,
    status: "convertido",
    complaint: "Freios com barulho e vibração no volante",
    items: [["pastilhas_mo", 1], ["discos_mo", 1], ["pastilha", 1], ["disco", 1], ["fluido", 1]],
    createdAt: at(3, 16),
    validUntil: at(-3, 12),
    sentAt: at(3, 17),
    approvedAt: at(2, 9),
    discount: 5000,
  });
  addOrderSql({
    vehicleIdx: 3,
    mechanicIdx: 1,
    status: "execucao",
    complaint: "Freios com barulho e vibração no volante",
    diagnosis: "Discos empenados e pastilhas no limite de segurança. Eixo dianteiro em montagem.",
    items: [["pastilhas_mo", 1], ["discos_mo", 1], ["pastilha", 1], ["disco", 1], ["fluido", 1]],
    openedAt: at(2, 9),
    promisedAt: at(0, 17),
    discount: 5000,
    quoteId: qFreio,
  });

  addOrderSql({
    vehicleIdx: 4,
    mechanicIdx: 2,
    status: "execucao",
    complaint: "Ar-condicionado sem gelar e com odor",
    diagnosis: "Higienização interna realizada, realizando recarga de gás refrigerante.",
    items: combos[4].items,
    openedAt: at(2, 10),
    promisedAt: at(1, 17), // atrasada propositalmente para o card de atrasos
  });

  addOrderSql({
    vehicleIdx: 5,
    mechanicIdx: 3,
    status: "pronto",
    complaint: "Troca de óleo e filtros",
    diagnosis: "Serviço finalizado, aguardando retirada do cliente.",
    items: combos[1].items.concat([["filtro_ar", 1]]),
    openedAt: at(1, 8),
    promisedAt: at(0, 17),
    readyAt: at(0, 9),
    deductStock: true,
  });

  addOrderSql({
    vehicleIdx: 9,
    mechanicIdx: 1,
    status: "pronto",
    complaint: "Barulho na suspensão dianteira",
    diagnosis: "Amortecedores trocados e alinhamento concluído.",
    items: combos[7].items,
    openedAt: at(3, 9),
    promisedAt: at(1, 17),
    readyAt: at(1, 15),
    deductStock: true,
    payments: [{ amount: 30000, method: "pix", paidAt: at(3, 11) }],
  });

  // 10. Orçamentos em Aberto (para os cards do Dashboard)
  console.log('📋 Gerando orçamentos abertos...');
  addQuoteSql({
    vehicleIdx: 13,
    status: "rascunho",
    complaint: "Revisão preventiva dos 60.000 km",
    items: [["revisao_10k", 1], ["oleo", 4], ["filtro_oleo", 1], ["filtro_ar", 1], ["filtro_cabine", 1]],
    createdAt: at(0, 9),
    validUntil: at(-7, 12),
  });

  addQuoteSql({
    vehicleIdx: 11,
    status: "enviado",
    complaint: "Manutenção preventiva da frota — Fiorino",
    items: [["revisao_40k", 1], ["oleo", 4], ["filtro_oleo", 1], ["filtro_ar", 1], ["pastilha", 1], ["pastilhas_mo", 1]],
    createdAt: at(2, 14),
    validUntil: at(-5, 12),
    sentAt: at(2, 15),
    discount: 10000,
  });

  addQuoteSql({
    vehicleIdx: 14,
    status: "enviado",
    complaint: "Ar-condicionado com cheiro forte e pouco gelo",
    items: [["higienizacao", 1], ["filtro_cabine", 1], ["carga_gas", 1], ["gas", 1]],
    createdAt: at(3, 11),
    validUntil: at(-1, 12),
    sentAt: at(3, 12),
  });

  addQuoteSql({
    vehicleIdx: 12,
    status: "enviado",
    complaint: "Barulho na suspensão traseira",
    items: [["amortecedor_mo", 1], ["amortecedor", 2], ["alinhamento", 1]],
    createdAt: at(10, 10),
    validUntil: at(2, 12), // expirado
    sentAt: at(10, 11),
  });

  addQuoteSql({
    vehicleIdx: 8,
    status: "aprovado",
    complaint: "Carro não pega pela manhã — bateria e alternador",
    items: [["diagnostico", 1], ["troca_bateria", 1], ["bateria", 1]],
    createdAt: at(2, 10),
    validUntil: at(-5, 12),
    sentAt: at(2, 11),
    approvedAt: at(1, 16),
  });

  addQuoteSql({
    vehicleIdx: 2,
    status: "aprovado",
    complaint: "Revisão geral e troca de velas",
    items: [["revisao_10k", 1], ["vela", 4], ["filtro_comb", 1], ["oleo", 4], ["filtro_oleo", 1]],
    createdAt: at(3, 15),
    validUntil: at(-4, 12),
    sentAt: at(3, 16),
    approvedAt: at(2, 9),
  });

  console.log('📦 Enviando ordens e orçamentos finais...');
  for (let i = 0; i < stmts.length; i += 80) {
    const chunk = stmts.slice(i, i + 80).join('\n');
    await executeD1(chunk);
  }

  console.log('🎉 Seed completo concluído com 100% de sucesso no Cloudflare D1!');
}

runSeed().catch((err) => {
  console.error('Falha no seed:', err);
  process.exit(1);
});
