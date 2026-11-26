import type { Metadata } from "next";
import { PatternScene, SCENE_IDS } from "@/components/pattern-scenes";
import { profileMatrix, type MatrixEntry } from "@/lib/profile-matrix";
import "@/components/pattern-cards.css";
import "./profiles.css";

/* Dev only: every profile the classifier can pick, with the patterns the real scoring can show under it. Not linked. */
export const metadata: Metadata = { title: "Profiles and patterns", robots: { index: false, follow: false } };

const LABEL: Record<string, string> = {
  "high-value-individual": "High value individual", "target-of-spies": "Target of spies",
  "crypto-worker": "Crypto worker", "romance-target": "Romance target", none: "No profile",
};
const scenes = new Set<string>(SCENE_IDS);

function Card({ e }: { e: MatrixEntry }) {
  return (
    <li className="pm-item">
      <a className="pr-card" href={`/patterns#${e.id}`}>
        {scenes.has(e.id) ? <PatternScene id={e.id} /> : <div className="pm-noscene" role="img" aria-label="No scene yet">No scene yet</div>}
        <span className="pr-tx">
          <b>{e.name}</b>
          <span>{e.oneLine}</span>
        </span>
      </a>
      <dl className="pm-why">
        <dt>Shows with</dt>
        <dd>{e.minSignals ? e.minSignals.join(" + ") : "nothing reaches the threshold"}{e.minSignals && ` (score ${e.minScore})`}</dd>
        {e.minSignals && e.liveSignals?.join() !== e.minSignals.join() && <><dt>Live scan</dt><dd className={e.liveSignals ? undefined : "pm-warn"}>{e.liveSignals ? e.liveSignals.join(" + ") : "cannot show today"}</dd></>}
        <dt>Best case</dt><dd>{e.maxScore}{e.minSignals && !e.topThree && ", outranked by others on the same signals"}</dd>
        <dt>Signals</dt><dd>{e.weights.map((w) => `${w.signal} ${w.weight}`).join(", ")}</dd>
        <dt>Prevalence</dt><dd>{e.prevalence}</dd>
        {!e.inReports && <><dt>Note</dt><dd className="pm-warn">Not in fraud-patterns.json, so live reports drop it</dd></>}
      </dl>
    </li>
  );
}

export default function ProfilesPage() {
  const m = profileMatrix();
  return (
    <main className="pm">
      <h1>Profiles and patterns</h1>
      <p className="pm-rules">
        {m.profiles.length - 1} profiles plus no profile, {m.total} catalogue patterns. A pattern shows when its signals score at least {m.rules.minSignal} and
        its total reaches {m.rules.threshold}; a profile it targets adds 2, at most {m.rules.maxPicks} show. Profile alone never shows anything.
      </p>
      {m.profiles.filter((r) => r.profile !== "none").map((r) => (
        <section key={r.profile} className="pm-sec">
          <h2>{LABEL[r.profile]} <small>{r.targeted.length} patterns</small></h2>
          <ul className="pm-grid">{r.targeted.map((e) => <Card key={e.id} e={e} />)}</ul>
        </section>
      ))}
      <section className="pm-sec">
        <h2>{LABEL.none} <small>{m.noProfile.length} patterns aimed at no profile above</small></h2>
        <ul className="pm-grid">{m.noProfile.map((e) => <Card key={e.id} e={e} />)}</ul>
      </section>
      <section className="pm-sec">
        <h2>Gaps</h2>
        <p>Never reachable: {m.unreachable.length ? m.unreachable.join(", ") : "none"}.</p>
        <p>Cannot show on a live scan today, because {m.notLiveSignals.join(" and ")} only come from self reported traits no flag sets: {m.notLive.length ? m.notLive.join(", ") : "none"}.</p>
        <p>In the catalogue but dropped from live reports: {m.notInReports.length ? m.notInReports.join(", ") : "none"}.</p>
      </section>
    </main>
  );
}
