/* How bad the finished report is, for the background glow. idle: no report yet, the landing's own red. */
export type Severity = "idle" | "none" | "medium" | "high" | "failed";

export function severityOf({ done, failed, hits, markdown }: { done: boolean; failed: boolean; hits: number; markdown?: string | null }): Severity {
  if (!done) return "idle";
  if (failed) return "failed";
  if (hits === 0) return "none";
  /* null: the written report is still on its way, so hold the landing colour rather than guess and then jump. */
  if (markdown === null) return "idle";
  /* A written report says it plainly: a scam callout is high, a leak callout is medium. */
  if (markdown) {
    if (/\[!CAUTION\]/.test(markdown)) return "high";
    if (/\[!WARNING\]/.test(markdown)) return "medium";
  }
  return hits >= 3 ? "high" : "medium";
}
