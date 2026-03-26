export const FREE_SCANS_PER_MONTH = 5;
export const PRO_FAMILY_PROFILES_MAX = 8;

export function startOfUtcMonthIso(): string {
  const d = new Date();
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1, 0, 0, 0, 0)).toISOString();
}

export function isProStatus(status: string | null | undefined): boolean {
  return status === "pro";
}

/** True if user has Pro — either legacy `subscription_status` or new `is_pro` column. */
export function isProUser(profile: {
  subscription_status?: string | null;
  is_pro?: boolean | null;
} | null | undefined): boolean {
  if (profile?.is_pro === true) return true;
  return isProStatus(profile?.subscription_status);
}
