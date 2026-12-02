/* Scenes drawn as a phone's own screens: the lock screen and the in-call screen. */
import p from "./phone.module.css";
import { cx, SceneCursor } from "./kit";

function AppIcon({ tone, glyph }: { tone: string; glyph: string }) {
  return <span className={cx(p.appIcon, tone)}>{glyph}</span>;
}

function Note({ icon, when, title, children, className }: { icon: React.ReactNode; when?: string; title: string; children?: React.ReactNode; className?: string }) {
  return (
    <div className={cx(p.note, className)}>
      {icon}
      <span className={p.noteText}>
        <span className={p.noteTop}><b>{title}</b>{when && <small>{when}</small>}</span>
        {children && <span>{children}</span>}
      </span>
    </div>
  );
}

export function SimSwap() {
  return (
    <div className={p.lock}>
      <div className={p.clock}><small className={p.sos}>SOS only</small><b>02:14</b></div>
      <div className={p.stack}>
        <Note className={p.in1} icon={<AppIcon tone={p.iconBank} glyph="V" />} title="Your SIM has moved" when="2m ago">Your number is now active on a new eSIM.</Note>
        <Note className={p.in2} icon={<AppIcon tone={p.iconAuth} glyph="N" />} title="Password changed" when="1m ago" />
        <Note className={p.in3} icon={<AppIcon tone={p.iconPay} glyph="H" />} title="£2,400 sent">New payee J. Okafor</Note>
      </div>
    </div>
  );
}

export function MfaFatigue() {
  return (
    <div className={p.lock}>
      <div className={p.clock}><b>23:58</b></div>
      <div className={p.mfa}>
        <div className={p.group}><em>14 requests</em></div>
        <div className={p.pile}>
          <div className={cx(p.note, p.front)}>
            <AppIcon tone={p.iconInk} glyph="✓" />
            <span className={p.noteText}>
              <span className={p.noteTop}><b>Approve sign in?</b></span>
              <span className={p.actions}><i>Deny</i><i className={p.approve}>Approve</i></span>
            </span>
          </div>
          <span className={p.behind1} />
          <span className={p.behind2} />
        </div>
        <ul className={p.older}>
          {["1m ago", "1m ago", "2m ago", "3m ago"].map((t, i) => <li key={i}><b>Approve sign in?</b><small>{t}</small></li>)}
        </ul>
      </div>
      <div className={p.signed}>
        <b>Signed in</b>
        <span>Windows · Bucharest</span>
      </div>
      <SceneCursor className={p.mfaHand} />
    </div>
  );
}

export function FakeBankCall() {
  return (
    <div className={p.call}>
      <div className={p.caller}><b>Halden Bank</b><small className={p.timer}>03:42</small></div>
      <div className={p.caption}>
        <span>We&rsquo;ve stopped a payment of £1,940. To protect your savings, please move them to the <mark>safe account</mark> we&rsquo;ve opened for you.</span>
      </div>
    </div>
  );
}
