"use client";
import { useEffect, useRef, useState } from "react";

/* The groups as a sticky row of tabs that scrolls sideways, as on a food delivery menu. A tap jumps to the group, and
   the tab of the group in view lights up as the page scrolls. */
export default function PatternTabs({ groups }: { groups: { id: string; title: string }[] }) {
  const [active, setActive] = useState(groups[0]?.id);
  const bar = useRef<HTMLDivElement>(null);
  const jumping = useRef(false);

  useEffect(() => {
    const els = groups.map((g) => document.getElementById(g.id)).filter((e): e is HTMLElement => !!e);
    const pick = () => {
      if (jumping.current) return;
      const line = (bar.current?.getBoundingClientRect().bottom ?? 0) + 24;
      let cur = els[0]?.id;
      for (const el of els) if (el.getBoundingClientRect().top <= line) cur = el.id;
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) cur = els.at(-1)?.id ?? cur;
      setActive(cur);
    };
    pick();
    window.addEventListener("scroll", pick, { passive: true });
    window.addEventListener("resize", pick);
    return () => { window.removeEventListener("scroll", pick); window.removeEventListener("resize", pick); };
  }, [groups]);

  /* Keep the lit tab inside the bar. */
  useEffect(() => {
    const tab = bar.current?.querySelector<HTMLElement>(`[data-id="${active}"]`);
    const row = bar.current?.querySelector<HTMLElement>(".pt-tabs-row");
    if (!tab || !row) return;
    const left = tab.offsetLeft - (row.clientWidth - tab.offsetWidth) / 2;
    row.scrollTo({ left, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [active]);

  const go = (id: string) => (e: React.MouseEvent) => {
    const el = document.getElementById(id);
    if (!el) return;
    e.preventDefault();
    setActive(id);
    jumping.current = true;
    const top = el.getBoundingClientRect().top + window.scrollY - (bar.current?.offsetHeight ?? 0) - 12;
    window.scrollTo({ top, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    history.replaceState(null, "", "#" + id);
    window.setTimeout(() => { jumping.current = false; }, 700);
  };

  return (
    <nav className="pt-tabs" ref={bar} aria-label="Pattern groups">
      <div className="pt-tabs-row">
        {groups.map((g) => (
          <a key={g.id} href={"#" + g.id} data-id={g.id} className="pt-tab" aria-current={active === g.id ? "true" : undefined} onClick={go(g.id)}>{g.title}</a>
        ))}
      </div>
    </nav>
  );
}
