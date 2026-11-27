/* Scenes drawn as email (an open message or an inbox) and one paper letter. */
import m from "./mail.module.css";
import { Avatar, Chevron, QrCode, StatusBar } from "./kit";

function MailTop() {
  return <div className={m.top}><Chevron /><span>Inbox</span></div>;
}

export function StateSpearphishing() {
  return (
    <div className={m.mail}>
      <StatusBar />
      <MailTop />
      <div className={m.msg}>
        <div className={m.subject}>Invitation to comment: draft paper on Baltic maritime security</div>
        <div className={m.from}>
          <Avatar initials="HM" hue="violet" size={32} />
          <span><b>Dr Helen Marsh</b><small>h.marsh@<mark>kingsbrldge</mark>-institute.org</small></span>
          <em>08:03</em>
        </div>
        <div className={m.text}>
          <p>Dear Dr Reid,</p>
          <p>Following your piece in last month&rsquo;s review, we would value your comments on our draft before it goes to the minister&rsquo;s office on Friday.</p>
          <p>The paper is shared securely below.</p>
        </div>
        <div className={m.attach}>
          <span className={m.pdf}>PDF</span>
          <span><b>Draft_paper_v3.pdf</b><small>Open in SecureDocs · sign in to view</small></span>
        </div>
      </div>
    </div>
  );
}

export function FakeBossPayment() {
  return (
    <div className={m.mail}>
      <StatusBar />
      <MailTop />
      <div className={m.msg}>
        <div className={m.subject}><span className={m.flag}>!</span>Urgent supplier payment today</div>
        <div className={m.from}>
          <Avatar initials="OC" hue="green" size={32} />
          <span><b>Olivia Chen</b><small>olivia.chen@<mark>northvale-labs.co</mark></small></span>
          <em>10:52</em>
        </div>
        <div className={m.text}>
          <p>Sam,</p>
          <p>I&rsquo;m with the board all afternoon. Please pay a new supplier <b>£18,400</b> before 3pm, details below.</p>
          <p>Keep this confidential until the deal is announced. Email only, I can&rsquo;t take calls.</p>
          <p className={m.sig}>Sent from my iPhone</p>
        </div>
        <div className={m.reply}><span className={m.caret} />Reply to Olivia</div>
      </div>
    </div>
  );
}

export function LeakedPasswordExtortion() {
  return (
    <div className={m.mail}>
      <StatusBar />
      <MailTop />
      <div className={m.msg}>
        <div className={m.subject}>sam.reid: <code className={m.pw}>m0nkey!2019</code> is your password</div>
        <div className={m.from}>
          <Avatar initials="SR" hue="grey" size={32} />
          <span><b>Sam Reid</b><small>to me · from your own address</small></span>
          <em>03:17</em>
        </div>
        <div className={m.text}>
          <p>I have had access to your device for months and recorded what you did on it.</p>
          <p>Send <b>£1,500</b> in Bitcoin and I delete everything. Otherwise your contacts receive it.</p>
        </div>
        <div className={m.wallet}><small>Bitcoin address</small><code>bc1qz8f3l0k9…9hq2e7</code></div>
        <span className={m.countdown}><i />47:59:12 left</span>
      </div>
    </div>
  );
}

const FLOOD = [
  ["Garden Weekly", "Please confirm your subscription"],
  ["Rutland Cycles", "Welcome to the club, Sam"],
  ["Vortaro", "Bitte bestätigen Sie Ihre E-Mail"],
  ["Pinecrest Bank", "Verify your email address"],
  ["Daily Recipe Box", "You're on the list"],
  ["Kleo Shop", "Activate your account"],
  ["Halvard News", "Confirmez votre inscription"],
  ["MetroParking", "Your account is ready"],
];
export function EmailBomb() {
  return (
    <div className={m.mail}>
      <StatusBar />
      <div className={m.inboxHead}><b>Inbox</b><em>1,284 unread</em></div>
      <div className={m.floodWrap}>
        <ul className={m.flood}>
          {[...FLOOD, ...FLOOD].map(([who, what], i) => <li key={i}><i /><span><b>{who}</b><small>{what}</small></span><em>09:41</em></li>)}
        </ul>
      </div>
      <div className={m.toast}>
        <span className={m.teams}>T</span>
        <span className={m.toastText}><b>IT Service Desk</b><small><em>External</em> calling</small></span>
        <span className={m.toastBtns}><i className={m.decline} /><i className={m.accept} /></span>
      </div>
    </div>
  );
}

export function CouncilLetter() {
  return (
    <div className={m.paper}>
      <div className={m.lh}>
        <span className={m.crest}><svg width="22" height="26" viewBox="0 0 22 26" aria-hidden="true"><path d="M11 1 21 4.5V12c0 6.5-4.4 11-10 13C5.4 23 1 18.5 1 12V4.5Z" fill="none" stroke="#1f3a5f" strokeWidth="1.6" /><path d="M6 10h10M11 6v13" stroke="#1f3a5f" strokeWidth="1.6" /></svg></span>
        <span><b>Westbourne Borough Council</b><small>Council Tax Services</small></span>
      </div>
      <div className={m.addr}>Sam Reid<br />Flat 3, 18 Elm Road<br />London E8 2PL</div>
      <div className={m.lTitle}>Final reminder: council tax arrears</div>
      <dl className={m.table}>
        <div><dt>Amount overdue</dt><dd><b>£312.40</b></dd></div>
      </dl>
      <p className={m.para}>As a new resident, your first instalment was not received. Pay within 7 days to avoid a court summons and £75 costs.</p>
      <div className={m.pay}>
        <QrCode size={52} seed={7} />
        <span><small>Pay online</small><b>westbourne-counciltax.co.uk</b></span>
      </div>
    </div>
  );
}
