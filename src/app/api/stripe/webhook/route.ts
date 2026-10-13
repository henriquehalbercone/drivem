import { eq } from "drizzle-orm";
import type Stripe from "stripe";
import { db } from "@/db";
import { workshops } from "@/db/schema";
import { getStripe, STRIPE_WEBHOOK_SECRET } from "@/lib/stripe";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const signature = request.headers.get("stripe-signature");
  if (!signature) {
    return new Response(JSON.stringify({ error: "Assinatura ausente" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const stripe = getStripe();
  const rawBody = await request.text();

  let event: Stripe.Event;
  try {
    event = await stripe.webhooks.constructEventAsync(
      rawBody,
      signature,
      STRIPE_WEBHOOK_SECRET
    );
  } catch (err) {
    console.error("[stripe-webhook] Erro ao validar webhook:", err);
    return new Response(
      JSON.stringify({
        error: "Webhook signature verification failed",
        details: err instanceof Error ? err.message : String(err),
      }),
      { status: 400, headers: { "Content-Type": "application/json" } }
    );
  }

  try {
    switch (event.type) {
      // 1. Checkout concluído
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        const customerId = session.customer as string;
        const subscriptionId = session.subscription as string;
        const workshopIdStr = session.metadata?.workshopId;

        if (workshopIdStr) {
          const workshopId = parseInt(workshopIdStr, 10);
          await db
            .update(workshops)
            .set({
              stripeCustomerId: customerId,
              stripeSubscriptionId: subscriptionId,
              subscriptionStatus: "active",
            })
            .where(eq(workshops.id, workshopId));
        } else if (customerId) {
          await db
            .update(workshops)
            .set({
              stripeSubscriptionId: subscriptionId,
              subscriptionStatus: "active",
            })
            .where(eq(workshops.stripeCustomerId, customerId));
        }
        break;
      }

      // 2. Assinatura criada ou atualizada
      case "customer.subscription.created":
      case "customer.subscription.updated": {
        const sub = event.data.object as Stripe.Subscription;
        const customerId = sub.customer as string;
        const status = sub.status; // trialing, active, past_due, canceled, unpaid
        const trialEnd = sub.trial_end ? new Date(sub.trial_end * 1000) : null;
        const rawPeriodEnd = (sub as any).current_period_end ?? (sub as any).items?.data?.[0]?.current_period_end;
        const periodEnd = rawPeriodEnd
          ? new Date(Number(rawPeriodEnd) * 1000)
          : null;

        await db
          .update(workshops)
          .set({
            stripeSubscriptionId: sub.id,
            subscriptionStatus: status as "trialing" | "active" | "past_due" | "canceled" | "unpaid",
            trialEndsAt: trialEnd,
            currentPeriodEnd: periodEnd,
          })
          .where(eq(workshops.stripeCustomerId, customerId));
        break;
      }

      // 3. Assinatura cancelada
      case "customer.subscription.deleted": {
        const sub = event.data.object as Stripe.Subscription;
        const customerId = sub.customer as string;

        await db
          .update(workshops)
          .set({
            subscriptionStatus: "canceled",
          })
          .where(eq(workshops.stripeCustomerId, customerId));
        break;
      }

      // 4. Pagamento aprovado
      case "invoice.paid": {
        const invoice = event.data.object as Stripe.Invoice;
        const customerId = invoice.customer as string;
        if (customerId) {
          await db
            .update(workshops)
            .set({
              subscriptionStatus: "active",
            })
            .where(eq(workshops.stripeCustomerId, customerId));
        }
        break;
      }

      // 5. Falha no pagamento da fatura
      case "invoice.payment_failed": {
        const invoice = event.data.object as Stripe.Invoice;
        const customerId = invoice.customer as string;
        if (customerId) {
          await db
            .update(workshops)
            .set({
              subscriptionStatus: "past_due",
            })
            .where(eq(workshops.stripeCustomerId, customerId));
        }
        break;
      }

      default:
        // Outros eventos recebidos com sucesso
        break;
    }

    return new Response(JSON.stringify({ received: true }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("[stripe-webhook] Erro ao processar evento:", err);
    return new Response(JSON.stringify({ error: "Erro interno no webhook" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}
