"use client";

import { useEffect, useState } from "react";
import { Check, Copy, Link2, Share } from "lucide-react";
import { GUIDE_PATH, buildAgentPrompt, type PromptContext } from "../lib/agent-prompt";
import "./share-report.css";

/* How long ago a saved report was made, in words. */
export function ago(at: number, now = Date.now()): string {
  const min = Math.floor(Math.max(0, now - at) / 60_000);
  if (min < 1) return "just now";
  if (min < 60) return `${min} minute${min === 1 ? "" : "s"} ago`;
  const h = Math.floor(min / 60);
  return `${h} hour${h === 1 ? "" : "s"} ago`;
}

/* Two equal pills under the report: "Copy prompt" (a note to paste into the person's own AI assistant, which points at
   the guide hosted on this site; a tiny link under it opens that guide) and "Share report". "Share report" everywhere
   (the report is full of links, so "Copy link" read as one of them). On a phone it opens the share sheet; elsewhere it
   copies the link and says so. The link holds only the report's id (or, for a sample person, their public name), never
   what was searched. The prompt holds only labels the report already shows (see agent-prompt.ts). */
export function ShareReport({ url, context }: { url: string; context?: PromptContext | null }) {
  /* Shown only in a finished report, which never renders on the server, so the browser can be asked straight away. */
  const [sheet] = useState(() => typeof navigator !== "undefined" && typeof navigator.share === "function" && matchMedia("(pointer: coarse)").matches);
  const [done, setDone] = useState<"" | "link" | "prompt">("");
  useEffect(() => { if (!done) return; const t = setTimeout(() => setDone(""), 2000); return () => clearTimeout(t); }, [done]);
  const copy = async (text: string, what: "link" | "prompt", ask: string) => {
    try { await navigator.clipboard.writeText(text); setDone(what); } catch { prompt(ask, text); }
  };
  const go = async () => {
    if (sheet) { await navigator.share({ title: "My Hackable report", url }).catch(() => undefined); return; }
    await copy(url, "link", "Copy this link");
  };
  const promptText = buildAgentPrompt(context);
  const ShareIcon = done === "link" ? Check : sheet ? Share : Link2;
  const PromptIcon = done === "prompt" ? Check : Copy;
  return (
    <div className="share">
      <div className="share-row">
        <div className="share-col">
          <button type="button" className="pill prompt-btn" onClick={() => copy(promptText, "prompt", "Copy this prompt")} data-prompt={promptText}>
            <PromptIcon aria-hidden className="share-ic" />{done === "prompt" ? "Prompt copied" : "Copy prompt"}
          </button>
          <a className="share-guide" href={GUIDE_PATH} target="_blank" rel="noopener">Read the guide it uses</a>
        </div>
        <div className="share-col">
          <button type="button" className="pill share-btn" onClick={go} data-url={url}>
            <ShareIcon aria-hidden className="share-ic" />{done === "link" ? "Link copied" : "Share report"}
          </button>
        </div>
      </div>
      <span className="share-note" role="status">
        {done === "link" ? "Anyone with the link can see this report for up to 12 hours from when it ran."
          : done === "prompt" ? "Paste it into your AI assistant. It has no passwords or personal details." : ""}
      </span>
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
