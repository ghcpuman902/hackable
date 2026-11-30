"use client";

import Link from "next/link";
import type { MouseEvent } from "react";
import { Lucide } from "./icons";
import { DemoNoticeButton, DemoNoticeProvider } from "./DemoNoticeDialog";

type PageName = "home" | "how-it-works" | "privacy" | "patterns";

const LINKS: { page: PageName; href: string; label: string }[] = [
  { page: "home", href: "/", label: "Home" },
  { page: "how-it-works", href: "/how-it-works", label: "How it works" },
  { page: "privacy", href: "/privacy", label: "Privacy" },
  { page: "patterns", href: "/patterns", label: "Patterns" },
];

/* The one nav bar for every page (.nav in globals.css), so Home, How it works, Privacy and Patterns are the same size:
   logo, the four links and Subscribe. onHome lets the landing page reset its search instead of reloading. */
export default function SiteNav({ activePage, onHome }: { activePage?: PageName; onHome?: (e: MouseEvent<HTMLAnchorElement>) => void }) {
  return (
    <nav className="nav" aria-label="Main navigation">
      <Link className="mark" href="/" onClick={onHome}><i><Lucide name="shield" /></i>Hackable</Link>
      <div className="links">
        {LINKS.map((l) => (
          <Link key={l.page} href={l.href} aria-current={activePage === l.page ? "page" : undefined}
            onClick={l.page === "home" ? onHome : undefined}>{l.label}</Link>
        ))}
      </div>
      <DemoNoticeProvider><DemoNoticeButton className="login">Subscribe</DemoNoticeButton></DemoNoticeProvider>
    </nav>
  );
}
