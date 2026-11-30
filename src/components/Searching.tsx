import type { CSSProperties } from "react";
import { BRAND_BG, BrandIcon } from "./brand-icons";
import { SOURCES } from "@/lib/synthetic";
import { TAVILY_URL } from "@/lib/site-config";

/* The searching state: "Searching through" with the sources rolling past one at a time (logo and name), then
   Powered by Tavily. Every item shares one grid cell, so the slot is as wide as the widest name and nothing moves.
   With reduced motion the roll stops on the first source. */
export function Searching({ credit = true }: { credit?: boolean }) {
  return (
    <div className="srch" role="status" aria-label="Searching">
      <p className="srch-line" aria-hidden="true">
        <span>Searching through</span>
        <span className="srch-slot" style={{ "--n": SOURCES.length } as CSSProperties}>
          {SOURCES.map((s, i) => (
            <span key={s.n} className="srch-item" style={{ "--i": i } as CSSProperties}>
              {"brand" in s.logo
                ? <span className="srch-ic" style={{ "--c": BRAND_BG[s.logo.brand] } as CSSProperties}><BrandIcon name={s.logo.brand} /></span>
                // eslint-disable-next-line @next/next/no-img-element -- a tiny static logo, no optimisation needed
                : <img className="srch-ic img" src={s.logo.src} alt="" width={20} height={20} />}
              <b>{s.n}</b>
            </span>
          ))}
        </span>
      </p>
      {credit && (
        <p className="srch-credit">
          <span>Powered by</span>
          <a href={TAVILY_URL} target="_blank" rel="noopener noreferrer" onPointerDown={(e) => e.stopPropagation()}>
            {/* eslint-disable-next-line @next/next/no-img-element -- a tiny static SVG, no optimisation needed */}
            <img src="/brand/tavily-full.svg" alt="Tavily" width={362} height={109} />
          </a>
        </p>
      )}
    </div>
  );
}
