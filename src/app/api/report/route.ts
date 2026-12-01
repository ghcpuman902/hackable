import { cleanFlags, cleanSelf, findByInput, finishReport, getReport, isReportId, type ReportRecord } from "@/lib/report-store";

/* Saved live reports (report-store.ts). Never indexed, never cached by a browser or the CDN.
   GET ?id=  the report behind a share link.
   POST { finish: { id, flags, selfFlags } }  the page has shown the finished report: keep its flags, let the same input reuse it.
   POST { lookup: "the chips, joined" }  a finished report for this exact input from the last 12 hours, if any.
   A missing or expired report is an ordinary answer ({ report: null }), not an error, so the browser logs nothing. */
const HEADERS = { "cache-control": "private, no-store", "x-robots-tag": "noindex, nofollow" };
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: HEADERS });
const view = (r: ReportRecord) => ({ id: r.id, at: r.at, query: r.query, outputs: r.outputs, pivots: r.pivots, reason: r.reason ?? null, flags: r.flags ?? [], selfFlags: r.selfFlags ?? [] });
export type ReportView = ReturnType<typeof view>;

export async function GET(req: Request) {
  const id = new URL(req.url).searchParams.get("id");
  const rec = isReportId(id) ? await getReport(id) : undefined;
  return json({ report: rec ? view(rec) : null });
}

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { finish?: { id?: unknown; flags?: unknown; selfFlags?: unknown }; lookup?: unknown } | null;
  if (body?.finish) {
    const { id, flags, selfFlags } = body.finish;
    const rec = isReportId(id) ? await finishReport(id, cleanFlags(flags), cleanSelf(selfFlags)) : undefined;
    return json(rec ? { id: rec.id, at: rec.at } : { id: null });
  }
  if (typeof body?.lookup === "string" && body.lookup.trim()) {
    const rec = await findByInput(body.lookup.slice(0, 500));
    return json({ report: rec ? view(rec) : null });
  }
  return json({ error: "bad request" }, 400);
}
