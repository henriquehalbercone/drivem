"use server";

import { redirect } from "next/navigation";
import { loginUser, logoutUser, registerWorkshop } from "@/lib/auth";
import { refreshAll, type ActionResult } from "@/lib/server-utils";

export async function loginAction(input: {
  email: string;
  password: string;
}): Promise<ActionResult<{ user: { id: string | number; name: string; email: string } }>> {
  const res = await loginUser(input.email, input.password);
  if (!res.ok) {
    return res;
  }
  refreshAll();
  return res;
}

export async function registerAction(input: {
  workshopName: string;
  userName: string;
  email: string;
  password: string;
  phone?: string;
}): Promise<ActionResult<{ user: { id: string | number; name: string; email: string } }>> {
  const res = await registerWorkshop(input);
  if (!res.ok) {
    return res;
  }
  refreshAll();
  return { ok: true, user: res.user };
}

export async function logoutAction(): Promise<void> {
  await logoutUser();
  refreshAll();
  redirect("/login");
}

