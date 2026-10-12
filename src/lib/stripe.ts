import Stripe from "stripe";

// Instância singleton do Stripe adaptada com FetchHttpClient para Cloudflare Workers / Edge
export function getStripe(): Stripe {
  const secretKey =
    process.env.STRIPE_SECRET_KEY ||
    "rk_test_51UPnRTJLv3Xrwo2RmvrIizNzJeGiwBSMHPRcBvsD1izmP0v7z7HGMPWFoYVer13QoGiANs5Gy8EkTzXnKzSFY5FE00wdfnIH3I";

  return new Stripe(secretKey, {
    apiVersion: "2024-12-18.acacia",
    httpClient: Stripe.createFetchHttpClient(),
  });
}

export const STRIPE_PRICE_ID_MONTHLY =
  process.env.STRIPE_PRICE_ID || "price_1UPnuQJLv3Xrwo2RFP4tXOEt";

export const STRIPE_WEBHOOK_SECRET =
  process.env.STRIPE_WEBHOOK_SECRET || "whsec_UvMBQszMItWu0EDMJLUTqvzJThfdZxeh";
