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

export async function registerWorkshop(input: {
  workshopName: string;
  userName: string;
  email: string;
  password: string;
  phone?: string;
}): Promise<ActionResult<{ user: { id: number; name: string; email: string }; workshop: { id: number; name: string } }>> {
  try {
    const cleanWorkshop = String(input.workshopName ?? "").trim();
    const cleanUserName = String(input.userName ?? "").trim();
    const cleanEmail = String(input.email ?? "").trim().toLowerCase();
    const cleanPassword = String(input.password ?? "");
    const cleanPhone = String(input.phone ?? "").trim();

    if (!cleanWorkshop || cleanWorkshop.length < 2) {
      return fail("Informe o nome da sua oficina mecânica.");
    }
    if (!cleanUserName || cleanUserName.length < 2) {
      return fail("Informe seu nome completo como responsável.");
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return fail("Informe um e-mail válido para acessar a plataforma.");
    }
    if (cleanPassword.length < 6) {
      return fail("Sua senha deve ter no mínimo 6 caracteres.");
    }

    // Verifica se já existe um usuário cadastrado com este e-mail
    const [existingUser] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, cleanEmail))
      .limit(1);

    if (existingUser) {
      return fail("Já existe uma conta cadastrada com este e-mail. Faça login ou use outro e-mail.");
    }

    // Gera slug amigável único para a oficina
    const baseSlug = cleanWorkshop
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "oficina";
    const slug = `${baseSlug}-${Math.random().toString(36).substring(2, 6)}`;

    const passwordHash = hashPassword(cleanPassword);

    // Criação atômica da oficina, usuário admin, settings e catálogo inicial
    const result = await db.transaction(async (tx) => {
      // 1. Cria a oficina (tenant)
      const [newWorkshop] = await tx
        .insert(workshops)
        .values({
          name: cleanWorkshop,
          legalName: cleanWorkshop,
          document: "",
          phone: cleanPhone || "(11) 99999-9999",
          email: cleanEmail,
          slug,
        })
        .returning();

      // 2. Cria o usuário administrador vinculado à nova oficina
      const [newUser] = await tx
        .insert(users)
        .values({
          workshopId: newWorkshop.id,
          name: cleanUserName,
          email: cleanEmail,
          passwordHash,
          role: "admin",
          active: true,
        })
        .returning();

      // 3. Cria as configurações comerciais iniciais da oficina
      await tx.insert(workshopSettings).values({
        workshopId: newWorkshop.id,
        name: cleanWorkshop,
        legalName: cleanWorkshop,
        phone: cleanPhone || "(11) 99999-9999",
        whatsapp: cleanPhone || "(11) 99999-9999",
        email: cleanEmail,
        technician: `${cleanUserName} — Responsável Técnico`,
      });

      // 4. Cadastra serviços essenciais no catálogo para facilitar o início sem complicação
      await tx.insert(catalogItems).values([
        {
          workshopId: newWorkshop.id,
          type: "servico",
          name: "Troca de Óleo e Filtros",
          sku: "SRV-OLEO",
          unit: "srv",
          price: 9000, // R$ 90,00
          cost: 0,
          currentStock: 0,
          minStock: 0,
        },
        {
          workshopId: newWorkshop.id,
          type: "servico",
          name: "Alinhamento 3D e Balanceamento",
          sku: "SRV-ALIN",
          unit: "srv",
          price: 14000, // R$ 140,00
          cost: 0,
          currentStock: 0,
          minStock: 0,
        },
        {
          workshopId: newWorkshop.id,
          type: "servico",
          name: "Revisão Preventiva Geral (Check-up)",
          sku: "SRV-REV",
          unit: "srv",
          price: 25000, // R$ 250,00
          cost: 0,
          currentStock: 0,
          minStock: 0,
        },
        {
          workshopId: newWorkshop.id,
          type: "servico",
          name: "Diagnóstico Computadorizado (Scanner)",
          sku: "SRV-SCAN",
          unit: "srv",
          price: 12000, // R$ 120,00
          cost: 0,
          currentStock: 0,
          minStock: 0,
        },
      ]);

      return {
        user: { id: newUser.id, name: newUser.name, email: newUser.email },
        workshop: { id: newWorkshop.id, name: newWorkshop.name },
      };
    });

    // Cria a sessão com cookie de autenticação imediato
    await createSession(result.user.id, result.workshop.id);

    return {
      ok: true,
      user: result.user,
      workshop: result.workshop,
    };
  } catch (err) {
    console.error("[mecora] Erro ao cadastrar oficina e usuário:", err);
    return fail("Não foi possível concluir o cadastro da oficina. Verifique os dados e tente novamente.");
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

