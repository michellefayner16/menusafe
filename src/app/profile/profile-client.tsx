"use client";

import { MobileShell } from "@/components/mobile-shell";
import { createClient } from "@/lib/supabase/client";
import { getSupabasePublicEnv } from "@/lib/supabase/env";
import { isProUser } from "@/lib/subscription";
import Link from "next/link";
import { useEffect, useState } from "react";

const rows: { label: string; href?: string }[] = [
  { label: "Allergies & restrictions", href: "/onboarding" },
  { label: "Scan history", href: "/history" },
  { label: "About", href: "/about" },
  { label: "Favorite spots", href: "/favorite-spots" },
  { label: "Notifications", href: "/notifications" },
];

export function ProfileClient() {
  const [tier, setTier] = useState<"loading" | "free" | "pro" | "unknown">("loading");

  useEffect(() => {
    if (!getSupabasePublicEnv()) {
      setTier("unknown");
      return;
    }
    const supabase = createClient();
    void (async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        setTier("unknown");
        return;
      }
      const { data: profile } = await supabase
        .from("profiles")
        .select("subscription_status, is_pro")
        .eq("id", user.id)
        .maybeSingle();
      setTier(isProUser(profile as { subscription_status?: string; is_pro?: boolean }) ? "pro" : "free");
    })();
  }, []);

  return (
    <MobileShell title="Profile">
      <div className="flex flex-1 flex-col gap-4">
        <div className="flex items-center gap-4 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-teal-900/5">
          <div className="flex size-14 items-center justify-center rounded-full bg-teal-100 text-lg font-bold text-teal-800">
            MS
          </div>
          <div>
            <p className="font-semibold text-teal-950">Your account</p>
            <p className="text-sm text-teal-800/65">
              {tier === "loading" ? "Loading plan…" : null}
              {tier === "free" ? "MenuSafe Free — 5 scans / month." : null}
              {tier === "pro" ? "MenuSafe Pro — unlimited scans, 8 family profiles, full history." : null}
              {tier === "unknown" ? "Sign in to sync your profile." : null}
            </p>
          </div>
        </div>
        <ul className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-teal-900/5">
          {rows.map(({ label, href }) => (
            <li key={label} className="border-b border-teal-50 last:border-0">
              {href ? (
                <Link
                  href={href}
                  className="flex w-full min-h-12 items-center justify-between px-4 py-3 text-sm font-medium text-teal-900 active:bg-teal-50/80"
                >
                  {label}
                  <span className="text-teal-400" aria-hidden>
                    ›
                  </span>
                </Link>
              ) : (
                <button
                  type="button"
                  className="flex w-full min-h-12 items-center justify-between px-4 py-3 text-left text-sm font-medium text-teal-900 active:bg-teal-50/80"
                >
                  {label}
                  <span className="text-teal-400" aria-hidden>
                    ›
                  </span>
                </button>
              )}
            </li>
          ))}
        </ul>
        <div className="grid grid-cols-2 gap-2">
          <Link
            href="/onboarding"
            className="flex min-h-11 items-center justify-center rounded-xl border border-teal-200 bg-white text-sm font-semibold text-teal-800 active:bg-teal-50"
          >
            Onboarding
          </Link>
          <Link
            href="/scan"
            className="flex min-h-11 items-center justify-center rounded-xl border border-teal-200 bg-white text-sm font-semibold text-teal-800 active:bg-teal-50"
          >
            Scan
          </Link>
        </div>
      </div>
    </MobileShell>
  );
}
