import type { CSSProperties } from "react";
import { BRAND_BG, BrandIcon } from "./brand-icons";
import { SOURCES } from "@/lib/synthetic";
import { TAVILY_URL } from "@/lib/site-config";

/* The sources pushing past one at a time: the next pushes the current one up and out, in a window as wide as the widest
   item, so nothing moves (credits.css). what: add what we check there. step: seconds per source.
   With reduced motion it stays on the first source. */
export function SourceRoll({ what = false, step = 1.4 }: { what?: boolean; step?: number }) {
  return (
    <span className="srch-slot" style={{ "--n": SOURCES.length, "--step": `${step}s` } as CSSProperties}>
      <span className="srch-strip">
        {[...SOURCES, SOURCES[0]].map((s, i) => (
          <span key={i} className="srch-item">
            {"brand" in s.logo
              ? <span className="srch-ic" style={{ "--c": BRAND_BG[s.logo.brand] } as CSSProperties}><BrandIcon name={s.logo.brand} /></span>
              // eslint-disable-next-line @next/next/no-img-element -- a tiny static logo, no optimisation needed
              : <img className="srch-ic img" src={s.logo.src} alt="" width={20} height={20} />}
            <b>{s.n}</b>
            {what && <span className="srch-what">· {s.what}</span>}
          </span>
        ))}
      </span>
    </span>
  );
}

/* The searching state: "Searching through" with the sources rolling past one at a time (logo and name), then
   Powered by Tavily. With reduced motion the roll stops on the first source. */
export function Searching({ credit = true }: { credit?: boolean }) {
  return (
    <div className="srch" role="status" aria-label="Searching">
      <p className="srch-line" aria-hidden="true">
        <span>Searching through</span>
        <SourceRoll />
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
