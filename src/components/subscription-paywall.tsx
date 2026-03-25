"use client";

import { useState } from "react";

type Plan = "month" | "year";

const COPY =
  "You've used your 5 free scans this month. Upgrade to MenuSafe Pro for unlimited scans, family profiles, and full hidden ingredient warnings.";

export function SubscriptionPaywall({ className = "" }: { className?: string }) {
  const [busy, setBusy] = useState<Plan | null>(null);
  const [error, setError] = useState<string | null>(null);

  const startCheckout = async (plan: Plan) => {
    setError(null);
    setBusy(plan);
    try {
      const res = await fetch("/api/checkout", {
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
      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:justify-center">
        <button
          type="button"
          disabled={busy !== null}
          onClick={() => void startCheckout("month")}
          className="flex min-h-12 flex-1 flex-col items-center justify-center rounded-xl bg-[var(--color-primary)] px-4 py-2 text-white shadow-md transition enabled:hover:bg-teal-700 disabled:opacity-50 sm:max-w-[200px]"
        >
          <span className="text-lg font-bold">$7.99</span>
          <span className="text-sm font-medium text-teal-50">per month</span>
          {busy === "month" ? <span className="mt-1 text-xs">Redirecting…</span> : null}
        </button>
        <div className="relative flex-1 sm:max-w-[200px]">
          <span className="absolute -right-1 -top-2 z-10 rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white shadow">
            Save 48%
          </span>
          <button
            type="button"
            disabled={busy !== null}
            onClick={() => void startCheckout("year")}
            className="flex min-h-12 w-full flex-col items-center justify-center rounded-xl border-2 border-teal-600 bg-teal-50 px-4 py-2 text-teal-950 shadow-sm transition enabled:hover:bg-teal-100 disabled:opacity-50"
          >
            <span className="text-lg font-bold">$49.99</span>
            <span className="text-sm font-medium text-teal-800">per year</span>
            {busy === "year" ? <span className="mt-1 text-xs">Redirecting…</span> : null}
          </button>
        </div>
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
