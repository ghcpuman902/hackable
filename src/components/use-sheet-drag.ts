"use client";
import { useEffect, type RefObject } from "react";

/* Drag the phone sheet down to close it. The grip at the top takes a pointer (finger or mouse); the content takes a
   downward swipe too, but only from the top of its scroll, so scrolling the text is never mistaken for a close.
   Off on desktop, where the sheet is a modal. Letting go past about a hundred pixels, or after a quick flick, closes. */
export function useSheetDrag(panelRef: RefObject<HTMLElement | null>, gripRef: RefObject<HTMLElement | null>, onClose: () => void, active: boolean) {
  useEffect(() => {
    const panel = panelRef.current;
    const grip = gripRef.current;
    if (!panel || !grip || !active) return;
    panel.style.transform = "";
    const phone = matchMedia("(max-width: 639.98px)");
    let startY = 0, dy = 0, startT = 0, dragging = false, armed = false;

    const move = (y: number) => { dy = Math.max(0, y - startY); panel.style.transform = dy ? `translateY(${dy}px)` : ""; };
    const begin = (y: number) => { startY = y; dy = 0; startT = performance.now(); dragging = true; panel.classList.add("ps-dragging"); };
    const end = () => {
      armed = false;
      if (!dragging) return;
      dragging = false;
      panel.classList.remove("ps-dragging");
      const speed = dy / Math.max(1, performance.now() - startT);
      if (dy > 110 || (dy > 40 && speed > 0.5)) onClose();
      else panel.style.transform = "";
    };

    const down = (e: PointerEvent) => { if (!phone.matches) return; grip.setPointerCapture(e.pointerId); begin(e.clientY); };
    const pointerMove = (e: PointerEvent) => { if (dragging) move(e.clientY); };
    grip.addEventListener("pointerdown", down);
    grip.addEventListener("pointermove", pointerMove);
    grip.addEventListener("pointerup", end);
    grip.addEventListener("pointercancel", end);

    const scroller = () => panel.querySelector<HTMLElement>(".ps-scroll");
    const touchStart = (e: TouchEvent) => {
      const s = scroller();
      armed = phone.matches && e.touches.length === 1 && !!s && s.contains(e.target as Node) && s.scrollTop <= 0;
      if (armed) startY = e.touches[0].clientY;
    };
    const touchMove = (e: TouchEvent) => {
      const y = e.touches[0]?.clientY ?? 0;
      if (!dragging && armed) {
        if (y - startY < -4) armed = false;
        else if (y - startY > 8) begin(y - 8);
      }
      if (dragging) { e.preventDefault(); move(y); }
    };
    panel.addEventListener("touchstart", touchStart, { passive: true });
    panel.addEventListener("touchmove", touchMove, { passive: false });
    panel.addEventListener("touchend", end);
    panel.addEventListener("touchcancel", end);
    return () => {
      grip.removeEventListener("pointerdown", down);
      grip.removeEventListener("pointermove", pointerMove);
      grip.removeEventListener("pointerup", end);
      grip.removeEventListener("pointercancel", end);
      panel.removeEventListener("touchstart", touchStart);
      panel.removeEventListener("touchmove", touchMove);
      panel.removeEventListener("touchend", end);
      panel.removeEventListener("touchcancel", end);
      panel.classList.remove("ps-dragging");
    };
  }, [panelRef, gripRef, onClose, active]);
}
