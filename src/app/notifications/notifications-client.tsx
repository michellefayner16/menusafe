"use client";

import { MobileShell } from "@/components/mobile-shell";
import {
  DEFAULT_NOTIFICATION_PREFS,
  loadNotificationPrefs,
  type NotificationPrefs,
  saveNotificationPrefs,
} from "@/lib/notification-prefs";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

type BrowserPermission = NotificationPermission | "unsupported";

function getBrowserPermission(): BrowserPermission {
  if (typeof window === "undefined" || typeof Notification === "undefined") {
    return "unsupported";
  }
  return Notification.permission;
}

export function NotificationsClient() {
  const [prefs, setPrefs] = useState<NotificationPrefs>(DEFAULT_NOTIFICATION_PREFS);
  const [hydrated, setHydrated] = useState(false);
  const [browserPerm, setBrowserPerm] = useState<BrowserPermission>("default");
  const [requesting, setRequesting] = useState(false);

  useEffect(() => {
    setPrefs(loadNotificationPrefs());
    setBrowserPerm(getBrowserPermission());
    setHydrated(true);
  }, []);

  const updatePref = useCallback(<K extends keyof NotificationPrefs>(key: K, value: NotificationPrefs[K]) => {
    setPrefs((prev) => {
      const next = { ...prev, [key]: value };
      saveNotificationPrefs(next);
      return next;
    });
  }, []);

  async function requestBrowserNotifications() {
    if (typeof Notification === "undefined") return;
    setRequesting(true);
    try {
      const result = await Notification.requestPermission();
      setBrowserPerm(result);
      if (result === "granted") {
        new Notification("MenuSafe", {
          body: "Browser notifications are on. You can change this anytime in your device settings.",
        });
      }
    } finally {
      setRequesting(false);
    }
  }

  if (!hydrated) {
    return (
      <MobileShell title="Notifications">
        <p className="text-sm text-teal-800/70">Loading…</p>
      </MobileShell>
    );
  }

  return (
    <MobileShell title="Notifications">
      <div className="flex flex-col gap-5">
        <p className="text-sm leading-relaxed text-teal-800/85">
          Choose what you want to hear about. Preferences are saved on this device.
        </p>

        <section
          className="rounded-2xl border border-teal-100 bg-white p-4 shadow-sm ring-1 ring-teal-900/5"
          aria-labelledby="prefs-heading"
        >
          <h2 id="prefs-heading" className="text-sm font-semibold uppercase tracking-wide text-teal-600">
            Email &amp; in-app preferences
          </h2>
          <p className="mt-1 text-xs text-teal-800/70">
            We don&apos;t send marketing email yet; these options reserve your choices for when we add optional
            messages.
          </p>
          <ul className="mt-4 flex flex-col gap-4">
            <li className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-medium text-teal-950">Safety tips &amp; reminders</p>
                <p className="mt-0.5 text-xs text-teal-800/75">
                  Gentle reminders to confirm allergens with restaurant staff.
                </p>
              </div>
              <Toggle
                checked={prefs.tipsAndReminders}
                onChange={(on) => updatePref("tipsAndReminders", on)}
                label="Safety tips and reminders"
              />
            </li>
            <li className="flex items-start justify-between gap-3 border-t border-teal-50 pt-4">
              <div className="min-w-0">
                <p className="text-sm font-medium text-teal-950">Product updates</p>
                <p className="mt-0.5 text-xs text-teal-800/75">New features and improvements to MenuSafe.</p>
              </div>
              <Toggle
                checked={prefs.productUpdates}
                onChange={(on) => updatePref("productUpdates", on)}
                label="Product updates"
              />
            </li>
          </ul>
        </section>

        <section
          className="rounded-2xl border border-teal-100 bg-white p-4 shadow-sm ring-1 ring-teal-900/5"
          aria-labelledby="browser-heading"
        >
          <h2 id="browser-heading" className="text-sm font-semibold uppercase tracking-wide text-teal-600">
            Browser notifications
          </h2>
          <p className="mt-1 text-xs text-teal-800/75">
            Optional alerts from this website while MenuSafe is open or in the background (depends on your browser).
          </p>

          {browserPerm === "unsupported" ? (
            <p className="mt-3 text-sm text-teal-800/80">
              This browser doesn&apos;t support web notifications, or they&apos;re unavailable in this context.
            </p>
          ) : (
            <>
              <p className="mt-3 text-sm text-teal-950">
                Status:{" "}
                <span className="font-medium">
                  {browserPerm === "granted"
                    ? "Allowed"
                    : browserPerm === "denied"
                      ? "Blocked"
                      : "Not asked yet"}
                </span>
              </p>
              {browserPerm === "default" ? (
                <button
                  type="button"
                  onClick={() => void requestBrowserNotifications()}
                  disabled={requesting}
                  className="mt-3 flex min-h-10 w-full items-center justify-center rounded-xl bg-[var(--color-primary)] px-4 text-sm font-semibold text-white disabled:opacity-60 sm:w-auto"
                >
                  {requesting ? "Asking browser…" : "Allow browser notifications"}
                </button>
              ) : null}
              {browserPerm === "denied" ? (
                <p className="mt-3 text-xs leading-relaxed text-teal-800/80">
                  Notifications were blocked. To turn them on, allow notifications for this site in your browser or
                  system settings, then reload this page.
                </p>
              ) : null}
              {browserPerm === "granted" ? (
                <p className="mt-3 text-xs text-teal-700/90">
                  You may receive occasional alerts from MenuSafe here. You can revoke access in your browser settings.
                </p>
              ) : null}
            </>
          )}
        </section>

        <Link href="/profile" className="text-center text-sm font-medium text-teal-700 underline">
          Back to profile
        </Link>
      </div>
    </MobileShell>
  );
}

function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-8 w-14 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 ${
        checked ? "bg-[var(--color-primary)]" : "bg-teal-200/80"
      }`}
    >
      <span
        className={`pointer-events-none absolute top-0.5 left-0.5 size-7 rounded-full bg-white shadow transition-transform duration-200 ease-out ${
          checked ? "translate-x-6" : "translate-x-0"
        }`}
      />
    </button>
  );
}
