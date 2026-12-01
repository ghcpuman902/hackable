"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { scrub, snippetOf } from "@/lib/maybe-groups";
import "./page-preview.css";

/* A source pill that shows a small preview of its page on hover or keyboard focus, after a short wait. The page is framed
   only when its own headers allow it (/api/frame) and the frame may run no scripts or forms and sends no referrer.
   Otherwise, and while it loads, a card of what we already hold: title, snippet, site and icon. Nothing loads until the
   pointer rests on a pill, and touch screens get no preview: a tap opens the link as before. */
const OPEN_MS = 450;
const CLOSE_MS = 150;
const verdicts = new Map<string, Promise<boolean>>();
/* Only plain page addresses are checked; a lookup with a query (an email or username in it) is never fetched again. */
const frameable = (url: string) => {
  if (!/^https:\/\/[^/?#]+(\/[^?#]*)?$/.test(url)) return Promise.resolve(false);
  if (!verdicts.has(url)) verdicts.set(url, fetch(`/api/frame?url=${encodeURIComponent(url)}`).then((r) => r.json()).then((v: { frame?: boolean }) => v.frame === true).catch(() => false));
  return verdicts.get(url)!;
};
const host = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return ""; } };
const canHover = () => typeof window !== "undefined" && window.matchMedia("(hover: hover) and (pointer: fine)").matches;

type Place = { x: "left" | "right"; y: "below" | "above" };

export default function PagePreview({ href, title, snippet, icon, children }: { href: string; title: string; snippet?: string; icon: ReactNode; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [frame, setFrame] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [place, setPlace] = useState<Place>({ x: "left", y: "below" });
  const wrap = useRef<HTMLSpanElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const show = () => {
    if (!canHover()) return;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const r = wrap.current?.getBoundingClientRect();
      if (r) setPlace({ x: r.left + 336 > window.innerWidth ? "right" : "left", y: window.innerHeight - r.bottom < 250 && r.top > 250 ? "above" : "below" });
      setOpen(true);
      frameable(href).then(setFrame);
    }, OPEN_MS);
  };
  const hide = (now = false) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => { setOpen(false); setLoaded(false); }, now ? 0 : CLOSE_MS);
  };
  const t = scrub(title) || host(href);
  const s = snippetOf(snippet);

  return (
    <span ref={wrap} className="pv-wrap" onPointerEnter={(e) => e.pointerType === "mouse" && show()} onPointerLeave={() => hide()}
      onFocus={show} onBlur={() => hide(true)} onKeyDown={(e) => e.key === "Escape" && hide(true)}>
      {children}
      {open && (
        <span className={`pv pv-${place.x} pv-${place.y}`} role="tooltip" data-frame={frame ? (loaded ? "shown" : "loading") : "card"}>
          <span className="pv-card">
            <span className="pv-site">{icon}{host(href)}</span>
            <span className="pv-title">{t}</span>
            {s && <span className="pv-snip">{s}</span>}
          </span>
          {frame && (
            <span className={`pv-frame${loaded ? " on" : ""}`}>
              <iframe src={href} title={`Preview of ${t}`} sandbox="" referrerPolicy="no-referrer" loading="lazy" tabIndex={-1} aria-hidden="true" onLoad={() => setLoaded(true)} />
            </span>
          )}
        </span>
      )}
    </span>
  );
}
