"use client";

import {
  aiStatus,
  compareAiAndRestaurantAllergens,
  findVerifiedMenuItem,
  statusFromRestaurantData,
  type DbMenuItemRow,
  type DbRestaurantRow,
} from "@/lib/restaurant-verification";
import { cautionSummary, type ItemStatus, type ParsedMenuItem } from "@/lib/menu-result-parse";

function StatusIcon({ status }: { status: ItemStatus }) {
  if (status === "safe") {
    return (
      <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700" aria-hidden>
        <svg className="size-6" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
        </svg>
      </div>
    );
  }
  if (status === "unsafe") {
    return (
      <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-red-100 text-red-700" aria-hidden>
        <svg className="size-6" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z" />
        </svg>
      </div>
    );
  }
  return (
    <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-800" aria-hidden>
      <svg className="size-6" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75M12 15.75h.008M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
      </svg>
    </div>
  );
}

function borderFor(status: ItemStatus) {
  return status === "safe"
    ? "border-emerald-200 bg-emerald-50/60"
    : status === "unsafe"
      ? "border-red-200 bg-red-50/60"
      : "border-amber-200 bg-amber-50/60";
}

type Props = {
  aiItem: ParsedMenuItem;
  userAllergens: string[];
  restaurant: DbRestaurantRow | null;
  menuItems: DbMenuItemRow[];
};

export function ResultItemCard({ aiItem, userAllergens, restaurant, menuItems }: Props) {
  const claimed = restaurant?.claimed === true;
  const verified = claimed ? findVerifiedMenuItem(menuItems, aiItem.item_name) : undefined;

  if (verified) {
    const dbStatus = statusFromRestaurantData(userAllergens, verified);
    const { agrees, note } = compareAiAndRestaurantAllergens(
      aiItem.detected_allergens ?? [],
      verified.allergens_present ?? [],
    );
    const aiSt = aiStatus(aiItem);
    const present = verified.allergens_present ?? [];

    return (
      <article className={`rounded-2xl border-2 p-4 shadow-sm ${borderFor(dbStatus)}`}>
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center rounded-full bg-blue-600 px-2.5 py-0.5 text-xs font-semibold text-white">
            Verified by restaurant
          </span>
        </div>
        <div className="flex gap-3">
          <StatusIcon status={dbStatus} />
          <div className="min-w-0 flex-1">
            <h3 className="font-semibold text-teal-950">{verified.item_name}</h3>
            {verified.ingredients ? (
              <p className="mt-2 text-sm leading-relaxed text-teal-900">
                <span className="font-medium text-teal-800">Ingredients: </span>
                {verified.ingredients}
              </p>
            ) : null}
            {present.length > 0 ? (
              <div className="mt-2 text-sm text-teal-900">
                <p className="font-medium">Allergens (restaurant listing)</p>
                <ul className="mt-1 list-inside list-disc">
                  {present.map((a) => (
                    <li key={a}>{a}</li>
                  ))}
                </ul>
              </div>
            ) : null}
            {verified.cross_contamination_risk === true ? (
              <p className="mt-2 text-sm font-medium text-amber-900">Cross-contamination risk (restaurant)</p>
            ) : null}
            {verified.restaurant_notes?.trim() ? (
              <p className="mt-2 text-sm text-teal-800/90">
                <span className="font-medium">Restaurant notes: </span>
                {verified.restaurant_notes}
              </p>
            ) : null}
            {dbStatus === "safe" ? (
              <p className="mt-2 text-sm font-medium text-emerald-800">Safe for you (based on restaurant data).</p>
            ) : null}
            {dbStatus === "unsafe" ? (
              <p className="mt-2 text-sm font-semibold text-red-900">
                Review allergens above against your profile before ordering.
              </p>
            ) : null}
            {dbStatus === "caution" ? (
              <p className="mt-2 text-sm text-amber-950">
                Use caution — see cross-contact or notes from the restaurant.
              </p>
            ) : null}

            <div className="mt-3 border-t border-teal-200/80 pt-3">
              {agrees ? (
                <p className="text-sm font-medium text-teal-800">AI scan agrees with the restaurant allergen listing.</p>
              ) : (
                <>
                  <p className="text-sm text-teal-900">
                    <span className="font-semibold">AI scan notes: </span>
                    {note || "AI and restaurant listings differ — confirm with staff."}
                  </p>
                  <p className="mt-1 text-xs text-teal-700/80">
                    AI confidence {aiItem.confidence_score}% · AI assessment: {aiSt}
                  </p>
                </>
              )}
            </div>
          </div>
        </div>
      </article>
    );
  }

  if (claimed) {
    const status = aiStatus(aiItem);
    return (
      <article className={`rounded-2xl border-2 p-4 shadow-sm ${borderFor(status)}`}>
        <div className="mb-2">
          <span className="inline-flex rounded-md bg-slate-200 px-2 py-0.5 text-[11px] font-medium uppercase tracking-wide text-slate-700">
            AI estimate
          </span>
        </div>
        <div className="flex gap-3">
          <StatusIcon status={status} />
          <div className="min-w-0 flex-1">
            <h3 className="font-semibold text-teal-950">{aiItem.item_name}</h3>
            <p className="mt-1 text-xs text-teal-800/75">
              This venue is claimed on MenuSafe, but this dish isn’t verified by the restaurant yet.
            </p>
            {status === "safe" ? (
              <p className="mt-1 text-sm font-medium text-emerald-800">Safe for you.</p>
            ) : null}
            {status === "unsafe" ? (
              <div className="mt-2 text-sm text-red-900">
                <p className="font-semibold">Allergens found (AI)</p>
                <ul className="mt-1 list-inside list-disc">
                  {aiItem.detected_allergens.map((a) => (
                    <li key={a}>{a}</li>
                  ))}
                </ul>
              </div>
            ) : null}
            {status === "caution" ? (
              <p className="mt-2 text-sm leading-relaxed text-amber-950">{cautionSummary(aiItem)}</p>
            ) : null}
          </div>
        </div>
      </article>
    );
  }

  const status = aiStatus(aiItem);
  return (
    <article className={`rounded-2xl border-2 p-4 shadow-sm ${borderFor(status)}`}>
      <div className="mb-2">
        <span className="inline-flex rounded-md bg-slate-200 px-2 py-0.5 text-[11px] font-medium uppercase tracking-wide text-slate-700">
          AI estimate
        </span>
      </div>
      <div className="flex gap-3">
        <StatusIcon status={status} />
        <div className="min-w-0 flex-1">
          <h3 className="font-semibold text-teal-950">{aiItem.item_name}</h3>
          {status === "safe" ? (
            <p className="mt-1 text-sm font-medium text-emerald-800">Safe for you.</p>
          ) : null}
          {status === "unsafe" ? (
            <div className="mt-2 text-sm text-red-900">
              <p className="font-semibold">Allergens found</p>
              <ul className="mt-1 list-inside list-disc">
                {aiItem.detected_allergens.map((a) => (
                  <li key={a}>{a}</li>
                ))}
              </ul>
            </div>
          ) : null}
          {status === "caution" ? (
            <p className="mt-2 text-sm leading-relaxed text-amber-950">{cautionSummary(aiItem)}</p>
          ) : null}
        </div>
      </div>
    </article>
  );
}
