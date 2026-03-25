import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Results | MenuSafe",
  description: "Menu scan analysis results.",
};

export default function ResultsLayout({ children }: { children: ReactNode }) {
  return children;
}
