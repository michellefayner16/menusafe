import { appOrigin } from "@/lib/app-origin";
import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import Stripe from "stripe";

export const runtime = "nodejs";

function getStripe() {
  const key = process.env.STRIPE_SECRET_KEY?.trim();
  if (!key) return null;
  return new Stripe(key);
}

/**
 * Body: { plan: "week" | "month" } — maps to STRIPE_PRICE_PRO_WEEKLY / STRIPE_PRICE_PRO_MONTHLY
 * Or: { priceId: "price_..." } — use a Stripe Price ID directly (must be a recurring price you created).
 */
export async function POST(request: Request) {
  const stripe = getStripe();
  if (!stripe) {
    return NextResponse.json({ error: "Stripe is not configured (STRIPE_SECRET_KEY)." }, { status: 500 });
  }

  const priceWeekly = process.env.STRIPE_PRICE_PRO_WEEKLY?.trim();
  const priceMonthly = process.env.STRIPE_PRICE_PRO_MONTHLY?.trim();

  let body: { plan?: string; priceId?: string };
  try {
    body = (await request.json()) as { plan?: string; priceId?: string };
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  let priceId: string | undefined;
  if (body.priceId && typeof body.priceId === "string" && body.priceId.startsWith("price_")) {
    priceId = body.priceId;
  } else {
    const plan = body.plan === "week" ? "week" : body.plan === "month" ? "month" : null;
    if (!plan) {
      return NextResponse.json(
        { error: 'Send { plan: "week" | "month" } or { priceId: "price_..." }.' },
        { status: 400 },
      );
    }
    priceId = plan === "week" ? priceWeekly : priceMonthly;
    if (!priceId) {
      return NextResponse.json(
        {
          error:
            plan === "week"
              ? "Set STRIPE_PRICE_PRO_WEEKLY in .env.local (Stripe Dashboard → Products → weekly price ID)."
              : "Set STRIPE_PRICE_PRO_MONTHLY in .env.local (Stripe Dashboard → Products → monthly price ID).",
        },
        { status: 500 },
      );
    }
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Sign in to subscribe." }, { status: 401 });
  }

  const origin = appOrigin(request);

  try {
    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      payment_method_types: ["card"],
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: `${origin}/profile?checkout=success`,
      cancel_url: `${origin}/pricing?checkout=cancel`,
      customer_email: user.email ?? undefined,
      client_reference_id: user.id,
      metadata: { user_id: user.id },
      subscription_data: {
        metadata: { user_id: user.id },
      },
    });

    if (!session.url) {
      return NextResponse.json({ error: "Checkout session missing URL." }, { status: 500 });
    }

    return NextResponse.json({ url: session.url, sessionId: session.id });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Stripe error.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
