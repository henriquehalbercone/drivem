import { drizzle as drizzlePg, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import { Pool } from "pg";
import { PGlite } from "@electric-sql/pglite";
import path from "path";

const databaseUrl = process.env.DATABASE_URL;

const globalForDb = globalThis as typeof globalThis & {
  __mecoraPool?: Pool;
  __mecoraPglite?: PGlite;
  __mecoraDb?: NodePgDatabase;
};

function getDbInstance(): NodePgDatabase {
  if (databaseUrl) {
    const isLocal =
      databaseUrl.includes("localhost") ||
      databaseUrl.includes("127.0.0.1") ||
      databaseUrl.includes("::1");
    const pool =
      globalForDb.__mecoraPool ??
      new Pool({
        connectionString: databaseUrl,
        ssl: isLocal ? false : { rejectUnauthorized: false },
        max: 10,
        idleTimeoutMillis: 30000,
        connectionTimeoutMillis: 10000,
      });
    if (process.env.NODE_ENV !== "production") {
      globalForDb.__mecoraPool = pool;
    }
    return drizzlePg(pool);
  }

  // Fallback para PostgreSQL embutido (PGlite) com persistência local em disco
  // Em ambientes serverless (Vercel/Lambda), utiliza /tmp para evitar erro de filesystem somente-leitura
  const isServerless = !!(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
  const dbPath = isServerless
    ? path.join("/tmp", ".mecora_data")
    : path.resolve(process.cwd(), ".mecora_data");
  const pglite =
    globalForDb.__mecoraPglite ??
    new PGlite(dbPath);

  if (process.env.NODE_ENV !== "production") {
    globalForDb.__mecoraPglite = pglite;
  }
  return drizzlePglite(pglite) as unknown as NodePgDatabase;
}

export const db = (globalForDb.__mecoraDb ??= getDbInstance());
