import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Onboarding | MenuSafe",
  description: "Set your allergens and review terms.",
};

export default function OnboardingLayout({ children }: { children: ReactNode }) {
  return children;
}
