"use client";

import { AllergenIcon } from "@/components/allergen-icons";
import { MobileShell } from "@/components/mobile-shell";
import { ONBOARDING_DISCLAIMER_TEXT } from "@/content/onboarding-disclaimer";
import {
  ALLERGEN_IDS,
  ALLERGEN_LABELS,
  mergeAllergenSelection,
  parseCustomAllergens,
  type AllergenId,
} from "@/lib/allergens";
import { createClient } from "@/lib/supabase/client";
import { getSupabasePublicEnv } from "@/lib/supabase/env";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";

export function OnboardingClient() {
  const router = useRouter();
  const supabase = useMemo(() => {
    if (!getSupabasePublicEnv()) return null;
    return createClient();
  }, []);

  const [sessionEmail, setSessionEmail] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [selected, setSelected] = useState<Set<AllergenId>>(() => new Set());
  const [customInput, setCustomInput] = useState("");
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refreshSession = useCallback(async () => {
    if (!supabase) {
      setAuthLoading(false);
      return;
    }
    const { data } = await supabase.auth.getSession();
    setSessionEmail(data.session?.user.email ?? null);
    setAuthLoading(false);
  }, [supabase]);

  useEffect(() => {
    if (!supabase) {
      setAuthLoading(false);
      return;
    }
    void refreshSession();
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      void refreshSession();
    });
    return () => subscription.unsubscribe();
  }, [supabase, refreshSession]);

  const toggleAllergen = (id: AllergenId) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const needsCredentials = !sessionEmail;

  const canContinue =
    !!supabase &&
    termsAccepted &&
    (!needsCredentials || (email.trim().length > 0 && password.length >= 6)) &&
    !authLoading;

  const handleContinue = async () => {
    setError(null);
    if (!supabase) {
      setError("Add Supabase URL and anon key to .env.local, then restart the dev server.");
      return;
    }
    if (!termsAccepted) return;
    if (needsCredentials && (password.length < 6 || !email.trim())) {
      setError("Enter a valid email and a password of at least 6 characters.");
      return;
    }

    setSaving(true);
    try {
      if (needsCredentials) {
        const trimmedEmail = email.trim();
        const signIn = await supabase.auth.signInWithPassword({
          email: trimmedEmail,
          password,
        });
        if (signIn.error) {
          const signUp = await supabase.auth.signUp({
            email: trimmedEmail,
            password,
          });
          if (signUp.error) {
            const msg = signUp.error.message.toLowerCase();
            if (msg.includes("already") || msg.includes("registered")) {
              setError("Invalid email or password.");
            } else {
              setError(signUp.error.message);
            }
            return;
          }
          if (signUp.data.user && !signUp.data.session) {
            setError(
              "Confirm your email using the link we sent, then return here to finish onboarding.",
            );
            return;
          }
        }
      }

      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();
      if (userError || !user) {
        setError(userError?.message ?? "You must be signed in to continue.");
        return;
      }

      const custom = parseCustomAllergens(customInput);
      const allergens = mergeAllergenSelection(new Set<string>(selected), custom);

      const { error: saveError } = await supabase.from("profiles").upsert(
        {
          id: user.id,
          email: user.email ?? email.trim(),
          allergens,
          terms_accepted_at: new Date().toISOString(),
        },
        { onConflict: "id" },
      );

      if (saveError) {
        setError(saveError.message);
        return;
      }

      router.replace("/");
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  if (!supabase) {
    return (
      <MobileShell title="Onboarding" hideNav>
        <div className="flex flex-col gap-4 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950 shadow-sm">
          <p className="text-base font-semibold">Supabase is not configured</p>
          <p className="leading-relaxed text-amber-950/90">
            Add your project URL and anon key to a file named{" "}
            <code className="rounded bg-white px-1.5 py-0.5 font-mono text-xs ring-1 ring-amber-200/80">
              .env.local
            </code>{" "}
            in the project root (same folder as{" "}
            <code className="rounded bg-white px-1.5 py-0.5 font-mono text-xs ring-1 ring-amber-200/80">
              package.json
            </code>
            ):
          </p>
          <pre className="overflow-x-auto rounded-xl bg-white/90 p-3 font-mono text-xs leading-relaxed ring-1 ring-amber-200/80">
            {`NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_ANON_KEY`}
          </pre>
          <p className="leading-relaxed">
            Get both values from{" "}
            <a
              className="font-medium text-teal-800 underline underline-offset-2"
              href="https://supabase.com/dashboard/project/_/settings/api"
              target="_blank"
              rel="noopener noreferrer"
            >
              Supabase → Project Settings → API
            </a>
            . Then stop and run <code className="font-mono text-xs">npm run dev</code> again so Next.js
            loads the variables.
          </p>
          <Link
            href="/"
            className="mt-2 inline-flex min-h-11 items-center justify-center rounded-xl border border-amber-300 bg-white px-4 text-sm font-semibold text-amber-950 active:bg-amber-100/80"
          >
            ← Back to home
          </Link>
        </div>
      </MobileShell>
    );
  }

  return (
    <MobileShell title="Onboarding" hideNav>
      <div className="flex flex-col gap-6 pb-4">
        <div className="flex flex-col gap-2">
          <Link href="/" className="text-sm font-medium text-teal-700 underline-offset-2 hover:underline">
            ← Home
          </Link>
          <div>
          <h1 className="text-xl font-bold text-teal-950">Your allergens</h1>
          <p className="mt-1 text-sm text-teal-900/70">
            Tap the foods you need to avoid. Add anything else below.
          </p>
          </div>
        </div>

        {authLoading ? (
          <p className="text-sm text-teal-800/70">Checking session…</p>
        ) : sessionEmail ? (
          <p className="rounded-xl bg-white px-3 py-2 text-sm text-teal-900 ring-1 ring-teal-900/10">
            Signed in as <span className="font-medium">{sessionEmail}</span>
          </p>
        ) : (
          <div className="flex flex-col gap-3 rounded-2xl bg-white p-4 ring-1 ring-teal-900/10">
            <p className="text-sm font-medium text-teal-950">Account</p>
            <label className="flex flex-col gap-1 text-sm">
              <span className="text-teal-900/80">Email</span>
              <input
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="min-h-11 rounded-xl border border-teal-200 bg-teal-50/40 px-3 text-teal-950 outline-none ring-teal-500 focus:ring-2"
                placeholder="you@example.com"
              />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              <span className="text-teal-900/80">Password</span>
              <input
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="min-h-11 rounded-xl border border-teal-200 bg-teal-50/40 px-3 text-teal-950 outline-none ring-teal-500 focus:ring-2"
                placeholder="At least 6 characters"
              />
            </label>
            <p className="text-xs text-teal-800/65">
              We’ll create an account or sign you in, then save your allergen profile.
            </p>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {ALLERGEN_IDS.map((id) => {
            const on = selected.has(id);
            return (
              <button
                key={id}
                type="button"
                onClick={() => toggleAllergen(id)}
                aria-pressed={on}
                className={`flex min-h-[4.25rem] flex-col items-center justify-center gap-1.5 rounded-2xl border-2 px-2 py-3 text-center text-xs font-semibold transition active:scale-[0.98] ${
                  on
                    ? "border-teal-600 bg-teal-600 text-white shadow-md shadow-teal-900/20"
                    : "border-teal-200/80 bg-white text-teal-900 ring-1 ring-teal-900/5"
                }`}
              >
                <AllergenIcon
                  id={id}
                  className={`size-7 shrink-0 ${on ? "text-white" : "text-teal-600"}`}
                />
                <span className="leading-tight">{ALLERGEN_LABELS[id]}</span>
              </button>
            );
          })}
        </div>

        <label className="flex flex-col gap-2">
          <span className="text-sm font-medium text-teal-950">Custom allergens</span>
          <textarea
            value={customInput}
            onChange={(e) => setCustomInput(e.target.value)}
            rows={3}
            placeholder="e.g. coconut, kiwi (comma or line separated)"
            className="w-full resize-y rounded-2xl border border-teal-200 bg-white px-3 py-2.5 text-sm text-teal-950 outline-none ring-teal-500 focus:ring-2"
          />
        </label>

        <div className="rounded-2xl border-2 border-amber-300/90 bg-amber-50 p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-amber-900/90">Disclaimer</p>
          <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-amber-950">
            {ONBOARDING_DISCLAIMER_TEXT}
          </p>
        </div>

        <label className="flex cursor-pointer items-start gap-3 rounded-xl bg-white p-3 ring-1 ring-teal-900/10">
          <input
            type="checkbox"
            checked={termsAccepted}
            onChange={(e) => setTermsAccepted(e.target.checked)}
            className="mt-1 size-5 shrink-0 rounded border-teal-300 text-teal-600 focus:ring-teal-500"
          />
          <span className="text-sm leading-snug text-teal-950">
            I have read and agree to the disclaimer above. I understand MenuSafe is not a substitute
            for professional medical advice or for confirming allergens with restaurant staff.
          </span>
        </label>

        {error ? (
          <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-800 ring-1 ring-red-200" role="alert">
            {error}
          </p>
        ) : null}

        <button
          type="button"
          disabled={!canContinue || saving}
          onClick={() => void handleContinue()}
          className="flex min-h-12 w-full items-center justify-center rounded-xl bg-[var(--color-primary)] text-base font-semibold text-white shadow-lg shadow-teal-900/20 transition enabled:active:scale-[0.99] enabled:hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-45"
        >
          {saving ? "Saving…" : "Continue"}
        </button>
      </div>
    </MobileShell>
  );
}
