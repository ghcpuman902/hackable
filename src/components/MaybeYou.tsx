import { SourceLogo } from "./ReportMarkdown";
import type { MaybeGroup } from "@/lib/maybe-groups";
import { siteLabel } from "@/lib/maybe-groups";
import "./maybe-you.css";

const host = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return ""; } };
const label = (u: string) => (siteLabel(u) === "LinkedIn" ? "LinkedIn profile" : siteLabel(u));

/* Pages that match the name alone (no handle, no email): maybe them, maybe a namesake. Grouped into the likely people
   behind them, each row labelled only with facts from its own pages. Never a finding, and nothing on them is used in a
   card. A pill shows the platform (or "Web page"), never a page title or a small site's name. */
export default function MaybeYou({ groups }: { groups: readonly MaybeGroup[] }) {
  if (!groups.length) return null;
  /* Only say pages are grouped when a row really holds one person's several pages (not the last catch-all row). */
  const joined = groups.some((g) => g.urls.length > 1 && !/^(Other pages|Nothing on)/.test(g.label));
  return (
    <section className="my" aria-label="Is this you?">
      <p className="my-q"><b>Is this you?</b> These match your name but nothing else you gave us, so they are not in the report.{joined ? " Pages that look like the same person are together." : ""}</p>
      <ul className="my-groups">
        {groups.map((g) => (
          <li key={g.urls[0]} className="my-group">
            <span className="my-who">{g.label}</span>
            <ul className="fc-src my-list">
              {g.urls.map((u) => <li key={u}><a href={u} title={host(u)} target="_blank" rel="noopener noreferrer nofollow"><SourceLogo url={u} />{label(u)}</a></li>)}
            </ul>
          </li>
        ))}
      </ul>
    </section>
  );
}
