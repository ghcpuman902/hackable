import type { Metadata } from "next";
import SiteNav from "@/components/SiteNav";
import { PatternOpenLink } from "@/components/PatternSheet";
import { PatternScene } from "@/components/pattern-scenes";
import { PATTERNS, type PatternId } from "@/lib/patterns";
import { SiteIcon } from "@/components/SiteIcon";
import PatternTabs from "./PatternTabs";
import "./patterns.css";

export const metadata: Metadata = {
  title: "Scam patterns",
  alternates: { canonical: "/patterns" },
};

/* Every pattern in fraud-patterns.json, wording kept exactly, grouped as Mangle asked (24 Nov). The fake robot check
   was added by the 25 Nov research pass. */
const GROUPS: { title: string; ids: PatternId[] }[] = [
  { title: "Work and money", ids: ["contagious-interview", "poisoned-dev-tools", "task-scam", "fake-boss-payment", "payroll-change", "fake-investor-crypto-collateral"] },
  { title: "Logins and accounts", ids: ["pass-the-cookie", "credential-stuffing", "mfa-fatigue", "sim-swap", "leaked-password-extortion", "clickfix-fake-captcha"] },
  { title: "Calls and impersonation", ids: ["email-bomb-fake-it-support", "fake-bank-call", "voice-clone-family"] },
  { title: "Crypto and romance", ids: ["deepfake-crypto-giveaway", "wallet-drainer", "pig-butchering", "romance-scam"] },
  { title: "Life events and news", ids: ["news-hook-phishing", "after-move-council-letter", "fake-charity", "fake-booking-or-visa", "marketplace-fake-buyer"] },
  { title: "Other", ids: ["qr-code-phishing", "state-spearphishing", "doxxing-swatting"] },
];

const groupId = (title: string) => "g-" + title.toLowerCase().replace(/[^a-z]+/g, "-").replace(/-$/, "");
const host = (url: string) => { try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return url; } };

export default function PatternsPage() {
  return (
    <main>
      <SiteNav activePage="patterns" />
      <div className="app pt-app">
        <header className="mx-auto max-w-2xl pt-12 text-center sm:pt-20">
          <h1 className="m-0 text-4xl font-bold leading-[1.05] tracking-[-0.035em] text-[var(--n900)] sm:text-6xl">Scam patterns</h1>
        </header>
        <PatternTabs groups={GROUPS.map((g) => ({ id: groupId(g.title), title: g.title }))} />
        <div className="pt-groups">
          {GROUPS.map((g) => {
            const items = g.ids.map((id) => PATTERNS[id]).filter(Boolean);
            return (
              <section key={g.title} id={groupId(g.title)} className="pt-group" aria-labelledby={"pt-" + g.ids[0]}>
                <h2 id={"pt-" + g.ids[0]}>{g.title} <span className="pt-count">{items.length}</span></h2>
                <ul className="pt-grid">
                  {items.map((p) => (
                    <li key={p.id} id={p.id} className="pt-card">
                      <PatternScene id={p.id} />
                      <div className="pt-tx">
                        <h3><PatternOpenLink id={p.id} className="pt-open">{p.name}</PatternOpenLink></h3>
                        <p>{p.oneLine}</p>
                        {p.sources.length > 0 && (
                          <div className="pt-refs">
                            {p.sources.map((url) => (
                              <a key={url} href={url} target="_blank" rel="noopener noreferrer"><SiteIcon url={url} size={14} />{host(url)}</a>
                            ))}
                          </div>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      </div>
    </main>
  );
}
