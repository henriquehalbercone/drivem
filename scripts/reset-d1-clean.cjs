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

async function main() {
  console.log('🧹 Executando limpeza operacional no Cloudflare D1...');

  // Deletar em ordem respeitando chaves estrangeiras
  const sql = `
    DELETE FROM work_order_attachments;
    DELETE FROM work_order_events;
    DELETE FROM work_order_items;
    DELETE FROM payments;
    DELETE FROM followups;
    DELETE FROM work_orders;
    DELETE FROM quote_items;
    DELETE FROM quotes;
    DELETE FROM vehicles;
    DELETE FROM customers;
    DELETE FROM sqlite_sequence WHERE name IN (
      'work_order_attachments',
      'work_order_events',
      'work_order_items',
      'payments',
      'followups',
      'work_orders',
      'quote_items',
      'quotes',
      'vehicles',
      'customers'
    );
  `;

  await executeD1(sql);
  console.log('✅ Dados fictícios operacionais removidos com sucesso!');
}

main().catch((err) => {
  console.error('❌ Falha ao limpar dados:', err);
  process.exit(1);
});
