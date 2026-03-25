import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Notifications | MenuSafe",
};

export default function NotificationsLayout({ children }: { children: ReactNode }) {
  return children;
}
