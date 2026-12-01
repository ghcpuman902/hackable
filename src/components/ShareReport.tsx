"use client";

import { useEffect, useState } from "react";
import { Check, Link2, Share } from "lucide-react";
import "./share-report.css";

/* How long ago a saved report was made, in words. */
export function ago(at: number, now = Date.now()): string {
  const min = Math.floor(Math.max(0, now - at) / 60_000);
  if (min < 1) return "just now";
  if (min < 60) return `${min} minute${min === 1 ? "" : "s"} ago`;
  const h = Math.floor(min / 60);
  return `${h} hour${h === 1 ? "" : "s"} ago`;
}

/* One pill under the report, "Share report" everywhere (the report is full of links, so "Copy link" read as one of
   them). On a phone it opens the share sheet; elsewhere it copies the link and says so. The link holds only
   the report's id (or, for a sample person, their public name), never what was searched. */
export function ShareReport({ url }: { url: string }) {
  /* Shown only in a finished report, which never renders on the server, so the browser can be asked straight away. */
  const [sheet] = useState(() => typeof navigator !== "undefined" && typeof navigator.share === "function" && matchMedia("(pointer: coarse)").matches);
  const [copied, setCopied] = useState(false);
  useEffect(() => { if (!copied) return; const t = setTimeout(() => setCopied(false), 2000); return () => clearTimeout(t); }, [copied]);
  const go = async () => {
    if (sheet) { await navigator.share({ title: "My Hackable report", url }).catch(() => undefined); return; }
    try { await navigator.clipboard.writeText(url); setCopied(true); } catch { prompt("Copy this link", url); }
  };
  const Icon = copied ? Check : sheet ? Share : Link2;
  return (
    <div className="share">
      <button type="button" className="pill share-btn" onClick={go} data-url={url}>
        <Icon aria-hidden className="share-ic" />{copied ? "Link copied" : "Share report"}
      </button>
      <span className="share-note" role="status">{copied ? "Anyone with the link can see this report for up to 12 hours from when it ran." : ""}</span>
    </div>
  );
}

/* The quiet way to a fresh scan: a small text link at the very bottom. A saved report also says how old it is. */
export function RunAgain({ at, onRun }: { at?: number; onRun: () => void }) {
  const [now] = useState(() => Date.now());
  return (
    <p className="run-again">
      {at && now ? <>Saved report from {ago(at, now)}. </> : null}
      <button type="button" onClick={onRun}>Run again</button>
    </p>
  );
}
