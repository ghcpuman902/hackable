/* The rows of the suggestion list under the search box, and its two actions (kept free of React so they are tested).
   add: a profile found by name search; email: a public email the second search found, with the page it is on;
   site: a typeahead site (inserts its prefix); prefix: plain prefix completion; empty: the one quiet row when nothing
   was found; searching: the loading row. more: Show more, where Add all used to be; all: Add all, the footer action. */
import type { Brand } from "@/components/brand-icons";
import type { SugCat } from "./suggest";

export type Opt =
  | { kind: "add"; cat: SugCat; title: string; detail: string; value: string; img?: string }
  | { kind: "email"; value: string; source: string; host: string }
  | { kind: "site"; brand: Brand | null; title: string; prefix: string }
  | { kind: "prefix"; cat: SugCat | null; brand: Brand | null; value: string; insert: boolean }
  | { kind: "more"; loading: boolean }
  | { kind: "all" }
  | { kind: "empty" }
  | { kind: "searching" };

export const addable = (o: Opt): o is Extract<Opt, { kind: "add" | "email" }> => o.kind === "add" || o.kind === "email";

/* Show more shows while rows are hidden or the next page could find more (or is loading); Add all closes the list
   when there is anything to add. */
export function withActions(rows: Opt[], { hidden, canFetch, loading }: { hidden: number; canFetch: boolean; loading: boolean }): Opt[] {
  const more = hidden > 0 || canFetch || loading;
  const adds = rows.filter(addable).length;
  return [...rows, ...(more ? [{ kind: "more", loading } as Opt] : []), ...(adds ? [{ kind: "all" } as Opt] : [])];
}

/* What Show more does: reveal rows already fetched, or ask for the next page when every fetched row is showing. */
export function nextStep(shown: number, total: number, page: number, more: boolean, size: number, pages: number):
  { reveal: number } | { fetch: number } | null {
  if (total > shown) return { reveal: Math.min(total, shown + size) };
  if (more && page < pages) return { fetch: page + 1 };
  return null;
}

/* What Add all adds: every visible addable row, in order, once. */
export const toAdd = (opts: Opt[]) => [...new Set(opts.filter(addable).map((o) => o.value))];
