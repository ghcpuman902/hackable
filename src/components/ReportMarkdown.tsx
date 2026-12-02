"use client";

import { Children, Fragment, isValidElement, type ReactNode } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import PagePreview from "./PagePreview";
import { ArrowRight, Info, Lightbulb, ShieldAlert, TriangleAlert } from "lucide-react";
import { findingsFor, isFollowOn, type FactSource, type Finding, type Severity } from "@/lib/findings";
import { parseReport } from "@/lib/report-md";
import { shownRefs, type ShownRef } from "@/lib/report-refs";
import { NebiusCredit } from "./Credits";
import { SourceSheet } from "./SourceSheet";
import { PatternOpenLink } from "./PatternSheet";
import { PATTERN_IDS } from "@/lib/pattern-link";
import type { PatternId } from "@/lib/patterns";
import { Lucide } from "./icons";
import { BRAND_BG, BrandIcon } from "./brand-icons";
import { logoFor, SAMPLE } from "@/lib/source-logo";
import type { GravatarPreview } from "@/lib/synthetic";
import { firstStep, foundFor, topFact, type FoundFact } from "@/lib/found-facts";
import type { CSSProperties } from "react";
import type { SourceGroup } from "@/lib/report-sources";
import "./report-markdown.css";

const ALERT = {
  WARNING: { Icon: TriangleAlert, cls: "leak" },
  CAUTION: { Icon: ShieldAlert, cls: "scam" },
  TIP: { Icon: Lightbulb, cls: "tip" },
  NOTE: { Icon: Info, cls: "note" },
} as const;
type AlertType = keyof typeof ALERT;

const text = (n: ReactNode): string => Children.toArray(n).map((c) => (typeof c === "string" ? c : isValidElement<{ children?: ReactNode }>(c) ? text(c.props.children) : "")).join("");

