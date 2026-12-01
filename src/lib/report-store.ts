import { createHash, randomBytes } from "node:crypto";
import { getCache } from "@vercel/functions";
import type { Pivot } from "./pivots";
import { NETWORK_FLAGS, type FlagHit, type FlagId, type SelfFlagId } from "./flags";
import { SELF_TRAITS } from "./pattern-score";
import type { PatternId } from "./patterns";
import type { Classification, Findings } from "./pattern-score";

/* Finished live reports, kept for 12 hours so a share link, a refresh or Back shows them again without a new scan.
   Everything in a record was produced on the server: the scan route writes the checks, the reason route writes the
   report it built from those stored checks. The browser only adds the flags it was sent, checked against the known ids.
   On Vercel this is the Runtime Cache (regional, no store to set up); anywhere else, one in-process map. */

export const REPORT_TTL_S = 12 * 60 * 60;
export type ReportReason = { markdown: string; findings?: unknown; patterns: PatternId[]; profile: Classification["profile"] };
export type ReportRecord = {
  id: string;
  /* When the scan finished (ms). The record expires REPORT_TTL_S after it. */
  at: number;
  query: string;
  outputs: Findings;
  pivots: Pivot[];
  reason?: ReportReason;
  flags?: FlagHit[];
  selfFlags?: SelfFlagId[];
  /* Set once the page has shown the finished report: only then can a search of the same input reuse it. */
  done?: boolean;
};

/* 128 random bits: a share id cannot be guessed or walked. */
export const newReportId = () => randomBytes(16).toString("base64url");
export const isReportId = (id: unknown): id is string => typeof id === "string" && /^[A-Za-z0-9_-]{22}$/.test(id);
/* The same input in any case or spacing; the key is a hash, so the input itself is never a cache key. */
export const inputKey = (query: string) => createHash("sha256").update(query.trim().replace(/\s+/g, " ").toLowerCase()).digest("base64url");

type Entry = { value: unknown; exp: number };
const g = globalThis as typeof globalThis & { __hkReports?: Map<string, Entry> };
const local = (g.__hkReports ??= new Map<string, Entry>());
const sha = (key: string) => createHash("sha256").update(key).digest("hex");
/* The default key hash in @vercel/functions is 32 bits, so keys are hashed with SHA-256 instead. */
const remote = () => (process.env.VERCEL ? getCache({ namespace: "hk-report", keyHashFunction: sha }) : null);

async function get<T>(key: string): Promise<T | undefined> {
  const r = remote();
  if (r) return ((await r.get(key).catch(() => undefined)) ?? undefined) as T | undefined;
  const e = local.get(key);
  if (!e) return undefined;
  if (e.exp <= Date.now()) { local.delete(key); return undefined; }
  return e.value as T;
}
async function set(key: string, value: unknown, ttlS: number): Promise<void> {
  const ttl = Math.max(1, Math.floor(ttlS));
  const r = remote();
  if (r) { await r.set(key, value, { ttl, name: "report" }).catch(() => undefined); return; }
  local.set(key, { value, exp: Date.now() + ttl * 1000 });
}
const left = (rec: ReportRecord, now = Date.now()) => REPORT_TTL_S - (now - rec.at) / 1000;

export async function getReport(id: string, now = Date.now()): Promise<ReportRecord | undefined> {
  if (!isReportId(id)) return undefined;
  const rec = await get<ReportRecord>("id:" + id);
  return rec && left(rec, now) > 0 ? rec : undefined;
}
export async function saveScan(id: string, scan: { query: string; outputs: Findings; pivots: Pivot[] }, now = Date.now()) {
  await set("id:" + id, { id, at: now, ...scan } satisfies ReportRecord, REPORT_TTL_S);
}
async function update(id: string, change: (rec: ReportRecord) => ReportRecord) {
  const rec = await getReport(id);
  if (!rec) return undefined;
  const next = change(rec);
  await set("id:" + id, next, left(next));
  return next;
}
export const saveReason = (id: string, reason: Partial<ReportReason>) =>
  update(id, (rec) => ({ ...rec, reason: { markdown: "", patterns: [], profile: "none", ...rec.reason, ...reason } }));
/* The page says the report is finished: keep its flags and let the same input find it. */
export async function finishReport(id: string, flags: FlagHit[], selfFlags: SelfFlagId[]) {
  const rec = await update(id, (r) => ({ ...r, flags, selfFlags, done: true }));
  if (rec) await set("input:" + inputKey(rec.query), id, left(rec));
  return rec;
}
export async function findByInput(query: string): Promise<ReportRecord | undefined> {
  const id = await get<string>("input:" + inputKey(query));
  const rec = id ? await getReport(id) : undefined;
  return rec?.done && inputKey(rec.query) === inputKey(query) ? rec : undefined;
}

/* Only flag ids the server knows, as "yes", with no text: a page cannot put words into a saved report. */
export const cleanFlags = (v: unknown): FlagHit[] => (Array.isArray(v) ? v : [])
  .map((f) => (f && typeof f === "object" ? (f as { id?: unknown }).id : undefined))
  .filter((id, i, all): id is FlagId => NETWORK_FLAGS.includes(id as FlagId) && all.indexOf(id) === i)
  .map((id) => ({ id, state: "yes" as const, evidence: "" }));
export const cleanSelf = (v: unknown): SelfFlagId[] => (Array.isArray(v) ? v : [])
  .filter((id, i, all): id is SelfFlagId => typeof id === "string" && Object.hasOwn(SELF_TRAITS, id) && all.indexOf(id) === i);
