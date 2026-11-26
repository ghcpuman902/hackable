/* Scenes drawn as an app's own screen: a wallet request, a trading app, a task app, and a parking sign. */
import a from "./apps.module.css";
import { QrCode, StatusBar, WarnGlyph, cx } from "./kit";

export function WalletDrainer() {
  return (
    <div className={a.app}>
      <div className={a.wTop}>
        <span className={a.net}><i />Ethereum</span>
        <span className={a.acct}><i />Account 1</span>
      </div>
      <div className={a.origin}><span className={a.fav}>N</span>nft-airdrop-claim.app</div>
      <div className={a.wTitle}>Set approval for all</div>
      <div className={a.risk}><WarnGlyph /><span>Access to <b>all</b> your Pixel Foxes, now and later</span></div>
      <dl className={a.kv}>
        <div><dt>Spender</dt><dd><code>0x7a3f…c91e</code><small>Unknown</small></dd></div>
        <div><dt>Method</dt><dd><code>setApprovalForAll</code></dd></div>
        <div><dt>Network fee</dt><dd>£2.14</dd></div>
      </dl>
      <div className={a.wBtns}><span>Reject</span><span className={a.confirm}>Confirm</span></div>
    </div>
  );
}

export function PigButchering() {
  return (
    <div className={a.app}>
      <StatusBar />
      <div className={a.tHead}><span className={a.zLogo}>Z</span><b>Zentrix Global</b></div>
      <div className={a.total}>
        <small>Portfolio value</small>
        <b>£48,920.36</b>
        <span className={a.gain}>▲ £8,420.10 (20.8%) this week</span>
      </div>
      <svg className={a.chart} viewBox="0 0 280 90" preserveAspectRatio="none" aria-hidden="true">
        <defs><linearGradient id="pbg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#16a34a" stopOpacity=".18" /><stop offset="1" stopColor="#16a34a" stopOpacity="0" /></linearGradient></defs>
        <path d="M0 78 L20 74 L40 76 L60 68 L80 70 L100 60 L120 62 L140 52 L160 50 L180 40 L200 42 L220 30 L240 24 L260 16 L280 8 V90 H0Z" fill="url(#pbg)" />
        <path className={a.line} d="M0 78 L20 74 L40 76 L60 68 L80 70 L100 60 L120 62 L140 52 L160 50 L180 40 L200 42 L220 30 L240 24 L260 16 L280 8" fill="none" stroke="#16a34a" strokeWidth="2" vectorEffect="non-scaling-stroke" pathLength="1" />
      </svg>
      <div className={a.sheet}>
        <span className={a.grab} />
        <b>Withdrawal on hold</b>
        <span>Pay the 20% release tax of <strong>£9,784</strong> first.</span>
        <span className={a.sheetBtn}>Pay tax and withdraw</span>
      </div>
    </div>
  );
}

const TASKS: [string, string, string][] = [
  ["Wireless earbuds", "#dbe7f7", "+£0.84"],
  ["Linen bedding set", "#f4e3d3", "+£0.91"],
];
export function TaskScam() {
  return (
    <div className={a.app}>
      <StatusBar />
      <div className={a.tHead}><span className={cx(a.zLogo, a.oLogo)}>O</span><b>Optiva Tasks</b></div>
      <div className={a.bal}>
        <span><small>Balance</small><b>£214.60</b></span>
        <em className={a.frozen}>Frozen</em>
      </div>
      <div className={a.set}><span>Set 2</span><span>38 of 40 tasks</span></div>
      <div className={a.prog}><i /></div>
      <ul className={a.tasks}>
        {TASKS.map(([name, tint, pay]) => <li key={name}><span className={a.thumb} style={{ background: tint }} /><span><b>Rate {name}</b><small>Completed</small></span><em>{pay}</em></li>)}
        <li className={a.combo}><span className={a.thumb}><svg width="12" height="14" viewBox="0 0 9 11" aria-hidden="true"><path d="M2 4.5V3.2a2.5 2.5 0 0 1 5 0v1.3" fill="none" stroke="currentColor" strokeWidth="1.3" /><rect x=".5" y="4.5" width="8" height="6" rx="1.5" fill="currentColor" /></svg></span><span><b>Combo order</b><small>Top up £320 to continue</small></span><em>+£96</em></li>
      </ul>
    </div>
  );
}

export function QrParking() {
  return (
    <div className={a.sign}>
      <div className={a.signHead}><span className={a.p}>P</span><span><b>Pay and display</b><small>Location 4821 · Mill Street</small></span></div>
      <dl className={a.tariff}>
        <div><dt>Up to 1 hour</dt><dd>£2.40</dd></div>
        <div><dt>Up to 2 hours</dt><dd>£4.60</dd></div>
      </dl>
      <div className={a.qrZone}>
        <span className={a.orig}><QrCode size={84} seed={3} /><small>Pay by app</small></span>
        <span className={a.sticker}><QrCode size={84} seed={11} /><small>Scan to pay faster</small></span>
        <span className={a.scanUrl}><i />parkfast-pay.co</span>
      </div>
    </div>
  );
}
