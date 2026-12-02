/* Scenes drawn as message threads: the sender's name, then only the messages that carry the story. */
import c from "./chat.module.css";
import { cx, SceneCursor } from "./kit";

function Head({ name }: { name: string }) {
  return <div className={c.head}>{name}</div>;
}

export function ContagiousInterview() {
  return (
    <div className={cx(c.screen, c.li)}>
      <Head name="Maya Torres" />
      <div className={c.thread}>
        <p className={c.in}>Senior engineer role, fully remote, £140k.</p>
        <p className={c.in}>Next step is a take-home. Clone the repo and run it locally.</p>
        <div className={c.repo}>
          <div className={c.repoTop}><b>northvale-labs/assessment</b></div>
          <div className={c.term}>{"$ npm install\n"}<em>{"> postinstall"}</em>{"\n  node .config/setup.js"}<span className={c.termExtra}>{"\n  uploading files"}</span></div>
        </div>
      </div>
    </div>
  );
}

/* Three blurred tiles stand in for the "suggestive" photos: abstract colour only, marked 18+ and hidden. */
const EyeOff = () => (
  <svg width="16" height="16" style={{ width: "calc(16 * var(--s-u))", height: "calc(16 * var(--s-u))" }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10.7 5.1A10 10 0 0 1 12 5c5 0 9 4.5 10 7a13 13 0 0 1-2.6 3.6M6.6 6.6C4.4 8 2.8 10.2 2 12c1 2.5 5 7 10 7a9.7 9.7 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2M2 2l20 20" /></svg>
);
export function RomanceScam() {
  return (
    <div className={cx(c.screen, c.dating)}>
      <Head name="Alex, 34" />
      <div className={c.thread}>
        <p className={c.in}>A few just for you x</p>
        <div className={c.pics}>
          {[0, 1, 2].map((i) => <span key={i} className={c.pic}><i className={c.blob} /><b className={c.adult}>18+</b><span className={c.hide}><EyeOff /></span></span>)}
        </div>
        <p className={c.out}>Video call tonight?</p>
        <p className={c.in}>My camera&rsquo;s broken again, sorry.</p>
        <p className={c.in}>Stuck at the airport and my card&rsquo;s blocked. Can you send <span className={c.amount}>£1,200</span>?</p>
      </div>
    </div>
  );
}

export function MarketplaceFakeBuyer() {
  return (
    <div className={cx(c.screen, c.market)}>
      <Head name="Jordan B." />
      <div className={c.thread}>
        <p className={c.in}>I&rsquo;ve paid through Safe Delivery. Tap below to receive your money.</p>
        <div className={c.linkCard}>
          <div className={c.linkHero}>£180.00</div>
          <div className={c.linkBody}><b>Receive payment</b><small>safe-delivery-pay.com</small></div>
        </div>
        <p className={c.out}>Why does it ask for my card number?</p>
      </div>
      <div className={c.mktDim} />
      <div className={c.paySheet}>
        <div className={c.panelH}>Receive your £180</div>
        <div className={c.field}><small>Card number</small><span>···· ···· ···· 4412</span></div>
        <span className={c.panelBtn}>Confirm card</span>
      </div>
      <SceneCursor className={c.mktHand} />
    </div>
  );
}

const WAVE = [6, 10, 15, 9, 18, 12, 20, 14, 8, 16, 11, 19, 13, 7, 15, 10, 6, 12, 9, 5];
export function VoiceCloneFamily() {
  return (
    <div className={c.screen}>
      <Head name="+44 7700 900128" />
      <div className={c.thread}>
        <div className={cx(c.in, c.voice)}>
          <span className={c.play}><svg width="8" height="9" style={{ width: "calc(8 * var(--s-u))", height: "calc(9 * var(--s-u))" }} viewBox="0 0 8 9" aria-hidden="true"><path d="M1 .8v7.4L7.4 4.5Z" fill="currentColor" /></svg></span>
          <span className={c.wave}>{WAVE.map((h, i) => <i key={i} className={i < 8 ? c.played : undefined} style={{ height: `calc(${h} * var(--s-u))` }} />)}</span>
        </div>
        <p className={c.in}>Mum it&rsquo;s me, I dropped my phone. This is my new number.</p>
        <p className={c.in}>I need <span className={c.amount}>£950</span> for the deposit today. Please don&rsquo;t call.</p>
      </div>
    </div>
  );
}

export function NewsHookPhishing() {
  return (
    <div className={cx(c.screen, c.sms)}>
      <Head name="GOVUK-Alert" />
      <div className={c.thread}>
        <p className={c.in}>After yesterday&rsquo;s Budget, you are owed a <span className={c.amount}>£400</span> cost of living payment. Claim before 23:59 tonight: <span className={c.link}>govuk-claim.info</span></p>
      </div>
      <div className={c.newsDim} />
      <div className={c.claim}>
        <small>govuk-claim.info</small>
        <div className={c.panelH}>Claim your £400</div>
        <div className={c.field}><small>National Insurance number</small><span>QQ 12 34 56 C</span></div>
        <span className={c.panelBtn}>Continue</span>
      </div>
      <SceneCursor className={c.newsHand} />
    </div>
  );
}

export function FakeBooking() {
  return (
    <div className={cx(c.screen, c.bk)}>
      <Head name="Casa Miradouro" />
      <div className={c.thread}>
        <p className={c.in}>Your card was declined. To keep your room, verify it within 24 hours:</p>
        <p className={c.in}><span className={c.link}>guest-verify-booking.com</span></p>
        <span className={c.timer}><i />Cancels in 23:41:08</span>
      </div>
      <div className={c.bkDim} />
      <div className={c.verify}>
        <small>guest-verify-booking.com</small>
        <div className={c.panelH}>Verify your card</div>
        <div className={c.field}><small>Card number</small><span>···· ···· ···· 4412</span></div>
        <span className={c.panelBtn}>Save card</span>
      </div>
      <SceneCursor className={c.bkHand} />
    </div>
  );
}
