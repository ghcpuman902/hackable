import type { ScanResult, ScanTool } from "./synthetic";

/* A scan that errored, or where no source answered, has no result to report. Showing it as an all clear
   would tell the person they are safe when nothing was checked. Sources that were skipped (no email to
   look up, say) are not answers, so a username search whose every real source is down still counts as failed.
   A stream that drops after some source found something keeps what it found. */
export function scanFailed(status: string, tools: ScanTool[], outputs: Partial<Record<ScanTool, ScanResult>>): boolean {
  const results = tools.flatMap((t) => (outputs[t] ? [outputs[t]] : []));
  if (results.some((r) => r.hit)) return false;
  if (status === "error") return true;
  if (!tools.length || results.length < tools.length) return false;
  return results.some((r) => r.source === "unavailable") && results.every((r) => r.source === "unavailable" || r.source === "skipped");
}

/* checked: the source answered. skipped: nothing to look up (no email for a leak check). down: it could not be reached. */
export type CheckStatus = "checked" | "skipped" | "down";

export function checkStatus(result?: ScanResult): CheckStatus {
  if (!result || result.source === "skipped") return "skipped";
  return result.source === "unavailable" ? "down" : "checked";
}

/* What an all clear may say it found nothing of: only the kinds of source that really answered. */
export function clearClauses(outputs: Partial<Record<ScanTool, ScanResult>>): string[] {
  const ok = (tools: ScanTool[]) => tools.some((t) => checkStatus(outputs[t]) === "checked");
  return [
    ...(ok(["hibpTest", "leakCheck"]) ? ["leaks"] : []),
    ...(ok(["hudsonRock"]) ? ["stealer logs"] : []),
    "scam signals",
  ];
}

const SITE_OF: Partial<Record<ScanTool, string>> = { github: "GitHub", linkedin: "LinkedIn", forum: "Hacker News", social: "Keybase" };
const joined = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);

/* The one lesson under an all clear. When the scan did find public profiles (none of them a risk), the lesson is
   about those profiles; with nothing found, the general habit. */
export function safeAnyway(outputs: Partial<Record<ScanTool, ScanResult>>): string {
  const sites = (Object.keys(SITE_OF) as ScanTool[])
    .filter((t) => checkStatus(outputs[t]) === "checked" && (outputs[t]?.facts?.profiles?.length ?? 0) > 0)
    .map((t) => SITE_OF[t]!);
  /* An X account among the web results the search confirmed with a typed identifier is theirs too. */
  if ((outputs.web?.facts?.urls ?? []).some((u) => /^https:\/\/(www\.)?(x|twitter)\.com\/\w+/i.test(u))) sites.push("X");
  if (!sites.length) return "> [!TIP]\n> **Stay safe anyway.** Treat any unexpected message that asks you to log in, pay or install something as fake until you check it another way. Use a different password for every account and turn on two step sign in.";
  const where = joined(sites);
  return `> [!TIP]\n> **A message that knows your work can still be fake.** Your ${where} ${sites.length > 1 ? "are" : "is"} public, so a stranger can quote your projects to sound like someone you know. Find the sender yourself on ${sites[0]} before you open any link, file or test they send.`;
}
