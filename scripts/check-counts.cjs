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
  return data.result?.[0]?.results || [];
}

async function main() {
  const tables = [
    'workshops',
    'workshop_settings',
    'users',
    'sessions',
    'mechanics',
    'catalog_items',
    'customers',
    'vehicles',
    'quotes',
    'quote_items',
    'work_orders',
    'work_order_items',
    'work_order_events',
    'work_order_attachments',
    'payments',
    'followups'
  ];

  for (const t of tables) {
    const res = await executeD1(`SELECT COUNT(*) as cnt FROM ${t}`);
    console.log(`${t}: ${res[0]?.cnt} linhas`);
  }
}

main().catch(console.error);
