const STORAGE_KEY = "menusafe_notification_prefs_v1";

export type NotificationPrefs = {
  /** Tips and reminders about using MenuSafe safely */
  tipsAndReminders: boolean;
  /** Product news and feature announcements */
  productUpdates: boolean;
};

export const DEFAULT_NOTIFICATION_PREFS: NotificationPrefs = {
  tipsAndReminders: false,
  productUpdates: false,
};

export function loadNotificationPrefs(): NotificationPrefs {
  if (typeof window === "undefined") {
    return { ...DEFAULT_NOTIFICATION_PREFS };
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_NOTIFICATION_PREFS };
    const parsed = JSON.parse(raw) as Partial<NotificationPrefs>;
    return {
      ...DEFAULT_NOTIFICATION_PREFS,
      ...parsed,
    };
  } catch {
    return { ...DEFAULT_NOTIFICATION_PREFS };
  }
}

export function saveNotificationPrefs(prefs: NotificationPrefs): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
}
