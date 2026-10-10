import crypto from "crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { and, eq, gt } from "drizzle-orm";
import { db } from "@/db";
import { sessions, users, workshops } from "@/db/schema";
import { fail, type ActionResult } from "@/lib/server-utils";
import { SESSION_COOKIE_NAME, SESSION_MAX_AGE_SECONDS } from "@/lib/auth-constants";

export { SESSION_COOKIE_NAME, SESSION_MAX_AGE_SECONDS };
const SESSION_TTL_DAYS = 30;

/* ------------------------------- Criptografia ------------------------------ */

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, combinedHash: string): boolean {
  try {
    const [salt, key] = combinedHash.split(":");
    if (!salt || !key) return false;
    const keyBuffer = Buffer.from(key, "hex");
    const derivedKey = crypto.scryptSync(password, salt, 64);
    return crypto.timingSafeEqual(keyBuffer, derivedKey);
  } catch {
    return false;
  }
}

/* --------------------------------- Sessões --------------------------------- */

export async function createSession(userId: number, workshopId: number): Promise<string> {
  const token = crypto.randomUUID();
  const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 24 * 60 * 60 * 1000);

  await db.insert(sessions).values({
    token,
    userId,
    workshopId,
    expiresAt,
  });

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_DAYS * 24 * 60 * 60,
  });

  return token;
}

export type AuthContext = {
  user: {
    id: number;
    name: string;
    email: string;
    role: string;
    workshopId: number;
  };
  workshop: {
    id: number;
    name: string;
    slug: string;
  };
};

export async function getSession(): Promise<AuthContext | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!token) return null;

    const [row] = await db
      .select({
        userId: users.id,
        userName: users.name,
        userEmail: users.email,
        userRole: users.role,
        userActive: users.active,
        workshopId: workshops.id,
        workshopName: workshops.name,
        workshopSlug: workshops.slug,
        expiresAt: sessions.expiresAt,
      })
      .from(sessions)
      .innerJoin(users, eq(sessions.userId, users.id))
      .innerJoin(workshops, eq(sessions.workshopId, workshops.id))
      .where(and(eq(sessions.token, token), gt(sessions.expiresAt, new Date())))
      .limit(1);

    if (!row || !row.userActive) {
      return null;
    }

    return {
      user: {
        id: row.userId,
        name: row.userName,
        email: row.userEmail,
        role: row.userRole,
        workshopId: row.workshopId,
      },
      workshop: {
        id: row.workshopId,
        name: row.workshopName,
        slug: row.workshopSlug,
      },
    };
  } catch (err) {
    console.error("[mecora] Erro ao recuperar sessão:", err);
    return null;
  }
}

export async function requireAuth(): Promise<AuthContext> {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }
  return session;
}

export async function loginUser(
  email: string,
  pass: string,
): Promise<ActionResult<{ user: { id: number; name: string; email: string } }>> {
  try {
    const cleanEmail = String(email ?? "").trim().toLowerCase();
    const cleanPass = String(pass ?? "");

    if (!cleanEmail || !cleanPass) {
      return fail("Informe seu e-mail e sua senha de acesso.");
    }

    const [u] = await db
      .select()
      .from(users)
      .where(eq(users.email, cleanEmail))
      .limit(1);

    if (!u || !u.active) {
      return fail("E-mail ou senha incorretos.");
    }

    const valid = verifyPassword(cleanPass, u.passwordHash);
    if (!valid) {
      return fail("E-mail ou senha incorretos.");
    }

    await createSession(u.id, u.workshopId);

    return {
      ok: true,
      user: {
        id: u.id,
        name: u.name,
        email: u.email,
      },
    };
  } catch (err) {
    console.error("[mecora] Erro ao autenticar:", err);
    return fail("Ocorreu um erro ao processar o login. Tente novamente.");
  }
}

export async function logoutUser(): Promise<ActionResult> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (token) {
      await db.delete(sessions).where(eq(sessions.token, token));
      cookieStore.delete(SESSION_COOKIE_NAME);
    }
    return { ok: true };
  } catch (err) {
    console.error("[mecora] Erro ao encerrar sessão:", err);
    return fail("Não foi possível encerrar a sessão.");
  }
}
