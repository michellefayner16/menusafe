"use client";

import { MobileShell } from "@/components/mobile-shell";
import { createClient } from "@/lib/supabase/client";
import { getSupabasePublicEnv } from "@/lib/supabase/env";
import Link from "next/link";
import { useEffect, useState } from "react";

type Billing = "week" | "month";

const FREE_FEATURES = [
  "5 AI menu scans per month",
  "Personal dietary & allergen profile",
  "Allergen highlights on scan results",
  "Last 5 scans in history",
] as const;

const PRO_FEATURES = [
  "Unlimited menu scans",
  "Full hidden-ingredient & cross-contact warnings",
  "Complete scan history",
  "Up to 8 family profiles",
  "Priority access to new safety features",
] as const;

export function PricingClient() {
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [busy, setBusy] = useState<Billing | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!getSupabasePublicEnv()) {
      setSignedIn(false);
      return;
    }
    const supabase = createClient();
    void supabase.auth.getUser().then(({ data: { user } }) => {
      setSignedIn(!!user);
    });
  }, []);

  const startCheckout = async (plan: Billing) => {
    setError(null);
    if (!signedIn) {
      setError("Sign in to subscribe.");
      return;
    }
    setBusy(plan);
    try {
      const res = await fetch("/api/create-checkout-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan }),
        credentials: "include",
      });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        setError(data.error ?? "Could not start checkout.");
        return;
      }
      window.location.href = data.url;
    } catch {
      setError("Network error.");
    } finally {
      setBusy(null);
    }
  };

  return (
    <MobileShell title="Pricing">
      <div className="flex flex-col gap-6 pb-4">
        <div className="rounded-xl border border-teal-200/80 bg-teal-50/50 px-3 py-2 text-center text-xs text-teal-900/80">
          Use{" "}
          <strong className="font-semibold text-teal-950">Stripe test mode</strong> while developing. Create Products
          &amp; recurring Prices in the Dashboard, then add Price IDs to{" "}
          <code className="rounded bg-white/80 px-1 py-0.5 text-[11px]">.env.local</code>.
        </div>

        <div className="text-center">
          <h1 className="text-xl font-bold tracking-tight text-teal-950 sm:text-2xl">Simple, transparent pricing</h1>
          <p className="mt-2 max-w-md mx-auto text-sm leading-relaxed text-teal-800/85">
            Start free, or unlock Pro for unlimited scans and deeper allergen intelligence when you eat out.
          </p>
        </div>

        {/* Comparison */}
        <div className="overflow-hidden rounded-2xl border border-teal-100 bg-white shadow-sm ring-1 ring-teal-900/5">
          <div className="grid grid-cols-3 gap-px bg-teal-100/80 text-xs sm:text-sm">
            <div className="bg-teal-50/90 px-3 py-3 font-semibold text-teal-950 sm:px-4">Feature</div>
            <div className="bg-white px-3 py-3 text-center font-semibold text-teal-900 sm:px-4">Free</div>
            <div className="bg-gradient-to-br from-teal-600 to-teal-700 px-3 py-3 text-center font-semibold text-white sm:px-4">
              Pro
            </div>
            {[
              ["Monthly scans", "5", "Unlimited"],
              ["Hidden-ingredient warnings", "Basic", "Full"],
              ["Scan history", "Last 5", "Full"],
              ["Family profiles", "—", "Up to 8"],
            ].map(([label, free, pro]) => (
              <div key={String(label)} className="contents">
                <div className="bg-white px-3 py-2.5 text-teal-900 sm:px-4">{label}</div>
                <div className="bg-white px-3 py-2.5 text-center text-teal-800/90 sm:px-4">{free}</div>
                <div className="bg-teal-50/80 px-3 py-2.5 text-center font-medium text-teal-950 sm:px-4">{pro}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          {/* Free card */}
          <section className="flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Free</p>
            <p className="mt-2 flex items-baseline gap-1">
              <span className="text-4xl font-bold tracking-tight text-slate-900">$0</span>
              <span className="text-sm text-slate-600">forever</span>
            </p>
            <p className="mt-2 text-sm text-slate-600">Everything you need to try MenuSafe safely.</p>
            <ul className="mt-5 flex flex-col gap-2.5 text-sm text-slate-800">
              {FREE_FEATURES.map((f) => (
                <li key={f} className="flex gap-2">
                  <span className="mt-0.5 text-emerald-600" aria-hidden>
                    <svg className="size-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
                    </svg>
                  </span>
                  {f}
                </li>
              ))}
            </ul>
            <div className="mt-8 flex flex-1 flex-col justify-end">
              <Link
                href="/scan"
                className="flex min-h-12 w-full items-center justify-center rounded-xl border-2 border-slate-200 bg-slate-50 text-sm font-semibold text-slate-900 transition hover:bg-slate-100"
              >
                Continue with Free
              </Link>
            </div>
          </section>

          {/* Pro card */}
          <section className="relative flex flex-col overflow-hidden rounded-2xl border-2 border-teal-600 bg-white p-6 shadow-lg shadow-teal-900/10 ring-1 ring-teal-900/5">
            <div className="pointer-events-none absolute -right-12 -top-12 size-40 rounded-full bg-teal-400/15 blur-2xl" />
            <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">MenuSafe Pro</p>
            <p className="mt-2 text-sm text-teal-900/85">Subscribe weekly or monthly — cancel anytime.</p>

            <ul className="relative mt-4 flex flex-col gap-2.5 text-sm text-teal-950">
              {PRO_FEATURES.map((f) => (
                <li key={f} className="flex gap-2">
                  <span className="mt-0.5 shrink-0 text-teal-600" aria-hidden>
                    <svg className="size-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
                    </svg>
                  </span>
                  {f}
                </li>
              ))}
            </ul>

            <div className="relative mt-6 grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                disabled={busy !== null || signedIn === null}
                onClick={() => void startCheckout("week")}
                className="flex min-h-[4.5rem] flex-col items-center justify-center rounded-xl bg-[var(--color-primary)] px-4 py-3 text-white shadow-md transition enabled:hover:brightness-95 disabled:opacity-50"
              >
                <span className="text-2xl font-bold tabular-nums">$6.99</span>
                <span className="text-xs font-medium text-teal-50">per week</span>
                {busy === "week" ? <span className="mt-1 text-[11px]">Redirecting…</span> : null}
              </button>
              <button
                type="button"
                disabled={busy !== null || signedIn === null}
                onClick={() => void startCheckout("month")}
                className="flex min-h-[4.5rem] flex-col items-center justify-center rounded-xl border-2 border-teal-600 bg-teal-50/80 px-4 py-3 text-teal-950 shadow-sm transition enabled:hover:bg-teal-100 disabled:opacity-50"
              >
                <span className="text-2xl font-bold tabular-nums">$25</span>
                <span className="text-xs font-medium text-teal-800">per month</span>
                {busy === "month" ? <span className="mt-1 text-[11px]">Redirecting…</span> : null}
              </button>
            </div>

            {signedIn === false ? (
              <p className="relative mt-4 text-center text-xs text-teal-800/85">
                <Link href="/onboarding" className="font-semibold text-teal-700 underline underline-offset-2">
                  Sign in
                </Link>{" "}
                to upgrade to Pro.
              </p>
            ) : null}
            {error ? (
              <p className="relative mt-2 text-center text-sm text-red-700" role="alert">
                {error}
              </p>
            ) : null}
            <p className="relative mt-4 text-center text-[11px] leading-relaxed text-teal-800/55">
              Secure checkout by Stripe. Use test cards in development (e.g. 4242 4242 4242 4242).
            </p>
          </section>
        </div>

        <Link href="/" className="text-center text-sm font-medium text-teal-700 underline">
          Back to home
        </Link>
      </div>
    </MobileShell>
  );
}
