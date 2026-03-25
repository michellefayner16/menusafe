import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Favorite spots | MenuSafe",
};

export default function FavoriteSpotsLayout({ children }: { children: ReactNode }) {
  return children;
}
