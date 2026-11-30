"use client";
import { useEffect, useRef, useState, type PointerEvent as RPE } from "react";
import { leftForClick, leftForOffset, overflows, thumb, type RailView } from "@/lib/rail";

/* Our own scrollbar for a sideways row: a short track with a thumb showing where the row is. Click the track to jump,
   drag the thumb (or anywhere on the track) to scroll. The hit area is always the full 24px high band; only the
   drawing grows while hovered or held. It is a pointer aid only (aria-hidden): the row itself scrolls with the keyboard,
   as each card is a link that brings itself into view on focus. Hidden while the row does not overflow. */
export function Rail({ row, track = 120 }: { row: HTMLElement | null; track?: number }) {
  const [v, setV] = useState<RailView | null>(null);
  const [held, setHeld] = useState(false);
  const drag = useRef<{ x: number; offset: number } | null>(null);

  useEffect(() => {
    const el = row;
    if (!el) return;
    const read = () => setV({ client: el.clientWidth, scroll: el.scrollWidth, left: el.scrollLeft });
    /* The observer also fires once on observe, which takes the first reading. */
    el.addEventListener("scroll", read, { passive: true });
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => { el.removeEventListener("scroll", read); ro.disconnect(); };
  }, [row]);

  if (!v || !overflows(v)) return null;
  const t = thumb(v, track);

  /* Instant, so a click followed by a drag never fights a smooth scroll, and reduced motion has nothing to turn off. */
  const go = (left: number) => row?.scrollTo({ left, behavior: "instant" });
  const down = (e: RPE<HTMLDivElement>) => {
    if (!row || e.button !== 0) return;
    e.preventDefault();
    const x = e.clientX - e.currentTarget.getBoundingClientRect().left;
    const onThumb = x >= t.offset && x <= t.offset + t.size;
    /* Snapping would fight the pointer, so it is off while held (.rail.held, in CSS) and the row settles on a card when let go. */
    if (!onThumb) go(leftForClick(v, track, x));
    drag.current = { x: e.clientX, offset: onThumb ? t.offset : Math.min(track - t.size, Math.max(0, x - t.size / 2)) };
    e.currentTarget.setPointerCapture(e.pointerId);
    setHeld(true);
  };
  const move = (e: RPE<HTMLDivElement>) => {
    if (!drag.current) return;
    go(leftForOffset(v, track, drag.current.offset + e.clientX - drag.current.x));
  };
  const up = () => {
    drag.current = null;
    setHeld(false);
  };

  return (
    <div className={"rail" + (held ? " held" : "")} style={{ width: track }} aria-hidden="true"
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onLostPointerCapture={up}>
      <span className="rail-tr" />
      <span className="rail-th" style={{ width: t.size, transform: `translateX(${t.offset}px)` }} />
    </div>
  );
}
