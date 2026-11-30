"use client";

import type { CSSProperties, ReactNode } from "react";
import { Lucide } from "./icons";
import { BRAND_BG, BrandIcon, type Brand } from "./brand-icons";
import type { SugCat } from "@/lib/suggest";
import type { Opt } from "@/lib/suggest-list";
import { Searching } from "./Searching";

/* The suggestion list under the search box. Rows and actions are built in lib/suggest-list.ts. */
export type { Opt };

const BRAND_OF: Record<SugCat, Brand | null> = { linkedin: "linkedin", github: "github", instagram: "instagram", web: null };

/* A photo, when there is one, covers the source icon in the same fixed square, so nothing moves when it loads;
   if it fails it hides and the icon shows. A small source badge stays on the photo. */
function Icon({ brand, img }: { brand: Brand | null; img?: string }) {
  const glyph = brand ? <BrandIcon name={brand} /> : <Lucide name="globe" w={2} />;
  return (
    <span className={"sg-ic" + (img ? " has-img" : "")} style={{ "--c": brand ? BRAND_BG[brand] : "#00a5ef" } as CSSProperties}>
      {glyph}
      {img && (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={img} alt="" width={30} height={30} loading="lazy" decoding="async" referrerPolicy="no-referrer"
            onError={(e) => { e.currentTarget.parentElement?.classList.remove("has-img"); e.currentTarget.remove(); }} />
          <span className="sg-bd">{glyph}</span>
        </>
      )}
    </span>
  );
}

export function Suggest({ opts, active, added, loading, onPick, onHover }: {
  opts: Opt[]; active: number; added: (o: Opt) => boolean; loading: boolean;
  onPick: (i: number) => void; onHover: (i: number) => void;
}) {
  const row = (o: Opt, body: ReactNode, i: number, cls = "") => (
    <li key={i} id={`sg-${i}`} role="option" aria-selected={i === active} aria-disabled={o.kind === "empty" || o.kind === "nomore" || o.kind === "searching" || (o.kind === "more" && o.loading) || undefined}
      className={`sg-row ${cls}${i === active ? " on" : ""}`}
      onPointerDown={(e) => e.preventDefault()} onMouseMove={() => onHover(i)}
      onClick={() => o.kind !== "empty" && o.kind !== "nomore" && o.kind !== "searching" && !(o.kind === "more" && o.loading) && onPick(i)}>
      {body}
    </li>
  );
  return (
    <ul id="sg-list" role="listbox" aria-label="Suggestions" aria-busy={loading || undefined} className="sg" onPointerDown={(e) => e.preventDefault()}>
      {opts.map((o, i) => {
        switch (o.kind) {
          case "add": {
            const on = added(o);
            return row(o, <>
              <Icon brand={BRAND_OF[o.cat]} img={o.img} />
              <span className="sg-tx"><b>{o.title}</b><span>{o.detail}</span></span>
              <span className={"sg-add" + (on ? " ok" : "")} aria-label={on ? "Added" : "Add"}><Lucide name={on ? "check" : "plus"} /></span>
            </>, i, on ? "added" : "");
          }
          case "site":
            return row(o, <><Icon brand={o.brand} /><span className="sg-tx"><b>{o.title}</b><span>{o.prefix}</span></span></>, i);
          case "prefix": {
            const on = !o.insert && added(o);
            return row(o, <>
              <Icon brand={o.brand} />
              <span className="sg-tx"><b>{o.value}</b></span>
              {!o.insert && <span className={"sg-add" + (on ? " ok" : "")} aria-label={on ? "Added" : "Add"}><Lucide name={on ? "check" : "plus"} /></span>}
            </>, i, on ? "added" : "");
          }
          case "email": {
            const on = added(o);
            return row(o, <>
              <span className="sg-ic" style={{ "--c": "var(--danger)" } as CSSProperties}><Lucide name="mail" w={2} /></span>
              <span className="sg-tx"><b>{o.value}</b><span title={o.source}>{/\/commit\//.test(o.source) ? `In public ${o.host === "github.com" ? "GitHub" : o.host} commits` : `Public on ${o.host}`}</span></span>
              <span className={"sg-add" + (on ? " ok" : "")} aria-label={on ? "Added" : "Add"}><Lucide name={on ? "check" : "plus"} /></span>
            </>, i, "email" + (on ? " added" : ""));
          }
          case "more":
            return row(o, <><span className="sg-ic plain"><Lucide name="chevron-down" /></span><span className="sg-tx"><b>{o.loading ? "Finding more…" : "Show more"}</b></span></>, i, "util sg-more");
          case "all":
            return row(o, <span className="sg-tx"><b>Add all</b></span>, i, "util sg-all");
          case "searching":
            return row(o, <Searching />, i, "quiet searching");
          case "empty":
            return row(o, <span className="sg-tx quiet">No matching profiles</span>, i, "quiet");
          case "nomore":
            return row(o, <span className="sg-tx quiet">No more results found</span>, i, "quiet");
        }
      })}
    </ul>
  );
}
