"use server";

import { redirect } from "next/navigation";
import { loginUser, logoutUser } from "@/lib/auth";
import { fail, refreshAll, type ActionResult } from "@/lib/server-utils";

export async function loginAction(input: {
  email: string;
  password: string;
}): Promise<ActionResult<{ user: { id: number; name: string; email: string } }>> {
  const res = await loginUser(input.email, input.password);
  if (!res.ok) {
    return res;
  }
  refreshAll();
  return res;
}

export async function quickDemoLoginAction(): Promise<ActionResult> {
  let res = await loginUser("demo@oficinacentral.com.br", "mecora123");
  if (!res.ok) {
    res = await loginUser("admin@oficina.com.br", "admin123");
  }
  if (!res.ok) {
    return fail("Conta de demonstração não encontrada no banco. Recarregue o seed.");
  }
  refreshAll();
  return { ok: true };
}

export async function logoutAction(): Promise<void> {
  await logoutUser();
  refreshAll();
  redirect("/login");
}
