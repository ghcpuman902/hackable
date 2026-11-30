"use client";

import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { SOURCES } from "@/lib/synthetic";
import { BRAND_BG, BrandIcon } from "./brand-icons";

const GAP = 12;

/* Each source rests as a bare logo circle. Hover, keyboard focus or a tap grows it into a pill that names what we
   check there. The pill is absolutely placed over its own 36px slot, so the row never reflows; it grows towards the
   side with more room, and its width is measured so the open and close motion ends exactly at the text. */
export function SourceRow({ prefixes, onPrefix }: { prefixes: Record<string, string>; onPrefix: (prefix: string) => void }) {
  const [open, setOpen] = useState<string | null>(null);
  const touch = useRef(false);
  const row = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!open) return;
    const away = (e: Event) => { if (!row.current?.contains(e.target as Node)) setOpen(null); };
    const esc = (e: globalThis.KeyboardEvent) => { if (e.key === "Escape") setOpen(null); };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", away); document.removeEventListener("keydown", esc); };
  }, [open]);

  /* Pick the side with more room and size the pill to its text, capped to the room left on screen. */
  const fit = (el: HTMLElement) => {
    const r = el.getBoundingClientRect();
    const vw = document.documentElement.clientWidth;
    const right = vw - r.left - GAP, left = r.right - GAP;
    const tx = el.querySelector<HTMLElement>(".src-tx");
    const want = tx ? tx.scrollWidth + 36 + 8 + 14 : 36;
    /* Grow rightwards (reading order) when it fits, else leftwards when that fits, else towards the bigger side. */
    const side = right >= want ? "left" : left >= want ? "right" : right >= left ? "left" : "right";
    el.dataset.side = side;
    el.style.setProperty("--w", `${Math.min(want, Math.max(right, left))}px`);
  };

  return (
    <span className="srow" ref={row}>
      {SOURCES.map((s) => {
        const prefix = prefixes[s.n];
        const isOpen = open === s.n;
        return (
          <button key={s.n} type="button" className="src" data-open={isOpen || undefined}
            aria-label={prefix ? `${s.n}, ${s.what}. Add a ${s.n} profile` : `${s.n}, ${s.what}`}
            onPointerEnter={(e) => fit(e.currentTarget)} onFocus={(e) => fit(e.currentTarget)}
            onPointerDown={(e: PointerEvent<HTMLButtonElement>) => { touch.current = e.pointerType !== "mouse"; fit(e.currentTarget); }}
            onClick={() => {
              /* A tap opens the pill first; a second tap on a profile source then adds its prefix. Mouse and keyboard
                 already see the pill, so a click adds the prefix straight away. */
              if (prefix && (!touch.current || isOpen)) { setOpen(null); onPrefix(prefix); return; }
              setOpen(isOpen ? null : s.n);
            }}>
            <span className="src-pill" aria-hidden>
              {"brand" in s.logo
                ? <span className="ti" style={{ "--c": BRAND_BG[s.logo.brand] } as CSSProperties}><BrandIcon name={s.logo.brand} /></span>
                // eslint-disable-next-line @next/next/no-img-element -- a tiny static logo, no optimisation needed
                : <img className="ti img" src={s.logo.src} alt="" width={20} height={20} />}
              <span className="src-tx"><b>{s.n}</b> · {s.what}</span>
            </span>
          </button>
        );
      })}
    </span>
  );
}
