/* The rows of the suggestion list under the search box, and its two actions (kept free of React so they are tested).
   add: a profile found by name search; email: a public email the second search found, with the page it is on;
   site: a typeahead site (inserts its prefix); prefix: plain prefix completion; empty: the one quiet row when nothing
   was found; searching: the loading row. more: Show more, where Add all used to be; all: Add all, the footer action. */
import type { Brand } from "@/components/brand-icons";
import { normUrl, type SugCat, type SugGroup, type SugRes, type SugRow } from "./suggest";

export type Opt =
  | { kind: "add"; cat: SugCat; title: string; detail: string; value: string; img?: string }
  | { kind: "email"; value: string; source: string; host: string }
  | { kind: "site"; brand: Brand | null; title: string; prefix: string }
  | { kind: "prefix"; cat: SugCat | null; brand: Brand | null; value: string; insert: boolean }
  | { kind: "more"; loading: boolean }
  | { kind: "all" }
  | { kind: "empty" }
  | { kind: "nomore" }
  | { kind: "searching" };

export const addable = (o: Opt): o is Extract<Opt, { kind: "add" | "email" }> => o.kind === "add" || o.kind === "email";

/* Show more shows while rows are hidden or the next page could find more (or is loading); Add all closes the list
   when there is anything to add. */
/* done: Show more was pressed and found nothing new, so it gives way to a quiet "No more results found". */
export function withActions(rows: Opt[], { hidden, canFetch, loading, done = false }: { hidden: number; canFetch: boolean; loading: boolean; done?: boolean }): Opt[] {
  const more = hidden > 0 || (canFetch && !done) || loading;
  const adds = rows.filter(addable).length;
  const tail: Opt[] = more ? [{ kind: "more", loading }] : done ? [{ kind: "nomore" }] : [];
  return [...rows, ...tail, ...(adds ? [{ kind: "all" } as Opt] : [])];
}

/* ---- The name search list: append only. Rows only ever join the end; nothing already listed moves or goes. ---- */
export type SugList = { rows: SugRow[]; failed: SugCat[]; page: number; more: boolean; done: boolean };

/* One row from each source in turn, so the first rows mix LinkedIn, GitHub and the rest. */
export function interleave(groups: SugGroup[]): SugRow[] {
  const live = groups.filter((g) => !g.failed);
  const out: SugRow[] = [];
  for (let i = 0; live.some((g) => i < g.rows.length); i++) for (const g of live) if (i < g.rows.length) out.push(g.rows[i]);
  return out;
}

const fresh = (have: SugRow[], rows: SugRow[]) => {
  const seen = new Set(have.map((r) => normUrl(r.value)));
  return rows.filter((r) => { const k = normUrl(r.value); if (seen.has(k)) return false; seen.add(k); return true; });
};

export const startList = (res: SugRes): SugList =>
  ({ rows: fresh([], interleave(res.groups)), failed: res.groups.filter((g) => g.failed).map((g) => g.cat), page: res.page, more: res.more, done: false });

/* The next page joins the end. The server answers with every row found so far, possibly in a new order or missing
   some; only rows not listed yet are added. Nothing new, or the last page, means done: the list ends with
   "No more results found" instead of a Show more that would find nothing. */
export function appendPage(list: SugList, next: SugRes): SugList {
  const add = fresh(list.rows, interleave(next.groups));
  return { ...list, rows: [...list.rows, ...add], page: next.page, more: next.more && add.length > 0, done: add.length === 0 || !next.more };
}

/* What Show more does: reveal rows already fetched, or ask for the next page when every fetched row is showing. */
export function nextStep(shown: number, total: number, page: number, more: boolean, size: number, pages: number):
  { reveal: number } | { fetch: number } | null {
  if (total > shown) return { reveal: Math.min(total, shown + size) };
  if (more && page < pages) return { fetch: page + 1 };
  return null;
}

/* Rows showing after a fetched page: every new row shows straight away (up to a page more), so a press of Show more
   that found something never looks like it found nothing. Nothing new keeps the count. */
export const shownAfterFetch = (shown: number, before: number, after: number, size: number) =>
  after > before ? Math.max(shown, before) + size : shown;

/* What Add all adds: every visible addable row, in order, once. */
export const toAdd = (opts: Opt[]) => [...new Set(opts.filter(addable).map((o) => o.value))];
