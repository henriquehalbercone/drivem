import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { catalogItems, workshops, workshopSettings } from "@/db/schema";
import { auth } from "@/lib/auth-server";
import { fail, type ActionResult } from "@/lib/server-utils";

export type AuthContext = {
  user: {
    id: string;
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

export const getSession = cache(async (customHeaders?: Headers): Promise<AuthContext | null> => {
  try {
    const h = customHeaders ?? (await headers());
    const session = await auth.api.getSession({ headers: h });
    if (!session?.user) return null;

    const activeOrgId = session.session?.activeOrganizationId;

    let workshop: any = null;
    if (activeOrgId) {
      const [w] = await db
        .select()
        .from(workshops)
        .where(eq(workshops.organizationId, activeOrgId))
        .limit(1);
      workshop = w;
    }

    if (!workshop) {
      const [w] = await db
        .select()
        .from(workshops)
        .where(eq(workshops.email, session.user.email))
        .limit(1);
      workshop = w;
    }

    // Se o usuário ainda não tiver oficina criada, instancia o tenant dele
    if (!workshop) {
      const baseSlug = (session.user.name || "oficina")
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "") || "oficina";
      const slug = `${baseSlug}-${Math.random().toString(36).substring(2, 6)}`;

      const workshopTitle = session.user.name
        ? `Oficina de ${session.user.name}`
        : "Minha Oficina";

      const [created] = await db
        .insert(workshops)
        .values({
          organizationId: activeOrgId || null,
          name: workshopTitle,
          legalName: workshopTitle,
          document: "",
          phone: "(11) 99999-9999",
          email: session.user.email,
          slug,
        })
        .returning();

      workshop = created;

      if (!workshop) {
        return null;
      }

      await db.insert(workshopSettings).values({
        workshopId: workshop.id,
        name: workshop.name,
        legalName: workshop.legalName,
        document: "",
        stateRegistration: "",
        phone: workshop.phone,
        whatsapp: workshop.phone,
        email: workshop.email,
        website: "",
        pixKey: "",
        pixKeyType: "Pix",
        pixRecipient: "",
        street: "",
        number: "",
        complement: "",
        neighborhood: "",
        city: "",
        state: "",
        zipCode: "",
        technician: `${session.user.name || "Responsável"} — Consultor Técnico`,
      });
    }

    if (!workshop) {
      return null;
    }

    return {
      user: {
        id: session.user.id,
        name: session.user.name,
        email: session.user.email,
        role: "admin",
        workshopId: workshop.id,
      },
      workshop: {
        id: workshop.id,
        name: workshop.name,
        slug: workshop.slug,
      },
    };
  } catch (err) {
    console.error("[mecora] Erro ao recuperar sessão Better Auth:", err);
    return null;
  }
});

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
): Promise<ActionResult<{ user: { id: string; name: string; email: string } }>> {
  try {
    const cleanEmail = String(email ?? "").trim().toLowerCase();
    const cleanPass = String(pass ?? "");

    if (!cleanEmail || !cleanPass) {
      return fail("Informe seu e-mail e sua senha de acesso.");
    }

    const h = await headers();
    const res = await auth.api.signInEmail({
      body: {
        email: cleanEmail,
        password: cleanPass,
      },
      headers: h,
    });

    if (!res?.user) {
      return fail("E-mail ou senha incorretos.");
    }

    return {
      ok: true,
      user: {
        id: res.user.id,
        name: res.user.name,
        email: res.user.email,
      },
    };
  } catch (err: any) {
    console.error("[mecora] Erro ao autenticar via Better Auth:", err);
    const msg = err?.message || err?.statusText || "";
    if (
      msg.toLowerCase().includes("invalid") ||
      msg.toLowerCase().includes("not found") ||
      msg.toLowerCase().includes("credential") ||
      msg.toLowerCase().includes("password")
    ) {
      return fail("E-mail ou senha incorretos.");
    }
    return fail(msg || "Não foi possível realizar o login. Verifique os dados e tente novamente.");
  }
}

