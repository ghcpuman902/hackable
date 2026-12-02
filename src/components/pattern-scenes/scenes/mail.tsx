/* Scenes drawn as email (an open message or an inbox) and one paper letter. */
import m from "./mail.module.css";
import { BtcMark, QrCode } from "./kit";

export function StateSpearphishing() {
  return (
    <div className={m.mail}>
      <div className={m.msg}>
        <div className={m.subject}>Draft paper for your comments</div>
        <div className={m.from}>
          <span><b>Dr Helen Marsh</b><small>h.marsh@<mark>kingsbrldge</mark>-institute.org</small></span>
        </div>
        <div className={m.text}>
          <p>Dear Dr Reid, we would value your comments on our draft before Friday.</p>
        </div>
        <div className={m.attach}>
          <span className={m.pdf}>PDF</span>
          <span><b>Draft_paper_v3.pdf</b><small>Sign in to view</small></span>
        </div>
      </div>
    </div>
  );
}

export function FakeInvestor() {
  return (
    <div className={m.mail}>
      <div className={m.msg}>
        <div className={m.subject}>Investment offer: next steps in Amsterdam</div>
        <div className={m.from}>
          <span><b>Marcus Vane, Partner</b><small>m.vane@hartwell-<mark>capltal</mark>.com</small></span>
        </div>
        <div className={m.text}>
          <p>Dear Priya, we would like to invest <b>£250,000</b> in Larkspur.</p>
          <p>To close, send proof of collateral: <b>10%</b> in crypto.</p>
        </div>
        <div className={m.connect}><BtcMark size={18} /><b>Connect wallet to verify</b></div>
      </div>
    </div>
  );
}

export function FakeBossPayment() {
  return (
    <div className={m.mail}>
      <div className={m.msg}>
        <div className={m.subject}>Urgent supplier payment</div>
        <div className={m.from}>
          <span><b>Olivia Chen</b><small>olivia.chen@<mark>northvale-labs.co</mark></small></span>
        </div>
        <div className={m.text}>
          <p>Sam, please pay a new supplier <b>£18,400</b> before 3pm.</p>
          <p>Keep this confidential. Email only, I can&rsquo;t take calls.</p>
        </div>
      </div>
    </div>
  );
}

export function LeakedPasswordExtortion() {
  return (
    <div className={m.mail}>
      <div className={m.msg}>
        <div className={m.subject}>sam.reid: <code className={m.pw}>m0nkey!2019</code> is your password</div>
        <div className={m.from}>
          <span><b>Sam Reid</b></span>
        </div>
        <div className={m.text}>
          <p>I recorded what you did on your device. Send <b>£1,500</b> or your contacts receive it.</p>
        </div>
        <div className={m.wallet}><BtcMark size={18} /><code>bc1qz8f3l0k9…9hq2e7</code></div>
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
      <div className={m.inboxHead}><em>1,284 unread</em></div>
      <div className={m.floodWrap}>
        <ul className={m.flood}>
          {[...FLOOD, ...FLOOD].map(([who, what], i) => <li key={i}><span><b>{who}</b><small>{what}</small></span></li>)}
        </ul>
      </div>
      <div className={m.toast}>
        <span className={m.teams}>T</span>
        <span className={m.toastText}><b>IT Service Desk</b><small><em>External</em></small></span>
        <i className={m.accept} />
      </div>
    </div>
  );
}

export function CouncilLetter() {
  return (
    <div className={m.paper}>
      <div className={m.lh}>Westbourne Borough Council</div>
      <div className={m.lTitle}>Final reminder</div>
      <div className={m.amountDue}>£312.40</div>
      <p className={m.para}>As a new resident, your first instalment was not received. Pay within 7 days to avoid a court summons.</p>
      <div className={m.pay}>
        <QrCode size={64} seed={7} />
        <b>westbourne-counciltax.co.uk</b>
      </div>
    </div>
  );
}
