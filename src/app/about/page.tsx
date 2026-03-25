import { MobileShell } from "@/components/mobile-shell";
import { IMPORTANT_SAFETY_NOTICE_TEXT } from "@/content/safety-notice";
import { TERMS_OF_SERVICE_KEY_CLAUSES } from "@/content/terms-of-service";
import Link from "next/link";

export default function AboutPage() {
  return (
    <MobileShell title="About & legal">
      <div className="flex flex-1 flex-col gap-6 pb-2">
        <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-teal-900/5" aria-labelledby="about-heading">
          <h1 id="about-heading" className="text-lg font-bold text-teal-950">
            About
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-teal-900/80">
            MenuSafe analyzes menu images to surface possible allergens and ingredients. It does not replace talking
            to the restaurant or your clinician.
          </p>
        </section>

        <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-teal-900/5" aria-labelledby="policy-heading">
          <h2 id="policy-heading" className="text-sm font-semibold uppercase tracking-wide text-teal-600">
            Policy
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-teal-900/80">
            Use of the app is for personal information only. Limits, liability, and your responsibilities are stated
            in the terms of service and disclaimer below.
          </p>
        </section>

        <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-teal-900/5" aria-labelledby="tos-heading">
          <h2 id="tos-heading" className="text-sm font-semibold uppercase tracking-wide text-teal-600">
            Terms of service
          </h2>
          <p className="mt-2 text-xs font-medium text-teal-800/90">Key clauses</p>
          <ul className="mt-3 list-disc space-y-2.5 pl-5 text-sm leading-relaxed text-teal-900/85 marker:text-teal-600">
            {TERMS_OF_SERVICE_KEY_CLAUSES.map((clause) => (
              <li key={clause}>{clause}</li>
            ))}
          </ul>
        </section>

        <section
          className="rounded-2xl border-2 border-amber-300/90 bg-amber-50 p-5 shadow-sm"
          aria-labelledby="disclaimer-heading"
        >
          <h2 id="disclaimer-heading" className="text-sm font-semibold uppercase tracking-wide text-amber-900/90">
            Disclaimer
          </h2>
          <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-amber-950">
            {IMPORTANT_SAFETY_NOTICE_TEXT}
          </p>
        </section>

        <p className="text-center text-xs text-teal-800/60">
          <Link href="/profile" className="font-medium text-teal-700 underline">
            Back to profile
          </Link>
        </p>
      </div>
    </MobileShell>
  );
}
