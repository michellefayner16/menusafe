import type { ReactNode } from "react";
import { MobileNav } from "@/components/mobile-nav";

export function MobileShell({
  children,
  title,
  hideNav = false,
}: {
  children: ReactNode;
  title?: string;
  hideNav?: boolean;
}) {
  return (
    <div className="flex min-h-dvh flex-col bg-[var(--color-surface)] text-[var(--color-text)]">
      <header className="sticky top-0 z-20 border-b border-teal-700/10 bg-[var(--color-primary)] text-white shadow-sm">
        <div className="mx-auto flex h-14 max-w-lg items-center justify-between px-4 pt-[env(safe-area-inset-top)]">
          <span className="text-lg font-semibold tracking-tight">MenuSafe</span>
          {title ? (
            <span className="text-sm font-medium text-teal-100">{title}</span>
          ) : (
            <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-teal-50">Beta</span>
          )}
        </div>
      </header>

      <main
        className={`mx-auto flex w-full max-w-lg flex-1 flex-col px-4 pt-4 ${hideNav ? "pb-[max(1.5rem,env(safe-area-inset-bottom))]" : "pb-24"}`}
      >
        {children}
      </main>

      {!hideNav ? <MobileNav /> : null}
    </div>
  );
}
