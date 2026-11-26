/* Scenes drawn as a phone's own screens: the lock screen and the in-call screen. */
import p from "./phone.module.css";
import { StatusBar, cx } from "./kit";

function AppIcon({ bg, glyph }: { bg: string; glyph: string }) {
  return <span className={p.appIcon} style={{ background: bg }}>{glyph}</span>;
}

function Note({ icon, app, when = "now", title, children, className }: { icon: React.ReactNode; app: string; when?: string; title: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={cx(p.note, className)}>
      {icon}
      <span className={p.noteText}>
        <span className={p.noteTop}><b>{title}</b><small>{when}</small></span>
        <span>{children}</span>
        <i className={p.appName}>{app}</i>
      </span>
    </div>
  );
}

export function SimSwap() {
  return (
    <div className={p.lock}>
      <StatusBar time="" sos />
      <div className={p.clock}><small>Thursday 27 November</small><b>02:14</b></div>
      <div className={p.stack}>
        <Note className={p.in1} icon={<AppIcon bg="#6941c6" glyph="V" />} app="Vela Mobile" title="Your SIM has moved" when="2m ago">Your number is now active on a new eSIM. Not you? Call 150.</Note>
        <Note className={p.in2} icon={<AppIcon bg="#2f7cf6" glyph="N" />} app="Northmail" title="Password changed" when="1m ago">Your password was reset using a text code.</Note>
        <Note className={p.in3} icon={<AppIcon bg="#14532d" glyph="H" />} app="Halden Bank" title="New payee added">J. Okafor · £2,400 sent</Note>
      </div>
    </div>
  );
}

export function MfaFatigue() {
  return (
    <div className={p.lock}>
      <StatusBar time="" />
      <div className={p.clock}><small>Wednesday 26 November</small><b>23:58</b></div>
      <div className={p.mfa}>
        <div className={p.group}><span>Authenticator</span><em>14 requests</em></div>
        <div className={p.pile}>
          <div className={cx(p.note, p.front)}>
            <AppIcon bg="#17181b" glyph="✓" />
            <span className={p.noteText}>
              <span className={p.noteTop}><b>Approve sign in?</b><small>now</small></span>
              <span>Northwind account · London, UK</span>
              <span className={p.actions}><i>Deny</i><i className={p.approve}>Approve</i></span>
            </span>
          </div>
          <span className={p.behind1} />
          <span className={p.behind2} />
        </div>
        <ul className={p.older}>
          {["1m ago", "1m ago", "2m ago", "3m ago"].map((t, i) => <li key={i}><span className={p.mini}>✓</span><b>Approve sign in?</b><small>{t}</small></li>)}
        </ul>
      </div>
    </div>
  );
}

const KEYS: [string, React.ReactNode][] = [
  ["mute", <path key="m" d="M9 3a2 2 0 0 1 2 2v4a2 2 0 0 1-4 0V5a2 2 0 0 1 2-2Zm-4 6a4 4 0 0 0 8 0M9 13v2" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />],
  ["keypad", <g key="k">{[3, 9, 15].flatMap((x) => [3, 8, 13].map((y) => <circle key={`${x}${y}`} cx={x} cy={y} r="1.5" />))}</g>],
  ["speaker", <path key="s" d="M3 7h3l4-3v10l-4-3H3Zm10-1a4 4 0 0 1 0 6" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />],
  ["add call", <path key="a" d="M9 4v10M4 9h10" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />],
  ["video", <path key="v" d="M2.5 5.5h8v7h-8ZM10.5 8l4-2.5v7l-4-2.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />],
  ["contacts", <path key="c" d="M9 9a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Zm-5 6c.6-2.6 2.6-4 5-4s4.4 1.4 5 4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />],
];

export function FakeBankCall() {
  return (
    <div className={p.call}>
      <StatusBar />
      <div className={p.caller}>
        <small className={p.callTime}><i />04:12</small>
        <b>Halden Bank</b>
        <span>0345 600 2290</span>
      </div>
      <div className={p.caption}>
        <small>Live caption</small>
        <span>We&rsquo;ve stopped a payment of £1,940. To protect your savings, please move them to the <mark>safe account</mark> we&rsquo;ve opened for you.</span>
      </div>
      <div className={p.keys}>
        {KEYS.map(([label, glyph]) => <span key={label} className={p.key}><i><svg width="18" height="18" viewBox="0 0 18 18" fill="currentColor" aria-hidden="true">{glyph}</svg></i>{label}</span>)}
      </div>
      <span className={p.end}><svg width="24" height="10" viewBox="0 0 24 10" aria-hidden="true"><path d="M2 7.5C5 4 8.3 2.6 12 2.6S19 4 22 7.5l-3 2-3-2.2V5.2a12 12 0 0 0-8 0v2.1l-3 2.2Z" fill="#fff" /></svg></span>
    </div>
  );
}
