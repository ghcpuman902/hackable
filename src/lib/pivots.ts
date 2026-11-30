/* Pivot chips: a public name or handle a live scan found and followed. Kept free of server imports so the browser can use it. */
/* email: a publicly listed address the second search found (from "Web"), with the page it is listed on. */
export type Pivot = { from: "GitHub" | "Gravatar" | "Web"; kind: "name" | "handle" | "email"; value: string; url?: string };

/* The value a pivot chip would show, or null when it is not worth a chip: empty, too long, not a handle, or already
   known under any kind (a typed name, handle or email, or an earlier chip). Case never makes a second chip. */
export function pivotValue(raw: string | null | undefined, kind: Pivot["kind"], known: string[]): string | null {
  const value = raw?.trim().replace(/\s+/g, " ");
  if (!value || value.length > 100) return null;
  if (kind === "handle" && !/^[a-z\d][\w.-]{0,38}$/i.test(value)) return null;
  const lower = value.toLowerCase();
  return known.some((v) => v.toLowerCase() === lower) ? null : value;
}

/* The same rule for the chips the browser has received, so a repeated part never shows twice. */
export function dedupePivots(pivots: Pivot[]): Pivot[] {
  const seen = new Set<string>();
  return pivots.filter((p) => {
    const key = p.value.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/* The chip's own label: what it is and where it came from, the same shape for every chip. */
export const pivotLabel = ({ kind, from, url }: Pivot) => {
  if (kind === "email") { let host = from as string; try { if (url) host = new URL(url).hostname.replace(/^www\./, ""); } catch { /* keep from */ } return `Public email on ${host}`; }
  return `${kind === "name" ? "Name" : "Handle"} from ${from}`;
};

/* The other names, handles and emails a scan found for this person, for the "aka" line in the report summary:
   pivots first, then the Gravatar display name, never one the user typed, never twice, at most four. */
export function akaFrom(pivots: Pivot[], typed: string[], gravatarName?: string): string[] {
  const out: string[] = [];
  /* A typed email's own name part (manglekuo from manglekuo@gmail.com) is not news either. */
  const known = typed.flatMap((t) => [t.replace(/^@/, ""), ...(t.includes("@") && !t.startsWith("@") ? [t.split("@")[0]] : [])]);
  for (const v of [...pivots.map((p) => p.value), gravatarName ?? ""]) {
    const ok = pivotValue(v.replace(/^@/, ""), "name", [...known, ...out]);
    /* "manglekuo" is only "Mangle Kuo" written together, so it says nothing new either. */
    const squash = (x: string) => x.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
    if (ok && ![...known, ...out].some((k) => squash(k) === squash(ok))) out.push(ok);
  }
  return out.slice(0, 4);
}
