import { drizzle } from "drizzle-orm/d1";
import type { D1Database, D1PreparedStatement, D1Result, D1ExecResult } from "@cloudflare/workers-types";
import * as schema from "./schema";

export interface D1HttpClientOptions {
  accountId: string;
  token: string;
  databaseId: string;
}

/**
 * Cria um cliente compatível com a interface D1Database da Cloudflare
 * que envia comandos via REST API quando executado fora do runtime da Cloudflare (ex: Next.js dev server no Node.js).
 */
export function createD1HttpClient(options: D1HttpClientOptions): D1Database {
  const { accountId, token, databaseId } = options;
  const baseUrl = `https://api.cloudflare.com/client/v4/accounts/${accountId}/d1/database/${databaseId}/query`;

  const client = {
    prepare(query: string): D1PreparedStatement {
      let boundParams: unknown[] = [];
      const stmt: D1PreparedStatement = {
        bind(...values: unknown[]) {
          boundParams = values;
          return stmt;
        },
        async all<T = Record<string, unknown>>() {
          const res = await fetch(baseUrl, {
            method: "POST",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ sql: query, params: boundParams }),
          });
          const data = await res.json();
          if (!data.success) {
            const msg = data.errors?.[0]?.message || "Erro na consulta ao Cloudflare D1";
            console.error("[mecora-d1] Erro na query:", query, boundParams, msg);
            throw new Error(msg);
          }
          const results = (data.result?.[0]?.results || []) as T[];
          return {
            results,
            success: true,
            meta: data.result?.[0]?.meta || {},
          } as D1Result<T>;
        },
        async run<T = Record<string, unknown>>() {
          return stmt.all<T>();
        },
        async first<T = Record<string, unknown>>(colName?: string) {
          const { results } = await stmt.all<T>();
          if (!results.length) return null;
          if (colName && typeof results[0] === "object" && results[0] !== null) {
            return (results[0] as Record<string, unknown>)[colName] as T;
          }
          return results[0];
        },
        async raw<T = unknown[]>() {
          const rawUrl = `https://api.cloudflare.com/client/v4/accounts/${accountId}/d1/database/${databaseId}/raw`;
          const res = await fetch(rawUrl, {
            method: "POST",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ sql: query, params: boundParams }),
          });
          const data = await res.json();
          if (!data.success) {
            const msg = data.errors?.[0]?.message || "Erro na consulta raw ao Cloudflare D1";
            console.error("[mecora-d1] Erro na query raw:", query, boundParams, msg);
            throw new Error(msg);
          }
          const rawResult = data.result?.[0]?.results;
          return (rawResult?.rows || []) as T[];
        },
      } as unknown as D1PreparedStatement;
      return stmt;
    },
    async batch<T = unknown>(statements: D1PreparedStatement[]): Promise<D1Result<T>[]> {
      const results: D1Result<T>[] = [];
      for (const stmt of statements) {
        results.push(await stmt.all<T>());
      }
      return results;
    },
    async exec(query: string): Promise<D1ExecResult> {
      const res = await fetch(baseUrl, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ sql: query }),
      });
      const data = await res.json();
      return {
        count: data.result?.[0]?.results?.length || 0,
        duration: data.result?.[0]?.meta?.duration || 0,
      };
    },
    async dump(): Promise<ArrayBuffer> {
      throw new Error("D1 dump não implementado no cliente HTTP.");
    },
  };

  return client as unknown as D1Database;
}

let cachedEdgeDb: ReturnType<typeof drizzle> | null = null;
let cachedHttpDb: ReturnType<typeof drizzle> | null = null;

export function getD1DatabaseInstance(): ReturnType<typeof drizzle> {
  // 1. Em ambiente nativo Cloudflare Workers (vinext / workerd)
  try {
    const mod = "cloudflare:workers";
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const req = typeof __non_webpack_require__ !== "undefined" ? __non_webpack_require__ : typeof require === "function" ? require : null;
    if (req) {
      const { env } = req(mod);
      if (env?.DB) {
        if (!cachedEdgeDb) cachedEdgeDb = drizzle(env.DB, { schema });
        return cachedEdgeDb;
      }
    }
  } catch {
    // Não executando no workerd ou em dev Node.js
  }

  // 2. Tentar globalThis.env.DB
  const globalEnv = (globalThis as unknown as { env?: { DB?: D1Database } })?.env;
  if (globalEnv?.DB) {
    if (!cachedEdgeDb) cachedEdgeDb = drizzle(globalEnv.DB, { schema });
    return cachedEdgeDb;
  }

  // 3. Fallback via HTTP API usando credenciais da Cloudflare no .env.local
  if (!cachedHttpDb) {
    const accountId = process.env.CLOUDFLARE_ACCOUNT_ID?.trim() || "5d975385debe45d2c3b68cc1893c43cf";
    const token = process.env.CLOUDFLARE_API_TOKEN?.trim() || "cfat_Oamu7oMfxdcJzOpmFph8HQJnPmiQJwDXTr3ZhsZo8c337ada";
    const databaseId = process.env.CLOUDFLARE_D1_DATABASE_ID?.trim() || "37f22e23-a951-4a8c-b528-c4bce6380159";

    const httpClient = createD1HttpClient({ accountId, token, databaseId });
    cachedHttpDb = drizzle(httpClient, { schema });
  }

  return cachedHttpDb;
}


