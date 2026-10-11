import { getD1DatabaseInstance } from "./d1-client";

/**
 * Instância principal do banco de dados Drizzle ORM conectada ao Cloudflare D1 (mecora-db).
 * Funciona tanto no Edge Runtime da Cloudflare (binding nativo env.DB)
 * quanto no ambiente de desenvolvimento local Node.js (via REST API autenticada).
 */
export const db = getD1DatabaseInstance();
