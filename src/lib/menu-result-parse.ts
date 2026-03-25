export type ParsedMenuItem = {
  item_name: string;
  detected_allergens: string[];
  hidden_allergen_warnings: string[];
  confidence_score: number;
  safe_for_user?: boolean;
};

export type ScanResultShape = {
  items: ParsedMenuItem[];
  cross_contamination_risks?: string;
};

function normalizeItem(raw: unknown): ParsedMenuItem {
  if (!raw || typeof raw !== "object") {
    return {
      item_name: "Unknown item",
      detected_allergens: [],
      hidden_allergen_warnings: [],
      confidence_score: 0,
    };
  }
  const r = raw as Record<string, unknown>;

  let warnings: string[] = [];
  const hw = r.hidden_allergen_warnings;
  if (Array.isArray(hw)) {
    warnings = hw.map((x) => String(x).trim()).filter(Boolean);
  } else if (typeof hw === "string" && hw.trim()) {
    warnings = hw
      .split(/[\n;]/)
      .map((s) => s.trim())
      .filter(Boolean);
  }

  let detected: string[] = [];
  const da = r.detected_allergens;
  if (Array.isArray(da)) {
    detected = da.map((x) => String(x).trim()).filter(Boolean);
  }

  const confRaw = r.confidence_score;
  const conf =
    typeof confRaw === "number" && !Number.isNaN(confRaw)
      ? confRaw
      : typeof confRaw === "string"
        ? Number.parseFloat(confRaw) || 0
        : 0;

  return {
    item_name: String(r.item_name ?? r.name ?? "Unknown item"),
    detected_allergens: detected,
    hidden_allergen_warnings: warnings,
    confidence_score: Math.min(100, Math.max(0, conf)),
    safe_for_user: typeof r.safe_for_user === "boolean" ? r.safe_for_user : undefined,
  };
}

export function extractScanPayload(data: unknown): {
  items: ParsedMenuItem[];
  cross_contamination_risks?: string;
} {
  if (data == null) return { items: [] };
  if (Array.isArray(data)) {
    return { items: data.map(normalizeItem) };
  }
  if (typeof data !== "object") return { items: [] };
  const o = data as Record<string, unknown>;

  if (Array.isArray(o.items)) {
    return {
      items: o.items.map(normalizeItem),
      cross_contamination_risks:
        typeof o.cross_contamination_risks === "string"
          ? o.cross_contamination_risks
          : typeof o.cross_contamination_risk === "string"
            ? o.cross_contamination_risk
            : undefined,
    };
  }
  if (Array.isArray(o.menu_items)) {
    return { items: o.menu_items.map(normalizeItem) };
  }
  return { items: [] };
}

export type ItemStatus = "safe" | "unsafe" | "caution";

/** Unsafe: user allergens detected. Caution: low confidence, hidden warnings, or model flags not safe. Safe: otherwise. */
export function classifyMenuItem(item: ParsedMenuItem): ItemStatus {
  if (item.detected_allergens.length > 0) return "unsafe";
  if (item.safe_for_user === false) return "caution";
  if (item.confidence_score < 70 || item.hidden_allergen_warnings.length > 0) return "caution";
  return "safe";
}

export function cautionSummary(item: ParsedMenuItem): string {
  const parts: string[] = [];
  if (item.confidence_score < 70) {
    parts.push(`Confidence is ${item.confidence_score}% — verify with staff before ordering.`);
  }
  for (const w of item.hidden_allergen_warnings) {
    parts.push(w);
  }
  if (item.safe_for_user === false && item.detected_allergens.length === 0) {
    parts.push("The model flagged this item as not safe for you — confirm ingredients with staff.");
  }
  return parts.join(" ");
}
