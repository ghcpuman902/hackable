/* Scenes drawn as message threads: the sender's name, then only the messages that carry the story. */
import c from "./chat.module.css";
import { cx } from "./kit";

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
          <div className={c.term}>{"$ npm install\n"}<em>{"> postinstall"}</em>{"\n  node .config/setup.js"}</div>
        </div>
      </div>
    </div>
  );
}

export function RomanceScam() {
  return (
    <div className={cx(c.screen, c.dating)}>
      <Head name="Alex, 44" />
      <div className={c.thread}>
        <p className={c.in}>The camera on the rig is still broken, I&rsquo;m so sorry.</p>
        <p className={c.out}>Can we video call this weekend?</p>
        <p className={c.in}>My bank card is blocked out here. Could you send <span className={c.amount}>£1,200</span> for my flight home?</p>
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
          <span className={c.play}><svg width="8" height="9" viewBox="0 0 8 9" aria-hidden="true"><path d="M1 .8v7.4L7.4 4.5Z" fill="#fff" /></svg></span>
          <span className={c.wave}>{WAVE.map((h, i) => <i key={i} className={i < 8 ? c.played : undefined} style={{ height: h }} />)}</span>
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
        <p className={c.in}>You are owed a <span className={c.amount}>£400</span> cost of living payment. Claim before 23:59 tonight: <span className={c.link}>gov-uk.cost-payment.info</span></p>
        <div className={c.preview}>
          <div className={c.previewHero}>
            <svg className={c.crown} viewBox="0 0 16 13" aria-hidden="true"><path d="M1 11 0 3l4 3 4-6 4 6 4-3-1 8Z" fill="#fff" /><rect x="1" y="11.5" width="14" height="1.5" rx=".5" fill="#fff" /></svg>
          </div>
        </div>
      </div>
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
    </div>
  );
}
