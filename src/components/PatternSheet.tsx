"use client";
/* The pattern sheet: one dialog for every scam pattern, a bottom sheet on phones and a centred modal on desktop.
   Cards on the report and on /patterns open it in place instead of leaving the page. The sheet's own address is
   /patterns?pattern=<id>, which opens it on load, and the older /patterns#<id> opens it too. Back closes it. */

import dynamic from "next/dynamic";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type AnchorHTMLAttributes, type MouseEvent, type ReactNode } from "react";
import { X } from "lucide-react";
import { ModalDialog } from "./ModalDialog";
import { useSheetDrag } from "./use-sheet-drag";
import { patternHref, patternIdFromLocation, PATTERN_STATE_KEY } from "@/lib/pattern-link";
import type { PatternId } from "@/lib/patterns";
import "./pattern-sheet.css";

const PatternSheetBody = dynamic(() => import("./PatternSheetBody"), { ssr: false, loading: () => <div className="ps-loading" aria-hidden="true" /> });
const preload = () => { void import("./PatternSheetBody"); };

type Sheet = { open: (id: PatternId, from?: HTMLElement | null) => void };

/* Without a provider (a page rendered on its own) a card still works: it goes to the sheet's own address. */
const Fallback: Sheet = { open: (id) => { location.assign(patternHref(id)); } };
const SheetContext = createContext<Sheet>(Fallback);
export const usePatternSheet = (): Sheet => useContext(SheetContext);

const onPatternsPage = () => /^\/patterns\/?$/.test(location.pathname);

export function PatternSheetProvider({ children }: { children: ReactNode }) {
  const [id, setId] = useState<PatternId | null>(null);
  const idRef = useRef<PatternId | null>(null);
  const opener = useRef<HTMLElement | null>(null);
  /* True while the top history entry is one this sheet added, so closing can step back instead of piling up entries. */
  const pushed = useRef(false);

  const show = useCallback((next: PatternId | null) => { idRef.current = next; setId(next); }, []);

  const open = useCallback((next: PatternId, from?: HTMLElement | null) => {
    opener.current = from ?? (document.activeElement instanceof HTMLElement ? document.activeElement : null);
    /* On /patterns the address becomes the shareable one. Anywhere else (a report, whose address holds the person's own
       search) it stays as it is, and only a history entry is added so Back closes the sheet. */
    const url = onPatternsPage() ? patternHref(next) : location.pathname + location.search + location.hash;
    history.pushState({ [PATTERN_STATE_KEY]: next }, "", url);
    pushed.current = true;
    show(next);
  }, [show]);

  const close = useCallback(() => {
    if (pushed.current) {
      /* The popstate this causes closes the sheet. */
      pushed.current = false;
      history.back();
    } else {
      /* Opened by a link: drop the pattern from the address without leaving the page. */
      if (onPatternsPage() && patternIdFromLocation(location)) history.replaceState(history.state, "", "/patterns");
      show(null);
    }
    const back = opener.current;
    opener.current = null;
    if (back?.isConnected) requestAnimationFrame(() => back.focus());
  }, [show]);

  /* A link to a pattern opens the sheet on load, and again when the hash changes to one. */
  useEffect(() => {
    const fromAddress = () => {
      const linked = onPatternsPage() ? patternIdFromLocation(location) : null;
      if (linked && linked !== idRef.current) { pushed.current = false; show(linked); }
      if (!linked && !pushed.current && idRef.current && !onPatternsPage()) show(null);
    };
    fromAddress();
    addEventListener("hashchange", fromAddress);
    return () => removeEventListener("hashchange", fromAddress);
  }, [show]);

  /* Back and Forward. Capture phase, so on the home page the search flow's own popstate handler (which would restart the
     report) does not run for a move that only opens or closes the sheet. */
  useEffect(() => {
    const onPop = (event: PopStateEvent) => {
      const stored = (history.state as Record<string, unknown> | null)?.[PATTERN_STATE_KEY];
      const target = typeof stored === "string" ? (stored as PatternId) : onPatternsPage() ? patternIdFromLocation(location) : null;
      if (target === idRef.current) return;
      pushed.current = typeof stored === "string";
      show(target);
      if (!onPatternsPage()) event.stopImmediatePropagation();
    };
    addEventListener("popstate", onPop, true);
    return () => removeEventListener("popstate", onPop, true);
  }, [show]);

  /* Fetch the sheet's content while the browser is idle, so the first tap opens it at once. */
  useEffect(() => {
    const w = window as Window & { requestIdleCallback?: (cb: () => void) => number };
    const t = w.requestIdleCallback ? w.requestIdleCallback(preload) : window.setTimeout(preload, 1500);
    return () => { if (!w.requestIdleCallback) window.clearTimeout(t); };
  }, []);

  const value = useMemo(() => ({ open }), [open]);
  return (
    <SheetContext.Provider value={value}>
      {children}
      <PatternSheet id={id} onClose={close} />
    </SheetContext.Provider>
  );
}

function PatternSheet({ id, onClose }: { id: PatternId | null; onClose: () => void }) {
  const panel = useRef<HTMLDivElement>(null);
  const grip = useRef<HTMLDivElement>(null);
  useSheetDrag(panel, grip, onClose, id !== null);
  return (
    <ModalDialog shown={id !== null} onClose={onClose} titleId="pattern-sheet-title" className="ps">
      <div ref={panel} className="ps-panel">
        <div className="ps-bar">
          <div ref={grip} className="ps-grip" aria-hidden="true"><span /></div>
          <button type="button" className="ps-close" aria-label="Close" onClick={onClose}><X size={20} aria-hidden="true" /></button>
        </div>
        {id !== null && <PatternSheetBody key={id} id={id} onMissing={onClose} />}
      </div>
    </ModalDialog>
  );
}

/* A link to a pattern's sheet. It is a real address (open in a new tab, copy, share), and a plain click opens the sheet. */
export function PatternOpenLink({ id, children, onClick, ...rest }: { id: PatternId; children: ReactNode } & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href">) {
  const sheet = usePatternSheet();
  const click = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    sheet.open(id, e.currentTarget);
  };
  return <a {...rest} href={patternHref(id)} onClick={click}>{children}</a>;
}
