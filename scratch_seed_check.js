process.env.DATABASE_URL = 'postgresql://postgres.lgwzydhfeuzuzklhkspx:Henry74991010%40@aws-1-sa-east-1.pooler.supabase.com:6543/postgres';

const { Pool } = require('pg');

async function main() {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false }
  });

  console.log("Conectando ao Supabase...");
  const res = await pool.query('SELECT count(*) FROM customers');
  console.log("Contagem atual de customers:", res.rows[0].count);
  await pool.end();
}

main().catch(err => {
  console.error("Erro:", err);
  process.exit(1);
});
