/**
 * No Cloudflare D1, o banco de dados é persistente e gerenciado na borda.
 * A estrutura das tabelas e os dados iniciais foram criados e populados diretamente no D1.
 */
export async function ensureSeed(): Promise<void> {
  return Promise.resolve();
}
