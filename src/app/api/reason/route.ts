import { buildLiveMarkdown, formatLive, type LiveRaw } from "@/lib/live-report";
import { getReport, isReportId, saveReason } from "@/lib/report-store";

/* POST { query, findings, pivots, flags, selfFlags }. The answer is newline separated JSON, sent as each pass ends:
   1. { markdown, patterns, profile } as soon as pass one is written, so the page shows the report and its plain cards;
   2. { findings } when pass two is back: its typed cards (findings.ts), or null. The page checks them again and keeps the plain cards if they fail.
   patterns: the deterministic picks (pattern-score.ts), which alone decide the pattern cards under the report.
   Empty markdown means the caller falls back to the rules report. */
/* Pass one (up to 15s) and both tries of pass two (16s together) fit well inside this. */
export const maxDuration = 60;

export async function POST(req: Request) {
  const sent = (await req.json().catch(() => null)) as (LiveRaw & { run?: unknown }) | null;
  if (!sent || typeof sent !== "object" || process.env.SCAN_MODE !== "live") return Response.json({ markdown: "", patterns: [] });
  /* A saved scan (report-store.ts): the report is built from the checks the server stored, not the copy the page sent,
     and saved with them, so a shared report only ever holds what the server found and wrote. */
  const run = isReportId(sent.run) ? sent.run : null;
  const saved = run ? await getReport(run) : undefined;
  const raw: LiveRaw = saved ? { ...sent, findings: saved.outputs, pivots: saved.pivots } : sent;
  const enc = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    async start(c) {
      /* The page may have gone (a newer scan replaced this one); then there is nobody to send to. */
      const send = (o: unknown) => { try { c.enqueue(enc.encode(JSON.stringify(o) + "\n")); } catch { /* closed */ } };
      try {
        const r = await buildLiveMarkdown(raw);
        /* debug: why each pattern was picked. Never shown. */
        send({ markdown: r.markdown, patterns: r.patterns, profile: r.profile, debug: { traits: r.traits, by: r.by, note: r.note, reasons: r.reasons } });
        if (saved) await saveReason(saved.id, { markdown: r.markdown, patterns: r.patterns, profile: r.profile, findings: null });
        if (r.markdown) {
          const pass2 = await formatLive(r.markdown);
          send({ findings: pass2.findings, debug: { format: pass2.why } });
          if (saved) await saveReason(saved.id, { findings: pass2.findings });
        }
      } catch {
        send({ markdown: "", patterns: [] });
      }
      try { c.close(); } catch { /* closed */ }
    },
  });
  return new Response(body, { headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store", "x-accel-buffering": "no" } });
}
