"use client";
import { useState } from "react";
import { PatternOpenLink } from "@/components/PatternSheet";
import { Rail } from "@/components/Rail";
import { PatternScene } from "@/components/pattern-scenes";
import { reportPatterns } from "@/lib/report-refs";
import { PATTERNS, type FraudPattern, type PatternId } from "@/lib/patterns";
import { matchedHeading } from "@/lib/pattern-row";
import "./pattern-cards.css";

/* The scam patterns under a report, as one sideways row of picture cards that snap into place.
   ids: a live report's patterns, picked by the deterministic scoring (pattern-score.ts) and nothing else.
   markdown: a cached preset or demo report, whose cards are the patterns it cites. */
export default function PatternCards({ markdown, ids }: { markdown?: string; ids?: readonly PatternId[] }) {
  const [row, setRow] = useState<HTMLUListElement | null>(null);
  const items: FraudPattern[] = ids ? ids.map((id) => PATTERNS[id]).filter(Boolean) : reportPatterns(markdown ?? "");
  if (!items.length) return null;
  const heading = matchedHeading(items.length);
  return (
    <section className="pr" aria-label={heading ?? "Your matched pattern"}>
      <div className="pr-top">
        {heading && <h2 className="pr-h">{heading}</h2>}
        <Rail row={row} />
      </div>
      {/* Chromium leaves a partly visible card where it is when it takes focus, so bring the whole card into the row. */}
      <ul ref={setRow} className="pr-row" onFocus={(e) => e.target.scrollIntoView({ block: "nearest", inline: "nearest" })}>
        {items.map((p) => (
          <li key={p.id}>
            <PatternOpenLink className="pr-card" id={p.id}>
              <PatternScene id={p.id} />
              <span className="pr-tx">
                <b>{p.name}</b>
                <span>{p.oneLine}</span>
              </span>
            </PatternOpenLink>
          </li>
        ))}
      </ul>
    </section>
  );
}
