"use server";

import { eq } from "drizzle-orm";
import { db } from "@/db";
import { workshops } from "@/db/schema";
import { getSession } from "@/lib/auth";

export type SubscriptionDetails = {
  status: "trialing" | "active" | "past_due" | "canceled" | "unpaid";
  hasSubscription: boolean;
  trialEndsAt: string | null;
  currentPeriodEnd: string | null;
  planName: string;
  planPriceBrl: string;
};

export async function getWorkshopSubscriptionAction(): Promise<SubscriptionDetails> {
  const session = await getSession();
  const workshopId = session?.workshop.id ?? 1;

  const [currentWorkshop] = await db
    .select({
      subscriptionStatus: workshops.subscriptionStatus,
      stripeSubscriptionId: workshops.stripeSubscriptionId,
      trialEndsAt: workshops.trialEndsAt,
      currentPeriodEnd: workshops.currentPeriodEnd,
      createdAt: workshops.createdAt,
    })
    .from(workshops)
    .where(eq(workshops.id, workshopId))
    .limit(1);

  const status = currentWorkshop?.subscriptionStatus || "trialing";
  const hasSubscription = Boolean(currentWorkshop?.stripeSubscriptionId);

  // Se for trialing sem data de término, calcula 30 dias a partir da criação
  let trialEndsAtFormatted: string | null = null;
  if (status === "trialing") {
    const trialDate =
      currentWorkshop?.trialEndsAt ||
      (currentWorkshop?.createdAt
        ? new Date(new Date(currentWorkshop.createdAt).getTime() + 30 * 24 * 60 * 60 * 1000)
        : null);

    if (trialDate) {
      trialEndsAtFormatted = new Date(trialDate).toLocaleDateString("pt-BR");
    }
  }

  const periodEndFormatted = currentWorkshop?.currentPeriodEnd
    ? new Date(currentWorkshop.currentPeriodEnd).toLocaleDateString("pt-BR")
    : null;

  return {
    status,
    hasSubscription,
    trialEndsAt: trialEndsAtFormatted,
    currentPeriodEnd: periodEndFormatted,
    planName: "Drivem Pro — Acesso Completo",
    planPriceBrl: "R$ 79,90 / mês",
  };
}
