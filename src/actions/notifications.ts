"use server";

import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { notifications } from "@/db/schema";
import { getSession } from "@/lib/auth";
import { fail, type ActionResult } from "@/lib/server-utils";

export type NotificationItem = {
  id: number;
  title: string;
  description: string;
  link: string;
  type: string;
  read: boolean;
  createdAt: string;
};

export async function getNotificationsAction(): Promise<
  ActionResult<{ items: NotificationItem[]; unreadCount: number }>
> {
  try {
    const session = await getSession();
    const workshopId = session?.workshop.id;
    if (!workshopId) {
      return { ok: true, items: [], unreadCount: 0 };
    }

    const rows = await db
      .select({
        id: notifications.id,
        title: notifications.title,
        description: notifications.description,
        link: notifications.link,
        type: notifications.type,
        read: notifications.read,
        createdAt: notifications.createdAt,
      })
      .from(notifications)
      .where(eq(notifications.workshopId, workshopId))
      .orderBy(desc(notifications.createdAt))
      .limit(30);

    const items: NotificationItem[] = rows.map((r) => ({
      id: r.id,
      title: r.title,
      description: r.description,
      link: r.link,
      type: r.type,
      read: Boolean(r.read),
      createdAt: r.createdAt instanceof Date ? r.createdAt.toISOString() : new Date(r.createdAt).toISOString(),
    }));

    const unreadCount = items.filter((i) => !i.read).length;

    return {
      ok: true,
      items,
      unreadCount,
    };
  } catch (error) {
    console.error("[mecora] Erro ao buscar notificações:", error);
    return fail("Erro ao carregar notificações.");
  }
}

export async function markNotificationReadAction(id: number): Promise<ActionResult> {
  try {
    const session = await getSession();
    const workshopId = session?.workshop.id;
    if (!workshopId) return fail("Sessão não encontrada.");

    await db
      .update(notifications)
      .set({ read: true })
      .where(and(eq(notifications.id, id), eq(notifications.workshopId, workshopId)));

    return { ok: true };
  } catch (error) {
    console.error("[mecora] Erro ao marcar notificação como lida:", error);
    return fail("Não foi possível atualizar a notificação.");
  }
}

export async function markAllNotificationsReadAction(): Promise<ActionResult> {
  try {
    const session = await getSession();
    const workshopId = session?.workshop.id;
    if (!workshopId) return fail("Sessão não encontrada.");

    await db
      .update(notifications)
      .set({ read: true })
      .where(eq(notifications.workshopId, workshopId));

    return { ok: true };
  } catch (error) {
    console.error("[mecora] Erro ao marcar todas as notificações como lidas:", error);
    return fail("Não foi possível atualizar as notificações.");
  }
}
