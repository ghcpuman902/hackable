import { SourceLogo } from "./ReportMarkdown";
import "./maybe-you.css";

/* A big platform by its name; any other site only as "Web page", so a namesake's employer or charity is never spelled
   out on the page (the favicon and the link are enough to judge it). */
const PLATFORMS: [RegExp, string][] = [[/linkedin\.com$/, "LinkedIn profile"], [/wikipedia\.org$/, "Wikipedia"], [/youtube\.com$/, "YouTube"],
  [/(^|\.)(x|twitter)\.com$/, "X"], [/instagram\.com$/, "Instagram"], [/facebook\.com$/, "Facebook"], [/github\.com$/, "GitHub"], [/medium\.com$/, "Medium"], [/substack\.com$/, "Substack"]];
const host = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return ""; } };
const label = (u: string) => PLATFORMS.find(([re]) => re.test(host(u)))?.[1] ?? "Web page";

/* Pages that match the name alone (no handle, no email): maybe them, maybe a namesake. Offered as plain links under the
   report, never as a finding, and nothing on them is used in a card. Only the platform shows (or "Web page"), never the page's title or a small site's name. */
export default function MaybeYou({ urls }: { urls: readonly string[] }) {
  if (!urls.length) return null;
  return (
    <section className="my" aria-label="Is this you?">
      <p className="my-q"><b>Is this you?</b> These match your name but nothing else you gave us, so they are not in the report.</p>
      <ul className="fc-src my-list">
        {urls.map((u) => <li key={u}><a href={u} title={host(u)} target="_blank" rel="noopener noreferrer nofollow"><SourceLogo url={u} />{label(u)}</a></li>)}
      </ul>
    </section>
  );
}
