/* Scenes drawn as message threads on a phone screen. */
import c from "./chat.module.css";
import { Avatar, Chevron, StatusBar, Typing, cx } from "./kit";

function Head({ avatar, name, sub }: { avatar: React.ReactNode; name: string; sub: string }) {
  return (
    <div className={c.head}>
      <Chevron />
      {avatar}
      <span className={c.headText}><b>{name}</b><small>{sub}</small></span>
    </div>
  );
}

export function ContagiousInterview() {
  return (
    <div className={cx(c.screen, c.li)}>
      <StatusBar />
      <Head avatar={<Avatar initials="MT" hue="blue" />} name="Maya Torres" sub="Talent Partner at Northvale Labs" />
      <div className={c.thread}>
        <span className={c.day}>Today</span>
        <p className={c.in}>Loved your GitHub, Sam. Senior engineer role, fully remote, £140k.</p>
        <p className={c.in}>Next step is a take-home. Clone the repo and run it locally.</p>
        <div className={c.repo}>
          <div className={c.repoTop}>
            <span className={c.repoIcon}><svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 1.5h7v9H3a1 1 0 0 1-1-1Zm0 7.5h7" fill="none" stroke="#fff" strokeWidth="1.2" /></svg></span>
            <span><b>northvale-labs/assessment</b><small>Private repository</small></span>
          </div>
          <div className={c.term}>{"$ npm install\n"}<em>{"> postinstall"}</em>{"\n  node .config/setup.js\n"}<i>✓</i>{" added 214 packages"}</div>
        </div>
        <span className={c.bubbleTyping}><Typing /></span>
      </div>
    </div>
  );
}

export function FakeBossPayment() {
  return (
    <div className={cx(c.screen, c.wa)}>
      <StatusBar />
      <Head avatar={<Avatar initials="OC" hue="green" />} name="+44 7700 900461" sub="~ Olivia Chen" />
      <div className={c.thread}>
        <p className={c.notice}>This number is not in your contacts</p>
        <p className={c.in}>Hi, it&rsquo;s Olivia. Are you at your desk?</p>
        <p className={c.in}>I&rsquo;m in the board meeting and can&rsquo;t talk. A supplier needs <span className={c.amount}>£18,400</span> paid today.</p>
        <p className={c.in}>Please keep this between us until it&rsquo;s announced.</p>
        <p className={c.out}>Of course. Which account should I use?</p>
        <span className={c.bubbleTyping}><Typing /></span>
      </div>
    </div>
  );
}

export function RomanceScam() {
  return (
    <div className={cx(c.screen, c.dating)}>
      <StatusBar />
      <Head avatar={<Avatar initials="AL" hue="rose" />} name="Alex, 44" sub="Matched 7 weeks ago" />
      <div className={c.thread}>
        <span className={c.day}>Today 06:12</span>
        <p className={c.in}>Good morning my love. The camera on the rig is still broken, I&rsquo;m so sorry.</p>
        <p className={c.out}>Can we video call this weekend?</p>
        <p className={c.in}>My bank card is blocked out here. Could you send <span className={c.amount}>£1,200</span> for my flight home?</p>
        <p className={c.in}>I&rsquo;ll pay you back the day I land.</p>
        <span className={c.bubbleTyping}><Typing /></span>
      </div>
    </div>
  );
}

export function MarketplaceFakeBuyer() {
  return (
    <div className={cx(c.screen, c.market)}>
      <StatusBar />
      <Head avatar={<Avatar initials="JB" hue="amber" />} name="Jordan B." sub="Joined this week" />
      <div className={c.listing}>
        <span className={c.listThumb} />
        <span><b>Oak dining table</b><small>£180 · Collection only</small></span>
      </div>
      <div className={c.thread}>
        <p className={c.in}>Is this still available? I&rsquo;ll take it, my courier will collect.</p>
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
      <StatusBar />
      <Head avatar={<Avatar initials="?" hue="grey" />} name="+44 7700 900128" sub="Unknown number" />
      <div className={c.thread}>
        <span className={c.day}>Today 22:47</span>
        <div className={cx(c.in, c.voice)}>
          <span className={c.play}><svg width="8" height="9" viewBox="0 0 8 9" aria-hidden="true"><path d="M1 .8v7.4L7.4 4.5Z" fill="#fff" /></svg></span>
          <span className={c.wave}>{WAVE.map((h, i) => <i key={i} className={i < 8 ? c.played : undefined} style={{ height: h }} />)}</span>
          <small>0:14</small>
        </div>
        <p className={c.in}>Mum it&rsquo;s me, I dropped my phone. This is my new number.</p>
        <p className={c.in}>I need <span className={c.amount}>£950</span> for the deposit today. Please don&rsquo;t call, I can&rsquo;t talk right now.</p>
        <p className={c.out}>Is that really you?</p>
        <span className={c.bubbleTyping}><Typing /></span>
      </div>
    </div>
  );
}

export function NewsHookPhishing() {
  return (
    <div className={cx(c.screen, c.sms)}>
      <StatusBar />
      <Head avatar={<Avatar initials="GOV" hue="grey" size={30} />} name="GOVUK-Alert" sub="Text message" />
      <div className={c.thread}>
        <span className={c.day}>Today 08:12</span>
        <p className={c.in}>Following yesterday&rsquo;s Budget you are owed a <span className={c.amount}>£400</span> cost of living payment. Claim before 23:59 tonight: <span className={c.link}>gov-uk.cost-payment.info</span></p>
        <div className={c.preview}>
          <div className={c.previewHero}>
            <svg className={c.crown} viewBox="0 0 16 13" aria-hidden="true"><path d="M1 11 0 3l4 3 4-6 4 6 4-3-1 8Z" fill="#fff" /><rect x="1" y="11.5" width="14" height="1.5" rx=".5" fill="#fff" /></svg>
            GOV.UK
          </div>
          <div className={c.previewBody}><b>Claim your cost of living payment</b><small>gov-uk.cost-payment.info</small></div>
        </div>
        <p className={c.junk}>The sender is not in your contact list.<br /><span>Report Junk</span></p>
      </div>
    </div>
  );
}

export function FakeBooking() {
  return (
    <div className={cx(c.screen, c.bk)}>
      <StatusBar />
      <Head avatar={<Avatar initials="CM" hue="amber" />} name="Casa Miradouro" sub="Usually replies within an hour" />
      <div className={c.booking}>
        <svg className={c.hotel} viewBox="0 0 54 54" aria-hidden="true">
          <rect width="54" height="54" fill="#bfe0f7" />
          <rect x="8" y="14" width="38" height="40" fill="#f3d9b6" />
          <path d="M6 15h42l-4-6H10Z" fill="#c2643a" />
          {[22, 33].flatMap((y) => [13, 24, 35].map((x) => <rect key={`${x}${y}`} x={x} y={y} width="6" height="7" rx="1" fill="#4f86b8" />))}
          <rect x="23" y="44" width="8" height="10" rx="1" fill="#7c4a2d" />
        </svg>
        <span><b>Lisbon, 14 to 17 March</b><small>2 adults · 3 nights · £486</small><em className={c.conf}>Confirmed</em></span>
      </div>
      <div className={c.thread}>
        <p className={c.in}>Dear guest, your card was declined. To keep your room, verify it within 24 hours here:</p>
        <p className={c.in}><span className={c.link}>guest-verify-booking.com</span></p>
        <span className={c.timer}><i />Cancels in 23:41:08</span>
        <p className={c.out}>Can I pay at the hotel instead?</p>
        <span className={c.bubbleTyping}><Typing /></span>
      </div>
    </div>
  );
}
