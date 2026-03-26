import { MobileShell } from "@/components/mobile-shell";
import Link from "next/link";

export default function Home() {
  return (
    <MobileShell>
      <div className="flex flex-1 flex-col gap-6">
        <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-teal-900/5">
          <p className="text-sm font-medium uppercase tracking-wide text-teal-600">Welcome</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-teal-950">
            Feel confident when dining out
          </h1>
          <p className="mt-2 text-base leading-relaxed text-teal-900/75">
            MenuSafe helps you spot ingredients that matter to you—starting with a fast, mobile-first
            experience.
          </p>
        </section>

        <section className="grid gap-3">
          <Link
            href="/scan"
            className="flex min-h-12 items-center justify-center rounded-xl bg-[var(--color-primary)] px-4 text-base font-semibold text-white shadow-md shadow-teal-900/15 transition active:scale-[0.99] active:bg-teal-700"
          >
            Scan a menu
          </Link>
          <Link
            href="/onboarding"
            className="flex min-h-12 items-center justify-center rounded-xl border-2 border-teal-200 bg-white px-4 text-base font-semibold text-teal-800 transition active:scale-[0.99] active:bg-teal-50"
          >
            Set dietary profile
          </Link>
        </section>

        <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-teal-900/5">
          <p className="text-xs font-semibold uppercase tracking-wide text-teal-600">Go to</p>
          <nav className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3" aria-label="Pages">
            <PagePill href="/onboarding" label="Onboarding" />
            <PagePill href="/scan" label="Scan" />
            <PagePill href="/profile" label="Profile" />
            <PagePill href="/results" label="Results" />
            <PagePill href="/history" label="History" />
            <PagePill href="/pricing" label="Pricing" />
          </nav>
        </section>

        <p className="text-center text-xs text-teal-800/50">Use the bar below or the shortcuts above.</p>
      </div>
    </MobileShell>
  );
}

function PagePill({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="flex min-h-11 items-center justify-center rounded-xl border border-teal-100 bg-teal-50/80 text-center text-sm font-medium text-teal-900 transition active:scale-[0.99] active:bg-teal-100"
    >
      {label}
    </Link>
  );
}
