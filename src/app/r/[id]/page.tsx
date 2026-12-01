import type { Metadata } from "next";
import SearchFlow from "@/components/SearchFlow";

/* A shared report: the page reads the id from its address and shows the saved report (report-store.ts).
   Never indexed, and the address holds only the id, never what was searched. */
export const metadata: Metadata = {
  title: "Shared report",
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
  alternates: { canonical: null },
  referrer: "no-referrer",
};

export default function SharedReport() {
  return <SearchFlow live={process.env.SCAN_MODE === "live"} />;
}
