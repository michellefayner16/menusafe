"use client";

import { MobileShell } from "@/components/mobile-shell";
import { createClient } from "@/lib/supabase/client";
import { getSupabasePublicEnv } from "@/lib/supabase/env";
import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";

type FavoriteRow = {
  id: string;
  name: string;
  notes: string | null;
  created_at: string;
};

export function FavoriteSpotsClient() {
  const [rows, setRows] = useState<FavoriteRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [needsSignIn, setNeedsSignIn] = useState(false);
  const [configError, setConfigError] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    if (!getSupabasePublicEnv()) {
      setConfigError(true);
      setLoading(false);
      return;
    }
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setNeedsSignIn(true);
      setLoading(false);
      return;
    }
    const { data, error } = await supabase
      .from("favorite_spots")
      .select("id, name, notes, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (error) {
      setMessage(error.message);
      setLoading(false);
      return;
    }
    setRows(
      (data ?? []).map((r) => ({
        id: r.id as string,
        name: r.name as string,
        notes: (r.notes as string | null) ?? null,
        created_at: r.created_at as string,
      })),
    );
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleAdd(e: FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed || saving) return;

    if (!getSupabasePublicEnv()) return;
    setSaving(true);
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setSaving(false);
      setMessage("Sign in to add favorites.");
      return;
    }

    const { data, error } = await supabase
      .from("favorite_spots")
      .insert({
        user_id: user.id,
        name: trimmed,
        notes: notes.trim() || null,
      })
      .select("id, name, notes, created_at")
      .single();

    setSaving(false);
    if (error) {
      setMessage(error.message);
      return;
    }
    setMessage(null);
    setName("");
    setNotes("");
    setRows((prev) => [
      {
        id: data.id as string,
        name: data.name as string,
        notes: (data.notes as string | null) ?? null,
        created_at: data.created_at as string,
      },
      ...prev,
    ]);
  }

  async function handleRemove(id: string) {
    if (!getSupabasePublicEnv()) return;
    const supabase = createClient();
    const { error } = await supabase.from("favorite_spots").delete().eq("id", id);
    if (error) {
      setMessage(error.message);
      return;
    }
    setRows((prev) => prev.filter((r) => r.id !== id));
  }

  if (loading) {
    return (
      <MobileShell title="Favorite spots">
        <p className="text-sm text-teal-800/70">Loading…</p>
      </MobileShell>
    );
  }

  if (configError) {
    return (
      <MobileShell title="Favorite spots">
        <p className="rounded-xl bg-white px-3 py-3 text-sm text-teal-900 ring-1 ring-teal-900/10">
          Supabase is not configured.
        </p>
      </MobileShell>
    );
  }

  if (needsSignIn) {
    return (
      <MobileShell title="Favorite spots">
        <p className="rounded-xl bg-white px-3 py-3 text-sm text-teal-900 ring-1 ring-teal-900/10">
          Sign in to save and view your favorite spots.
        </p>
        <Link href="/onboarding" className="mt-4 block text-center text-sm font-medium text-teal-700 underline">
          Sign in
        </Link>
      </MobileShell>
    );
  }

  return (
    <MobileShell title="Favorite spots">
      <div className="flex flex-col gap-4">
        <p className="text-sm text-teal-800/80">
          Keep a list of places you love so you can remember where to eat again.
        </p>

        {message ? (
          <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-950">{message}</p>
        ) : null}

        <form
          onSubmit={handleAdd}
          className="flex flex-col gap-3 rounded-2xl border border-teal-100 bg-white p-4 shadow-sm ring-1 ring-teal-900/5"
        >
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-teal-950">Place name</span>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Luna Bistro"
              required
              maxLength={200}
              className="w-full rounded-xl border border-teal-200 bg-white px-3 py-2.5 text-sm text-teal-950 outline-none ring-teal-500 focus:ring-2"
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-teal-950">Notes (optional)</span>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              placeholder="Neighborhood, what to order, dietary notes…"
              maxLength={2000}
              className="w-full resize-y rounded-xl border border-teal-200 bg-white px-3 py-2.5 text-sm text-teal-950 outline-none ring-teal-500 focus:ring-2"
            />
          </label>
          <button
            type="submit"
            disabled={saving || !name.trim()}
            className="flex min-h-11 items-center justify-center rounded-xl bg-[var(--color-primary)] text-sm font-semibold text-white disabled:opacity-50"
          >
            {saving ? "Adding…" : "Add to favorites"}
          </button>
        </form>

        {rows.length === 0 ? (
          <p className="text-sm text-teal-800/70">No favorites yet. Add a place above.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {rows.map((r) => (
              <li
                key={r.id}
                className="flex gap-3 rounded-xl border border-teal-100 bg-white px-4 py-3 text-sm shadow-sm ring-1 ring-teal-900/5"
              >
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-teal-950">{r.name}</p>
                  {r.notes ? (
                    <p className="mt-1 whitespace-pre-wrap text-xs text-teal-800/90">{r.notes}</p>
                  ) : null}
                  <p className="mt-1 text-xs text-teal-600/80">
                    Added{" "}
                    {new Date(r.created_at).toLocaleDateString(undefined, {
                      dateStyle: "medium",
                    })}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleRemove(r.id)}
                  className="shrink-0 self-start rounded-lg px-2 py-1 text-xs font-medium text-red-700 underline-offset-2 hover:underline"
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}

        <Link
          href="/profile"
          className="text-center text-sm font-medium text-teal-700 underline"
        >
          Back to profile
        </Link>
      </div>
    </MobileShell>
  );
}
