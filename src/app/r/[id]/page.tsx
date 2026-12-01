import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import SearchFlow from "@/components/SearchFlow";

/* A shared report: the page reads the id from its address and shows the saved report (report-store.ts).
   Never indexed, and the address holds only the id, never what was searched. */
export const metadata: Metadata = {
  title: "Shared report",
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
  alternates: { canonical: null },
  referrer: "no-referrer",
};

/* Marks the route as rendered per request (each id is its own address), so nothing about it is prerendered. */
async function PerRequest() {
  await connection();
  return null;
}

export default function SharedReport() {
  return (
    <>
      <Suspense fallback={null}><PerRequest /></Suspense>
      <SearchFlow live={process.env.SCAN_MODE === "live"} />
    </>
  );
}
