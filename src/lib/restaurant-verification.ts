import type { ParsedMenuItem } from "@/lib/menu-result-parse";
import { classifyMenuItem, type ItemStatus } from "@/lib/menu-result-parse";

export type DbMenuItemRow = {
  id: string;
  item_name: string;
  ingredients: string | null;
  allergens_present: string[] | null;
  cross_contamination_risk: boolean | null;
  restaurant_notes: string | null;
  verified_by_restaurant: boolean;
};

export type DbRestaurantRow = {
  id: string;
  name: string;
  claimed: boolean;
};

export function normalizeMenuName(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, " ");
}

export function findVerifiedMenuItem(
  items: DbMenuItemRow[],
  aiName: string,
): DbMenuItemRow | undefined {
  const target = normalizeMenuName(aiName);
  return items.find(
    (m) => m.verified_by_restaurant && normalizeMenuName(m.item_name) === target,
  );
}

function normAllergen(s: string): string {
  return s.trim().toLowerCase();
}

/** Compare AI vs restaurant allergen lists for agreement / discrepancy text. */
export function compareAiAndRestaurantAllergens(
  ai: string[],
  restaurant: string[],
): { agrees: boolean; note: string } {
  const a = new Set(ai.map(normAllergen).filter(Boolean));
  const b = new Set(restaurant.map(normAllergen).filter(Boolean));
  const onlyAi = [...a].filter((x) => !b.has(x));
  const onlyRest = [...b].filter((x) => !a.has(x));
  if (onlyAi.length === 0 && onlyRest.length === 0) {
    return { agrees: true, note: "" };
  }
  const parts: string[] = [];
  if (onlyRest.length) {
    parts.push(`Restaurant lists: ${onlyRest.join(", ")}`);
  }
  if (onlyAi.length) {
    parts.push(`AI also flagged: ${onlyAi.join(", ")}`);
  }
  return { agrees: false, note: parts.join(". ") };
}

export function statusFromRestaurantData(
  userAllergens: string[],
  db: DbMenuItemRow,
): ItemStatus {
  const present = db.allergens_present ?? [];
  const user = userAllergens.map(normAllergen).filter(Boolean);
  const pres = present.map(normAllergen).filter(Boolean);
  const userHit = user.some((u) => pres.some((p) => p.includes(u) || u.includes(p)));
  if (userHit) return "unsafe";
  if (db.cross_contamination_risk === true) return "caution";
  if (db.restaurant_notes?.trim()) return "caution";
  return "safe";
}

/** Map DB row to ParsedMenuItem shape for shared UI (icons, etc.) when showing AI-only panel. */
export function dbRowToParsedForAiPanel(item: ParsedMenuItem): ParsedMenuItem {
  return item;
}

export function aiStatus(item: ParsedMenuItem): ItemStatus {
  return classifyMenuItem(item);
}
