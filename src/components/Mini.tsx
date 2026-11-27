"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { Lucide, Tile } from "./icons";
import { DEMO_EMAIL, type MiniName } from "@/lib/synthetic";
import "./mini.css";

/* When something arrives, in seconds from the moment the Mini scrolls into view. */
const at = (sec: number) => ({ "--at": sec + "s" }) as CSSProperties;
const dx = (v: string) => ({ "--dx": v }) as CSSProperties;

/* Other people's addresses in the leaked list. The names sit under a black bar, so only their length shows. */
const LEAKED: [string, string][] = [
  ["mark.t", "gmail.com"], ["lucy", "outlook.com"], ["a.patel", "proton.me"], ["", ""], ["tom88", "yahoo.co.uk"], ["sam_k", "icloud.com"],
];
const [MINE, MINE_HOST] = DEMO_EMAIL.split("@");

/* Mini animations: markup from 05-search-flow.html. Each plays once when it is mostly on screen, then holds
   its end state (see mini.css). */
export function Mini({ name }: { name: MiniName; who?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { el.classList.add("on"); io.disconnect(); }
    }, { threshold: 0.6 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const cls = (c: string) => `mini ${c}`;

  switch (name) {
    case "flood":
      return (
        <div ref={ref} className={cls("m-flood")} aria-hidden="true">
          <div className="bar">Inbox<span><b></b></span></div>
          <div className="list"><div className="feed"><div className="real">Order confirmed: £2,399</div><div className="stack"></div></div></div>
        </div>
      );
    case "breach":
      return (
        <div ref={ref} className={cls("m-breach")} aria-hidden="true">
          <span className="sh s2" style={at(0)}></span>
          <span className="sh s1" style={at(0.08)}></span>
          <div className="doc">
            <div className="dh">DevForum 2023</div>
            {LEAKED.map(([n, h], i) => (
              <div key={i} className={i === 3 ? "r me" : "r"} style={at(0.45 + i * 0.08)}>
                <span><span className="rd">{i === 3 ? MINE : n}</span>@{i === 3 ? MINE_HOST : h}</span>
              </div>
            ))}
          </div>
          <span className="glass"><Lucide name="search" w={2} /></span>
        </div>
      );
    case "steal":
      return (
        <div ref={ref} className={cls("m-steal")} aria-hidden="true">
          <div className="lap"></div>
          <span className="k" style={{ ...dx("calc(-50% - 68px)"), ...at(0.3) }}>GitHub</span>
          <span className="k" style={{ ...dx("-50%"), ...at(0.8) }}>Slack</span>
          <span className="k" style={{ ...dx("calc(-50% + 68px)"), ...at(1.3) }}>Bank</span>
          <span className="k" style={{ ...dx("-50%"), ...at(1.8), ["--dy" as string]: "-62px" }}>Shop</span>
        </div>
      );
    case "prof":
      return (
        <div ref={ref} className={cls("m-prof")} aria-hidden="true">
          <div className="row">
            <span className="pill a" style={at(0.3)}><span className="nw"><Tile kind="linkedin" />Open to work</span></span>
            <span className="pill a" style={at(0.75)}><span className="nw"><Tile kind="github" />41 repos</span></span>
          </div>
          <div className="row">
            <span className="pill a" style={at(1.2)}>JavaScript</span>
            <span className="pill a" style={at(1.6)}>London</span>
          </div>
          <div className="arrow" style={at(2.2)}></div>
          <div className="lab a" style={at(2.55)}>Senior developer, job hunting</div>
        </div>
      );
  }
}
