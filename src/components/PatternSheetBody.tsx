"use client";
/* What the pattern sheet shows. Loaded when the sheet is first wanted, so pages that never open one do not carry the
   catalogue's cases and steps. The scene is the same one the cards use; the wording is the card's own wording
   (fraud-patterns.json), then the steps and dated cases from the catalogue, then further reading by other people. */

import { ArrowUpRight, Check, Link2 } from "lucide-react";
import { useEffect, useState } from "react";
import { PatternScene } from "./pattern-scenes";
import { CATALOGUE_BY_ID } from "@/data/pattern-catalogue";
import { PATTERN_RESOURCES } from "@/data/pattern-resources";
import { PATTERNS, type PatternId } from "@/lib/patterns";
import { patternHref, shortDate } from "@/lib/pattern-link";

const domain = (url: string) => { try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return url; } };

export default function PatternSheetBody({ id, onMissing }: { id: PatternId; onMissing: () => void }) {
  const p = PATTERNS[id];
  const meta = CATALOGUE_BY_ID.get(id);
  const [copied, setCopied] = useState(false);

  useEffect(() => { if (!p) onMissing(); }, [p, onMissing]);
  if (!p) return null;

  const steps = meta?.unfolds?.length ? meta.unfolds : p.steps;
  const cases = [...(meta?.cases ?? [])].sort((a, b) => b.date.localeCompare(a.date));
  const resources = PATTERN_RESOURCES[id] ?? [];

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(new URL(patternHref(id), location.origin).toString());
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    } catch { /* The address is also on the card as a link. */ }
  };

  return (
    <div className="ps-scroll">
      <div className="ps-scene"><PatternScene id={id} /></div>
      <div className="ps-text">
        <h2 id="pattern-sheet-title">{p.name}</h2>
        <p className="ps-one">{p.oneLine}</p>
        <p>{p.explain}</p>

        <section aria-labelledby="ps-h-steps">
          <h3 id="ps-h-steps">How it plays out</h3>
          <ol className="ps-steps">{steps.map((s) => <li key={s}>{s}</li>)}</ol>
        </section>

        <section aria-labelledby="ps-h-do">
          <h3 id="ps-h-do">What to do</h3>
          <p>{p.advice}</p>
        </section>

        {cases.length > 0 && (
          <section aria-labelledby="ps-h-cases">
            <h3 id="ps-h-cases">Real cases</h3>
            <ul className="ps-cases">
              {cases.map((c) => (
                <li key={c.url}>
                  <a href={c.url} target="_blank" rel="noopener noreferrer">
                    <span className="ps-case-meta"><time dateTime={c.date}>{shortDate(c.date)}</time>{" · "}{c.outlet}</span>
                    <span className="ps-case-title">{c.title}</span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section aria-labelledby="ps-h-read" id="ps-resources">
          <h3 id="ps-h-read">Further reading</h3>
          <ul className="ps-links">
            {resources.map((r) => (
              <li key={r.url}>
                <a href={r.url} target="_blank" rel="noopener noreferrer">
                  <span className="ps-link-title">{r.title}</span>
                  <span className="ps-link-site">{r.outlet} · {domain(r.url)}</span>
                  <ArrowUpRight size={18} aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
        </section>

        <div className="ps-share">
          <button type="button" className="ps-copy" onClick={copy}>
            {copied ? <Check size={18} aria-hidden="true" /> : <Link2 size={18} aria-hidden="true" />}
            {copied ? "Link copied" : "Copy link to this pattern"}
          </button>
          <span className="sr-only" role="status">{copied ? "Link copied" : ""}</span>
        </div>
      </div>
    </div>
  );
}
