import { eq } from "drizzle-orm";
import { db } from "@/db";
import { workshops } from "@/db/schema";
import { getSession } from "@/lib/auth";
import { getStripe } from "@/lib/stripe";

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

  if (!currentWorkshop?.stripeCustomerId) {
    // Se ainda não tem cliente na Stripe, redireciona para o checkout
    const url = new URL(request.url);
    const checkoutUrl = `${url.origin}/api/stripe/checkout`;
    return Response.redirect(checkoutUrl, 303);
  }

  const stripe = getStripe();
  const url = new URL(request.url);
  const baseUrl =
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ||
    `${url.protocol}//${url.host}`;

  try {
    const portalSession = await stripe.billingPortal.sessions.create({
      customer: currentWorkshop.stripeCustomerId,
      return_url: `${baseUrl}/configuracoes`,
    });

    return Response.redirect(portalSession.url, 303);
  } catch (err) {
    console.error("[stripe-portal] Erro ao abrir portal do cliente:", err);
    return Response.redirect(`${baseUrl}/configuracoes?stripe=portal_error`, 303);
  }
}