/* Split "#Tag" words in plain text into pills. */
function withTags(children: ReactNode): ReactNode {
  return Children.map(children, (c) => {
    if (typeof c !== "string") return c;
    return c.split(/(#[A-Za-z][\w]*)/g).map((part, i) => (/^#[A-Za-z]/.test(part) ? <span key={i} className="rm-tag">{part}</span> : part));
  });
}

const components: Components = {
  p: ({ children }) => {
    const first = Children.toArray(children)[0];
    const bold = isValidElement(first) && first.type === "strong";
    return <p className={bold ? "rm-lead" : "rm-body"}>{withTags(children)}</p>;
  },
  strong: ({ children }) => <strong>{withTags(children)}</strong>,
  /* Links to our own pages stay in this tab; sources open in a new one. */
  a: ({ href, children }) => href?.startsWith("/")
    ? <a className="rm-chip" href={href}>{children}</a>
    : <a className="rm-chip" href={href} target="_blank" rel="noopener noreferrer">{children}</a>,
  blockquote: ({ children }) => {
    const kids = Children.toArray(children).filter((c) => isValidElement(c));
    const first = kids[0];
    const raw = first && isValidElement<{ children?: ReactNode }>(first) ? text(first.props.children) : "";
    const m = raw.match(/^\s*\[!(\w+)\]/);
    const type = (m && m[1].toUpperCase() in ALERT ? m[1].toUpperCase() : "NOTE") as AlertType;
    const { Icon, cls } = ALERT[type];
    /* Drop the "[!TYPE]" marker from the first paragraph's first string. */
    const stripped = kids.map((k, i) => {
      if (i !== 0 || !isValidElement<{ children?: ReactNode }>(k) || !m) return k;
      const parts = Children.toArray(k.props.children);
      if (typeof parts[0] === "string") parts[0] = parts[0].replace(/^\s*\[!\w+\]\s*/, "");
      return <p key="first" className="rm-lead">{withTags(parts)}</p>;
    });
    return (
      <aside className={`rm-card rm-${cls}`}>
        <Icon className="rm-icon" aria-hidden size={20} />
        <div className="rm-card-body">{stripped}</div>
      </aside>
    );
  },
};

/* A source's logo: the service's own mark, a glyph for our pages, or the site's favicon through /api/icon. */
export function SourceLogo({ url }: { url: string }) {
  const l = logoFor(url);
  if ("brand" in l) return <span className="src-logo br" style={{ "--c": BRAND_BG[l.brand] } as CSSProperties} aria-hidden="true"><BrandIcon name={l.brand} /></span>;
  // eslint-disable-next-line @next/next/no-img-element -- a 16px logo, no optimisation needed
  if ("src" in l) return <img className="src-logo" src={l.src} alt="" width={16} height={16} loading="lazy" />;
  return <span className="src-logo gl" aria-hidden="true"><Lucide name={l.glyph} w={2.25} /></span>;
}

/* One reference, with its logo: a source sheet opens in place, our own pages stay in this tab, sources open in a new one. */
function RefLink({ r, sourceGroups, className }: { r: ShownRef; sourceGroups: SourceGroup[]; className?: string }) {
  const group = r.url.startsWith("source-sheet:") ? sourceGroups.find((g) => `source-sheet:${g.id}` === r.url) : undefined;
  const logo = <SourceLogo url={r.url} />;
  if (group) return <SourceSheet group={group} icon={logo} />;
  /* A reference to one of our patterns (/patterns#id) opens that pattern's sheet where the reader is. */
  const pattern = /^\/patterns#([a-z0-9-]+)$/.exec(r.url)?.[1];
  if (r.internal && pattern && Object.hasOwn(PATTERN_IDS, pattern)) return <PatternOpenLink id={pattern as PatternId} className={className}>{logo}{r.label}</PatternOpenLink>;
  if (r.internal) return <a className={className} href={r.url}>{logo}{r.label}</a>;
  const a = <a className={className} href={r.url} target="_blank" rel="noopener noreferrer">{logo}{r.label}</a>;
  /* A source page previews on hover like the "Is this you?" pills; a lookup address or a sample fact keeps the plain link. */
  return /^https:\/\//.test(r.url) ? <PagePreview href={r.url} title={r.label} icon={<SourceLogo url={r.url} />}>{a}</PagePreview> : a;
}

/* What the public Gravatar profile shows: photo, name, place, bio and linked accounts, linking to the profile. */
function GravatarCard({ g }: { g: GravatarPreview }) {
  const avatar = g.avatar ? `/api/icon?avatar=${encodeURIComponent(g.avatar.replace(/\?.*$/, "") + "?s=96&d=404")}` : null;
  return (
    <div className="gv">
      <p className="gv-cap"><SourceLogo url="https://gravatar.com/" />{g.url ? <a href={g.url} target="_blank" rel="noopener noreferrer">Your public Gravatar profile</a> : "Your public Gravatar profile"}</p>
      <div className="gv-top">
        {/* eslint-disable-next-line @next/next/no-img-element -- a small proxied photo */}
        {avatar ? <img className="gv-av" src={avatar} alt="" width={44} height={44} /> : <span className="gv-av none" aria-hidden="true"><BrandIcon name="gravatar" /></span>}
        <div className="gv-who">
          <b>{g.name ?? "Gravatar profile"}</b>
          <span>{[g.location, g.url && g.url.replace(/^https:\/\/(www\.)?/, "")].filter(Boolean).join(" · ")}</span>
        </div>
      </div>
      {g.bio && <p className="gv-bio">{g.bio}</p>}
      {g.accounts.length > 0 && (
        <ul className="gv-acc" aria-label="Linked accounts">
          {g.accounts.map((a, i) => <li key={i}>{a.url ? <a href={a.url} target="_blank" rel="noopener noreferrer"><SourceLogo url={a.url} />{a.label}</a> : <span>{a.label}</span>}</li>)}
        </ul>
      )}
    </div>
  );
}

/* Each severity's big glyph (an alarm, a warning, a bulb, an info mark) and its accent class. */
const SEVERITY: Record<Severity, { glyph: string; cls: string }> = {
  high: { glyph: "siren", cls: "high" }, medium: { glyph: "triangle-alert", cls: "medium" },
  low: { glyph: "info", cls: "low" }, tip: { glyph: "lightbulb", cls: "tip" },
};

/* A finding: everything left aligned in one card in the shared card style. A short bold headline, one or two lighter
   sentences, the action set apart in its own white box, and the sources as small pills. Severity is a large glyph in
   its accent colour with a white fill, floating up from the bottom right corner and clipped by the card, behind the text. */
/* found: what the checks found that this card is about, written in code from the scan (found-facts.ts). It leads the
   card, before what it means and any warning, so every risk shows its evidence first. */
function FindingCard({ f, sources, sourceGroups, gravatar, found, upgraded = false }: { upgraded?: boolean; f: Finding; sources: FactSource[]; sourceGroups: SourceGroup[]; gravatar?: GravatarPreview; found?: FoundFact | null }) {
  const { glyph, cls } = SEVERITY[f.severity];
  const cited = f.sourceIds.map((id) => sources.find((s) => s.id === id)).filter((s): s is FactSource => !!s);
  /* The found fact's own page or lookup leads the links, so the evidence line always has its source under it. */
  const refs = shownRefs([...(found?.label ? [{ url: found.url, label: found.label }] : []), ...cited]);
  return (
    <aside className={`fc mk-card fc-${cls}${upgraded ? " fc-up" : ""}`}>
      <span className="fc-glyph" aria-hidden="true"><Lucide name={glyph} w={1.75} fill /></span>
      <h3 className="fc-h">{f.headline}</h3>
      {found && <p className="fc-found" title={found.url === SAMPLE ? "Sample data: this person is made up" : undefined}><SourceLogo url={found.url} /><span>{found.text}</span></p>}
      {f.detail && <p className="fc-d">{f.detail}</p>}
      {gravatar && <GravatarCard g={gravatar} />}
      {refs.length > 0 && (
        <ul className="fc-src" aria-label="Sources">
          {refs.map((r, j) => <li key={`${r.url}-${j}`}><RefLink r={r} sourceGroups={sourceGroups} /></li>)}
        </ul>
      )}
    </aside>
  );
}

/* Each blank line separated block is one group: the block, then its references under it, outside the card. */
/* findings: pass two's typed cards (findings.ts). They are checked again against this markdown; without them, or if they
   no longer fit, every card is laid out from the markdown itself, so the design is the same either way. */
/* gravatar: the public profile the scan found; its preview shows in the first card that cites the Gravatar profile. */
/* upgrades: a live report, whose plain cards show first and fade into pass two's cards when they arrive. */
/* found: the facts the scan found (or a preset's own), each risk card leading with the one it is about; never the tip. */
export default function ReportMarkdown({ markdown, credit = false, sourceGroups = [], findings, gravatar, found = [], upgrades = false }: { upgrades?: boolean; markdown: string; credit?: boolean; sourceGroups?: SourceGroup[]; findings?: unknown; gravatar?: GravatarPreview; found?: readonly FoundFact[] }) {
  const blocks = parseReport(markdown).blocks;
  const laid = findingsFor(markdown, findings);
  /* Each fact leads one card at most, in card order, so two cards never open with the same line. */
  const leadFacts = new Map<Finding, FoundFact | null>();
  const used = new Set<FoundFact>();
  for (const f of laid.findings) {
    const fact = f.severity === "tip" ? null
      : foundFor(`${f.headline} ${f.detail}`, f.sourceIds.map((id) => laid.sources.find((x) => x.id === id)?.url ?? ""), found.filter((x) => !used.has(x)));
    if (fact) used.add(fact);
    leadFacts.set(f, fact);
  }
  const foundOf = (f: Finding) => leadFacts.get(f) ?? null;
  /* One step for the whole report, after the cards: written in code from the most serious finding, else the tip's own step
     (pass two's, or the plain card's last sentence). No card carries a step of its own. */
  const tipAction = laid.findings.find((f) => f.severity === "tip")?.action ?? findingsFor(markdown).findings.find((f) => f.severity === "tip")?.action;
  /* A live report's step comes from the scan; a preset's hand written tip already holds its step. */
  const first = !laid.findings.length ? null : (upgrades ? firstStep(topFact(found)) : null) ?? tipAction ?? null;
  const lastCard = blocks.reduce((at, b, i) => (b.kind === "card" && !isFollowOn(blocks, i) ? i : at), -1);
  const isGravatar = (url = "") => /^https:\/\/([\w-]+\.)?gravatar\.com\//i.test(url);
  const cited = laid.findings.findIndex((f) => f.sourceIds.some((id) => isGravatar(laid.sources.find((x) => x.id === id)?.url)));
  /* The preview sits in the card that leads with the Gravatar fact, else the first card citing or naming Gravatar. */
  const leads = laid.findings.findIndex((f) => foundOf(f)?.topic === "gravatar");
  const gravatarAt = !gravatar ? -1 : leads >= 0 ? leads : cited >= 0 ? cited : laid.findings.findIndex((f) => /gravatar/i.test(`${f.headline} ${f.detail}`));
  let card = 0;
  const groups = blocks.map((b) => ({ clean: b.markdown, refs: shownRefs(b.refs) }));
  /* The Nebius credit closes the first section: the lead line and the paragraph under it, or the lead alone. */
  const creditAt = credit && groups.length ? (blocks[1]?.kind === "para" && !blocks[0].markdown.startsWith(">") ? 1 : 0) : -1;
  /* No card is about the Gravatar profile: its preview goes under the paragraph that cites it, else under the opening section. */
  const citedPara = groups.findIndex((g, i) => blocks[i].kind !== "card" && g.refs.some((r) => isGravatar(r.url)));
  const gravatarPara = !gravatar || gravatarAt >= 0 ? -1 : citedPara >= 0 ? citedPara : Math.max(creditAt, 0);
  return (
    <div className="rm">
      {groups.map((g, i) => isFollowOn(blocks, i) ? null : blocks[i].kind === "card" && laid.findings[card] ? (
        <div className="rm-group" key={i}>
          <FindingCard key={laid.by} upgraded={upgrades && laid.by === "model"} f={laid.findings[card]} sources={laid.sources} sourceGroups={sourceGroups} found={foundOf(laid.findings[card])} gravatar={card++ === gravatarAt ? gravatar : undefined} />
          {i === creditAt && <NebiusCredit />}
          {i === lastCard && first && <p className="fc-a rm-first"><ArrowRight aria-hidden size={16} strokeWidth={2.25} /><span><b>Do this first:</b> {first}</span></p>}
        </div>
      ) : (
        <div className="rm-group" key={i}>
          <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>{g.clean}</ReactMarkdown>
          {g.refs.length > 0 && (
            <div className="rm-refs">
              {g.refs.map((r, j) => (
                <Fragment key={`${r.url}-${j}`}>
                  {j > 0 && " "}
                  <span className="rm-ref">
                  {j > 0 && "· "}
                  <RefLink r={r} sourceGroups={sourceGroups} />
                  </span>
                </Fragment>
              ))}
            </div>
          )}
          {i === gravatarPara && gravatar && <GravatarCard g={gravatar} />}
          {i === creditAt && <NebiusCredit />}
        </div>
      ))}
    </div>
  );
}
