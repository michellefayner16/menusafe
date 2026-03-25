"use client";

import { MobileShell } from "@/components/mobile-shell";
import { ResultItemCard } from "@/components/result-item-card";
import { SubscriptionPaywall } from "@/components/subscription-paywall";
import { RESULTS_DISCLAIMER_TEXT } from "@/content/results-disclaimer";
import { extractScanPayload } from "@/lib/menu-result-parse";
import type { DbMenuItemRow, DbRestaurantRow } from "@/lib/restaurant-verification";
import { createClient } from "@/lib/supabase/client";
import { getSupabasePublicEnv } from "@/lib/supabase/env";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

type StoredPayload =
  | { data: unknown; raw?: string; scanId?: string; restaurantId?: string }
  | { parseError: true; raw: string; scanId?: string }
  | { paywall: true }
  | null;

export function ResultsClient() {
  const [payload, setPayload] = useState<StoredPayload>(null);
  const [mounted, setMounted] = useState(false);
  const [showSave, setShowSave] = useState(false);
  const [restaurantName, setRestaurantName] = useState("");
  const [saveBusy, setSaveBusy] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveDone, setSaveDone] = useState(false);
  const [userAllergens, setUserAllergens] = useState<string[]>([]);
  const [restaurantRow, setRestaurantRow] = useState<DbRestaurantRow | null>(null);
  const [menuItemsRows, setMenuItemsRows] = useState<DbMenuItemRow[]>([]);
  const [ctxReady, setCtxReady] = useState(false);

  useEffect(() => {
    setMounted(true);
    try {
      const raw = sessionStorage.getItem("menusafe_scan_results");
      if (!raw) {
        setPayload(null);
        return;
      }
      setPayload(JSON.parse(raw) as StoredPayload);
    } catch {
      setPayload(null);
    }
  }, []);

  const data = payload && "data" in payload ? payload.data : null;
  const parsed = extractScanPayload(data);
  const hasSupabase = getSupabasePublicEnv() !== null;

  useEffect(() => {
    if (!mounted) return;
    if (!hasSupabase) {
      setCtxReady(true);
      return;
    }
    if (!payload || payload === null || "paywall" in payload) {
      setCtxReady(true);
      return;
    }
    if ("parseError" in payload && payload.parseError) {
      setCtxReady(true);
      return;
    }

    void (async () => {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        setUserAllergens([]);
        setRestaurantRow(null);
        setMenuItemsRows([]);
        setCtxReady(true);
        return;
      }

      const { data: prof } = await supabase.from("profiles").select("allergens").eq("id", user.id).maybeSingle();
      setUserAllergens((prof?.allergens as string[]) ?? []);

      let rid: string | undefined =
        "restaurantId" in payload && payload.restaurantId ? payload.restaurantId : undefined;
      if (!rid && "scanId" in payload && payload.scanId) {
        const { data: scan } = await supabase
          .from("scans")
          .select("restaurant_id")
          .eq("id", payload.scanId)
          .maybeSingle();
        rid = scan?.restaurant_id ?? undefined;
      }

      if (!rid) {
        setRestaurantRow(null);
        setMenuItemsRows([]);
        setCtxReady(true);
        return;
      }

      const { data: rest } = await supabase
        .from("restaurants")
        .select("id, name, claimed")
        .eq("id", rid)
        .maybeSingle();

      if (!rest) {
        setRestaurantRow(null);
        setMenuItemsRows([]);
        setCtxReady(true);
        return;
      }

      setRestaurantRow(rest as DbRestaurantRow);

      const { data: items } = await supabase
        .from("menu_items")
        .select(
          "id, item_name, ingredients, allergens_present, cross_contamination_risk, restaurant_notes, verified_by_restaurant",
        )
        .eq("restaurant_id", rid);

      setMenuItemsRows((items ?? []) as DbMenuItemRow[]);
      setCtxReady(true);
    })();
  }, [mounted, hasSupabase, payload]);

  const handleSave = useCallback(async () => {
    setSaveError(null);
    const name = restaurantName.trim();
    if (!name) {
      setSaveError("Enter a restaurant name.");
      return;
    }
    if (!hasSupabase) {
      setSaveError("Supabase is not configured.");
      return;
    }
    if (!payload || ("parseError" in payload && payload.parseError)) {
      setSaveError("Nothing to save — run a scan first.");
      return;
    }

    setSaveBusy(true);
    try {
      const supabase = createClient();
      const {
        data: { user },
        error: authErr,
      } = await supabase.auth.getUser();
      if (authErr || !user) {
        setSaveError("Sign in to save scans (use onboarding to create an account).");
        return;
      }

      const { data: restaurant, error: rErr } = await supabase
        .from("restaurants")
        .insert({ name })
        .select("id")
        .single();

      if (rErr || !restaurant) {
        setSaveError(rErr?.message ?? "Could not save restaurant.");
        return;
      }

      if ("scanId" in payload && payload.scanId) {
        const { error: uErr } = await supabase
          .from("scans")
          .update({ restaurant_id: restaurant.id })
          .eq("id", payload.scanId)
          .eq("user_id", user.id);

        if (uErr) {
          setSaveError(uErr.message);
          return;
        }
      } else {
        const resultsJson =
          "data" in payload && payload.data !== undefined
            ? payload.data
            : { raw: "data" in payload ? payload.raw : undefined };

        const { error: sErr } = await supabase.from("scans").insert({
          user_id: user.id,
          restaurant_id: restaurant.id,
          results: resultsJson as unknown as Record<string, unknown>,
        });

        if (sErr) {
          setSaveError(sErr.message);
          return;
        }
      }

      const merged =
        "data" in payload
          ? { ...payload, restaurantId: restaurant.id }
          : { ...payload, restaurantId: restaurant.id };
      try {
        sessionStorage.setItem("menusafe_scan_results", JSON.stringify(merged));
        setPayload(merged as StoredPayload);
      } catch {
        setSaveError("Saved, but could not update this page state. Refresh to see verified data.");
      }

      setSaveDone(true);
      setShowSave(false);
      setRestaurantName("");
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : "Save failed.");
    } finally {
      setSaveBusy(false);
    }
  }, [hasSupabase, payload, restaurantName]);

  if (!mounted) {
    return (
      <MobileShell title="Results">
        <p className="text-sm text-teal-800/70">Loading…</p>
      </MobileShell>
    );
  }

  const disclaimerBanner = (
    <div
      role="alert"
      className="-mx-4 -mt-4 mb-4 border-b border-amber-300/80 bg-amber-100 px-4 py-3 text-sm leading-relaxed text-amber-950 sm:mx-0 sm:mt-0 sm:rounded-xl sm:border-2 sm:border-amber-400/90"
    >
      <p className="font-semibold text-amber-950">Important</p>
      <p className="mt-1">{RESULTS_DISCLAIMER_TEXT}</p>
    </div>
  );

  if (payload && "paywall" in payload && payload.paywall) {
    return (
      <MobileShell title="Results">
        {disclaimerBanner}
        <div className="relative flex flex-col gap-4">
          <div className="pointer-events-none select-none opacity-40 blur-sm">
            <ul className="flex flex-col gap-3">
              {["Margherita Pizza", "Pad Thai", "Caesar Salad"].map((name) => (
                <li
                  key={name}
                  className="rounded-2xl border-2 border-teal-200 bg-white p-4 text-left text-sm text-teal-900 ring-1 ring-teal-900/5"
                >
                  <span className="font-semibold">{name}</span>
                  <p className="mt-2 text-xs text-teal-700">Sample analysis blurred…</p>
                </li>
              ))}
            </ul>
          </div>
          <div className="pointer-events-none absolute inset-x-0 top-8 z-10 flex justify-center px-2">
            <div className="pointer-events-auto w-full max-w-md">
              <SubscriptionPaywall />
            </div>
          </div>
          <div className="h-64" aria-hidden />
          <Link
            href="/scan"
            className="relative z-20 text-center text-sm font-medium text-teal-700 underline"
          >
            Back to scan
          </Link>
        </div>
      </MobileShell>
    );
  }

  if (!payload) {
    return (
      <MobileShell title="Results">
        {disclaimerBanner}
        <div className="flex flex-col gap-4 rounded-2xl bg-white p-5 ring-1 ring-teal-900/10">
          <p className="text-teal-950">No scan results found.</p>
          <p className="text-sm text-teal-800/75">Run a scan from the Scan tab, then you’ll land here with the analysis.</p>
          <Link
            href="/scan"
            className="flex min-h-11 items-center justify-center rounded-xl bg-[var(--color-primary)] text-sm font-semibold text-white"
          >
            Go to Scan
          </Link>
        </div>
      </MobileShell>
    );
  }

  if ("parseError" in payload && payload.parseError) {
    return (
      <MobileShell title="Results">
        {disclaimerBanner}
        <div className="flex flex-col gap-3">
          <p className="rounded-xl bg-white px-3 py-2 text-sm text-teal-900 ring-1 ring-teal-900/10">
            The model response could not be parsed as JSON. Raw output is shown below — you can still try saving after a successful scan.
          </p>
          <pre className="max-h-[50vh] overflow-auto rounded-2xl bg-teal-950/5 p-4 text-xs leading-relaxed text-teal-950 ring-1 ring-teal-900/10">
            {payload.raw}
          </pre>
          <Link href="/scan" className="text-center text-sm font-medium text-teal-700 underline">
            Scan again
          </Link>
        </div>
      </MobileShell>
    );
  }

  return (
    <MobileShell title="Results">
      <div className="flex flex-col gap-4 pb-4">
        {disclaimerBanner}

        {parsed.cross_contamination_risks ? (
          <div className="rounded-xl border border-teal-200 bg-white px-3 py-2 text-sm text-teal-900 ring-1 ring-teal-900/5">
            <p className="text-xs font-semibold uppercase tracking-wide text-teal-600">Cross-contamination</p>
            <p className="mt-1 leading-relaxed">{parsed.cross_contamination_risks}</p>
          </div>
        ) : null}

        {!ctxReady && hasSupabase ? (
          <p className="text-center text-xs text-teal-700/80">Checking restaurant data…</p>
        ) : null}

        {parsed.items.length === 0 ? (
          <p className="rounded-xl bg-white px-3 py-4 text-sm text-teal-800 ring-1 ring-teal-900/10">
            No menu items were found in the saved result. The raw JSON is shown below.
          </p>
        ) : (
          <ul className="flex flex-col gap-3">
            {parsed.items.map((item, i) => (
              <li key={`${item.item_name}-${i}`}>
                <ResultItemCard
                  aiItem={item}
                  userAllergens={userAllergens}
                  restaurant={restaurantRow}
                  menuItems={menuItemsRows}
                />
              </li>
            ))}
          </ul>
        )}

        {parsed.items.length === 0 && data ? (
          <pre className="max-h-[40vh] overflow-auto rounded-2xl bg-white p-3 text-xs leading-relaxed text-teal-950 ring-1 ring-teal-900/10">
            {JSON.stringify(data, null, 2)}
          </pre>
        ) : null}

        <div className="mt-2 rounded-2xl border border-teal-200 bg-white p-4 ring-1 ring-teal-900/5">
          {saveDone ? (
            <p className="text-center text-sm font-medium text-emerald-800">Restaurant and scan saved.</p>
          ) : (
            <>
              <button
                type="button"
                onClick={() => {
                  setShowSave((s) => !s);
                  setSaveError(null);
                }}
                className="flex min-h-12 w-full items-center justify-center rounded-xl bg-[var(--color-primary)] text-base font-semibold text-white shadow-md shadow-teal-900/15 active:scale-[0.99]"
              >
                Save this restaurant
              </button>
              {showSave ? (
                <div className="mt-3 flex flex-col gap-3">
                  <label className="flex flex-col gap-1 text-sm">
                    <span className="font-medium text-teal-950">Restaurant name</span>
                    <input
                      type="text"
                      value={restaurantName}
                      onChange={(e) => setRestaurantName(e.target.value)}
                      placeholder="e.g. Tony’s Italian Kitchen"
                      className="min-h-11 rounded-xl border border-teal-200 bg-teal-50/40 px-3 text-teal-950 outline-none ring-teal-500 focus:ring-2"
                      autoComplete="organization"
                    />
                  </label>
                  {saveError ? (
                    <p className="text-sm text-red-700" role="alert">
                      {saveError}
                    </p>
                  ) : null}
                  {!hasSupabase ? (
                    <p className="text-xs text-teal-800/70">Configure Supabase in .env.local to enable saving.</p>
                  ) : null}
                  <button
                    type="button"
                    disabled={saveBusy}
                    onClick={() => void handleSave()}
                    className="flex min-h-11 items-center justify-center rounded-xl border-2 border-teal-200 bg-white text-sm font-semibold text-teal-800 active:bg-teal-50 disabled:opacity-50"
                  >
                    {saveBusy ? "Saving…" : "Confirm save"}
                  </button>
                </div>
              ) : null}
            </>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <Link
            href="/scan"
            className="flex min-h-11 items-center justify-center rounded-xl border border-teal-200 bg-white text-sm font-semibold text-teal-800 active:bg-teal-50"
          >
            New scan
          </Link>
          <Link
            href="/"
            className="flex min-h-11 items-center justify-center rounded-xl bg-[var(--color-primary)] text-sm font-semibold text-white"
          >
            Home
          </Link>
        </div>
      </div>
    </MobileShell>
  );
}