export async function registerWorkshop(input: {
  workshopName: string;
  userName: string;
  email: string;
  password: string;
  phone?: string;
}): Promise<ActionResult<{ user: { id: string; name: string; email: string }; workshop: { id: number; name: string } }>> {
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

    const h = await headers();

    // 1. Cria o usuário com Better Auth
    const signUpRes = await auth.api.signUpEmail({
      body: {
        name: cleanUserName,
        email: cleanEmail,
        password: cleanPassword,
      },
      headers: h,
    });

    if (!signUpRes?.user) {
      return fail("Não foi possível cadastrar seu usuário. Verifique se o e-mail já está em uso.");
    }

    // 2. Cria a Organização do Better Auth
    const baseSlug = cleanWorkshop
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "oficina";
    const slug = `${baseSlug}-${Math.random().toString(36).substring(2, 6)}`;

    let orgId: string | null = null;
    try {
      const org = await auth.api.createOrganization({
        body: {
          name: cleanWorkshop,
          slug,
          userId: signUpRes.user.id,
        },
        headers: h,
      });
      if (org?.id) {
        orgId = org.id;
        await auth.api.setActiveOrganization({
          body: {
            organizationId: org.id,
          },
          headers: h,
        });
      }
    } catch (orgErr) {
      console.warn("[mecora] Aviso ao criar organização no Better Auth:", orgErr);
    }

    // 3. Cria a Oficina no D1 vinculada à organização
    const [newWorkshop] = await db
      .insert(workshops)
      .values({
        organizationId: orgId,
        name: cleanWorkshop,
        legalName: cleanWorkshop,
        phone: cleanPhone || "(11) 99999-9999",
        email: cleanEmail,
        slug,
      })
      .returning();

    // 4. Configurações comerciais limpas
    await db.insert(workshopSettings).values({
      workshopId: newWorkshop.id,
      name: cleanWorkshop,
      legalName: cleanWorkshop,
      document: "",
      stateRegistration: "",
      phone: cleanPhone || "",
      whatsapp: cleanPhone || "",
      email: cleanEmail,
      website: "",
      pixKey: "",
      pixKeyType: "Pix",
      pixRecipient: "",
      street: "",
      number: "",
      complement: "",
      neighborhood: "",
      city: "",
      state: "",
      zipCode: "",
      technician: `${cleanUserName} — Responsável Técnico`,
    });

    // 5. Catálogo inicial de serviços essenciais
    await db.insert(catalogItems).values([
      {
        workshopId: newWorkshop.id,
        type: "servico",
        name: "Troca de Óleo e Filtros",
        sku: "SRV-OLEO",
        unit: "srv",
        price: 9000,
        cost: 0,
        stock: 0,
        minStock: 0,
      },
      {
        workshopId: newWorkshop.id,
        type: "servico",
        name: "Alinhamento 3D e Balanceamento",
        sku: "SRV-ALIN",
        unit: "srv",
        price: 14000,
        cost: 0,
        stock: 0,
        minStock: 0,
      },
      {
        workshopId: newWorkshop.id,
        type: "servico",
        name: "Revisão Preventiva Geral (Check-up)",
        sku: "SRV-REV",
        unit: "srv",
        price: 25000,
        cost: 0,
        stock: 0,
        minStock: 0,
      },
      {
        workshopId: newWorkshop.id,
        type: "servico",
        name: "Diagnóstico Computadorizado (Scanner)",
        sku: "SRV-SCAN",
        unit: "srv",
        price: 12000,
        cost: 0,
        stock: 0,
        minStock: 0,
      },
    ]);

    return {
      ok: true,
      user: {
        id: signUpRes.user.id,
        name: signUpRes.user.name,
        email: signUpRes.user.email,
      },
      workshop: {
        id: newWorkshop.id,
        name: newWorkshop.name,
      },
    };
  } catch (err: any) {
    console.error("[mecora] Erro ao cadastrar oficina e usuário:", err);
    const msg = err?.message || "";
    if (msg.includes("already exists") || msg.includes("unique")) {
      return fail("Já existe uma conta cadastrada com este e-mail. Faça login ou use outro e-mail.");
    }
    return fail("Não foi possível concluir o cadastro da oficina. Verifique os dados e tente novamente.");
  }
}

export async function logoutUser(): Promise<ActionResult> {
  try {
    const h = await headers();
    await auth.api.signOut({ headers: h });
    return { ok: true };
  } catch (err) {
    console.error("[mecora] Erro ao deslogar:", err);
    return fail("Não foi possível encerrar a sessão.");
  }
}
