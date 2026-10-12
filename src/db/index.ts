import { drizzle as drizzlePg } from "drizzle-orm/node-postgres";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import { Pool } from "pg";
import { PGlite } from "@electric-sql/pglite";
import * as schema from "./schema";
import path from "path";

const databaseUrl =
  process.env.DATABASE_URL ||
  "postgresql://drivem_app.utnmxvloibblnjmpcerj:DrivemApp2026PostgresSecurePass99@aws-1-sa-east-1.pooler.supabase.com:5432/postgres";

const globalForDb = globalThis as typeof globalThis & {
  __drivemPool?: Pool;
  __drivemPglite?: PGlite;
  __drivemDb?: any;
};

function getDbInstance(): any {
  if (databaseUrl) {
    const isLocal =
      databaseUrl.includes("localhost") ||
      databaseUrl.includes("127.0.0.1") ||
      databaseUrl.includes("::1");
    const cleanUrl = databaseUrl.replace(/[?&]sslmode=[^&]+/, "").replace(/\?$/, "");
    const pool =
      globalForDb.__drivemPool ??
      new Pool({
        connectionString: cleanUrl,
        ssl: isLocal ? false : { rejectUnauthorized: false },
        max: 10,
        idleTimeoutMillis: 30000,
        connectionTimeoutMillis: 10000,
      });
    globalForDb.__drivemPool = pool;
    return drizzlePg(pool, { schema });
  }

  // Fallback para PostgreSQL embutido (PGlite) com persistência local
  const isServerless = !!(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
  const dbPath = isServerless
    ? path.join("/tmp", ".drivem_data")
    : path.resolve(process.cwd(), ".drivem_data");
  const pglite =
    globalForDb.__drivemPglite ??
    new PGlite(dbPath);

  globalForDb.__drivemPglite = pglite;
  return drizzlePglite(pglite, { schema });
}

export const db: any = (globalForDb.__drivemDb ??= getDbInstance());
