import { createAdminClient } from "@/lib/supabase/admin";
import { NextResponse } from "next/server";
import Stripe from "stripe";

function getStripe() {
  const key = process.env.STRIPE_SECRET_KEY?.trim();
  if (!key) return null;
  return new Stripe(key);
}

/**
 * Shared Stripe webhook handler for /api/webhook and /api/stripe-webhook.
 */
export async function handleStripeWebhookPost(request: Request): Promise<Response> {
  const stripe = getStripe();
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET?.trim();

  if (!stripe || !webhookSecret) {
    return NextResponse.json({ error: "Stripe webhook not configured." }, { status: 500 });
  }

  const rawBody = await request.text();
  const sig = request.headers.get("stripe-signature");
  if (!sig) {
    return NextResponse.json({ error: "Missing stripe-signature header." }, { status: 400 });
  }

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, sig, webhookSecret);
  } catch {
    return NextResponse.json({ error: "Invalid signature." }, { status: 400 });
  }

  let admin;
  try {
    admin = createAdminClient();
  } catch {
    return NextResponse.json({ error: "Server configuration error." }, { status: 500 });
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        if (session.mode !== "subscription") break;
        if (session.payment_status !== "paid") break;

        const userId =
          session.metadata?.user_id ??
          session.metadata?.userId ??
          session.client_reference_id;
        if (!userId || typeof userId !== "string") break;

        const customerId = typeof session.customer === "string" ? session.customer : null;
        const subscriptionId =
          typeof session.subscription === "string" ? session.subscription : null;

        const { error } = await admin
          .from("profiles")
          .update({
            subscription_status: "pro",
            is_pro: true,
            stripe_customer_id: customerId,
            stripe_subscription_id: subscriptionId,
          })
          .eq("id", userId);

        if (error) {
          console.error("checkout.session.completed profile update:", error.message);
          return NextResponse.json({ error: "Database update failed." }, { status: 500 });
        }
        break;
      }
      case "customer.subscription.deleted": {
        const subscription = event.data.object as Stripe.Subscription;
        const subId = subscription.id;

        const { error } = await admin
          .from("profiles")
          .update({
            subscription_status: "free",
            is_pro: false,
            stripe_subscription_id: null,
          })
          .eq("stripe_subscription_id", subId);

        if (error) {
          console.error("customer.subscription.deleted profile update:", error.message);
          return NextResponse.json({ error: "Database update failed." }, { status: 500 });
        }
        break;
      }
      default:
        break;
    }
  } catch (e) {
    console.error("stripe webhook handler:", e);
    return NextResponse.json({ error: "Handler error." }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
