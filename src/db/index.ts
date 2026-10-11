import { getD1DatabaseInstance } from "./d1-client";

/**
 * Proxy dinâmico para o Drizzle ORM conectado ao Cloudflare D1 (mecora-db).
 * Garante que em cada requisição no Cloudflare Worker ou localmente,
 * o binding nativo ou HTTP client correto seja invocado transparentemente.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const db: any = new Proxy(
  {},
  {
    get(_target, prop) {
      if (prop === "transaction") {
        return async (callback: (tx: any) => Promise<any>) => {
          return callback(db);
        };
      }
      const instance = getD1DatabaseInstance();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const value = (instance as any)[prop];
      if (typeof value === "function") {
        return value.bind(instance);
      }
      return value;
    },
  }
);

