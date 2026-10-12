import { eq } from "drizzle-orm";
import { db } from "@/db";
import { workshops } from "@/db/schema";
import { getSession } from "@/lib/auth";
import { getStripe, STRIPE_PRICE_ID_MONTHLY } from "@/lib/stripe";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const session = await getSession(request.headers);
  if (!session?.workshop) {
    return new Response(JSON.stringify({ error: "Não autorizado" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  const workshopId = session.workshop.id;
  const [currentWorkshop] = await db
    .select()
    .from(workshops)
    .where(eq(workshops.id, workshopId))
    .limit(1);

  if (!currentWorkshop) {
    return new Response(JSON.stringify({ error: "Oficina não encontrada" }), {
      status: 404,
      headers: { "Content-Type": "application/json" },
    });
  }

  const stripe = getStripe();
  const url = new URL(request.url);
  const baseUrl =
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ||
    `${url.protocol}//${url.host}`;

  let customerId = currentWorkshop.stripeCustomerId;

  // Cria o cliente na Stripe caso ainda não exista
  if (!customerId) {
    const customer = await stripe.customers.create({
      name: currentWorkshop.name,
      email: currentWorkshop.email || session.user.email,
      metadata: {
        workshopId: String(currentWorkshop.id),
      },
    });
    customerId = customer.id;

    await db
      .update(workshops)
      .set({ stripeCustomerId: customerId })
      .where(eq(workshops.id, workshopId));
  }

  // Cria a Checkout Session
  const checkoutSession = await stripe.checkout.sessions.create({
    customer: customerId,
    mode: "subscription",
    line_items: [
      {
        price: STRIPE_PRICE_ID_MONTHLY,
        quantity: 1,
      },
    ],
    subscription_data: {
      trial_period_days: currentWorkshop.stripeSubscriptionId ? undefined : 30,
      metadata: {
        workshopId: String(currentWorkshop.id),
      },
    },
    success_url: `${baseUrl}/configuracoes?stripe=success`,
    cancel_url: `${baseUrl}/configuracoes?stripe=canceled`,
    metadata: {
      workshopId: String(currentWorkshop.id),
    },
  });

  if (checkoutSession.url) {
    return Response.redirect(checkoutSession.url, 303);
  }

  return new Response(JSON.stringify({ error: "Não foi possível gerar a sessão de checkout" }), {
    status: 500,
    headers: { "Content-Type": "application/json" },
  });
}
