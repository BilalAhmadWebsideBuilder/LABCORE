import { notFound } from "next/navigation";
import type { ReactNode } from "react";

export default function PreviewLayout({ children }: { children: ReactNode }) {
  if (process.env.NODE_ENV === "production" || process.env.LABCORE_PREVIEW !== "true") {
    notFound();
  }
  return children;
}
