"use client";

import { MobileShell } from "@/components/mobile-shell";
import { createClient } from "@/lib/supabase/client";
import { getSupabasePublicEnv } from "@/lib/supabase/env";
import { isProUser } from "@/lib/subscription";
import Link from "next/link";
import { useEffect, useState } from "react";

type Row = {
  id: string;
  created_at: string;
  restaurant_id: string | null;
  restaurants: { name: string } | null;
};

export function HistoryClient() {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [pro, setPro] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!getSupabasePublicEnv()) {
      setLoading(false);
      setMessage("Supabase is not configured.");
      return;
    }

    const supabase = createClient();
    void (async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        setLoading(false);
        setMessage("Sign in to see your scan history.");
        return;
      }

      const { data: profile } = await supabase
        .from("profiles")
        .select("subscription_status, is_pro")
        .eq("id", user.id)
        .maybeSingle();
      const isPro = isProUser(profile as { subscription_status?: string; is_pro?: boolean });
      setPro(isPro);

      const builder = supabase
        .from("scans")
        .select("id, created_at, restaurant_id, restaurants(name)")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      const { data, error } = await (isPro ? builder : builder.limit(5));

      if (error) {
        setMessage(error.message);
        setLoading(false);
        return;
      }

      const normalized = (data ?? []).map((r) => {
        const rec = r as Record<string, unknown>;
        const rest = rec.restaurants as { name?: string } | null;
        return {
          id: String(rec.id),
          created_at: String(rec.created_at),
          restaurant_id: (rec.restaurant_id as string | null) ?? null,
          restaurants: rest?.name ? { name: rest.name } : null,
        };
      });

      setRows(normalized);
      setLoading(false);
    })();
  }, []);

  if (loading) {
    return (
      <MobileShell title="History">
        <p className="text-sm text-teal-800/70">Loading history…</p>
      </MobileShell>
    );
  }

  if (message) {
    return (
      <MobileShell title="History">
        <p className="rounded-xl bg-white px-3 py-3 text-sm text-teal-900 ring-1 ring-teal-900/10">{message}</p>
        <Link href="/onboarding" className="mt-4 block text-center text-sm font-medium text-teal-700 underline">
          Sign in
        </Link>
      </MobileShell>
    );
  }

  return (
    <MobileShell title="History">
      <div className="flex flex-col gap-4">
        <p className="text-sm text-teal-800/80">
          {pro
            ? "Full scan history (MenuSafe Pro)."
            : "Showing your 5 most recent scans. Upgrade to Pro for unlimited history and more."}
        </p>
        {!pro ? (
          <p className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-center text-sm text-amber-950">
            Upgrade to MenuSafe Pro for unlimited history, family profiles, and full warnings — use Scan after your free
            limit to see checkout.
          </p>
        ) : null}
        {rows.length === 0 ? (
          <p className="text-sm text-teal-800/70">No scans yet. Run one from the Scan tab.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {rows.map((r) => (
              <li
                key={r.id}
                className="rounded-xl border border-teal-100 bg-white px-4 py-3 text-sm shadow-sm ring-1 ring-teal-900/5"
              >
                <p className="font-medium text-teal-950">
                  {r.restaurants?.name ?? "Unsaved menu scan"}
                </p>
                <p className="mt-1 text-xs text-teal-700">
                  {new Date(r.created_at).toLocaleString(undefined, {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </p>
              </li>
            ))}
          </ul>
        )}
        <Link
          href="/scan"
          className="flex min-h-11 items-center justify-center rounded-xl bg-[var(--color-primary)] text-sm font-semibold text-white"
        >
          New scan
        </Link>
      </div>
    </MobileShell>
  );
}
