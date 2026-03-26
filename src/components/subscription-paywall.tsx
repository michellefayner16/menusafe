"use client";

import { useState } from "react";

type Billing = "week" | "month";

const COPY =
  "You've used your 5 free scans this month. Upgrade to MenuSafe Pro for unlimited scans, family profiles, and full hidden ingredient warnings.";

export function SubscriptionPaywall({ className = "" }: { className?: string }) {
  const [busy, setBusy] = useState<Billing | null>(null);
  const [error, setError] = useState<string | null>(null);

  const startCheckout = async (plan: Billing) => {
    setError(null);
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
    <div className={`rounded-2xl border-2 border-teal-700/20 bg-white p-5 shadow-xl ring-1 ring-teal-900/10 ${className}`}>
      <p className="text-center text-base font-medium leading-relaxed text-teal-950">{COPY}</p>
      <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <button
          type="button"
          disabled={busy !== null}
          onClick={() => void startCheckout("week")}
          className="flex min-h-14 flex-col items-center justify-center rounded-xl bg-[var(--color-primary)] px-4 py-2 text-white shadow-md transition enabled:hover:bg-teal-700 disabled:opacity-50"
        >
          <span className="text-xl font-bold tabular-nums">$6.99</span>
          <span className="text-sm font-medium text-teal-50">per week</span>
          {busy === "week" ? <span className="mt-1 text-xs">Redirecting…</span> : null}
        </button>
        <button
          type="button"
          disabled={busy !== null}
          onClick={() => void startCheckout("month")}
          className="flex min-h-14 flex-col items-center justify-center rounded-xl border-2 border-teal-600 bg-teal-50 px-4 py-2 text-teal-950 shadow-sm transition enabled:hover:bg-teal-100 disabled:opacity-50"
        >
          <span className="text-xl font-bold tabular-nums">$25</span>
          <span className="text-sm font-medium text-teal-800">per month</span>
          {busy === "month" ? <span className="mt-1 text-xs">Redirecting…</span> : null}
        </button>
      </div>
      <p className="mt-3 text-center text-xs text-teal-800/60">
        Secure checkout powered by Stripe. Cancel anytime.
      </p>
      {error ? (
        <p className="mt-2 text-center text-sm text-red-700" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
