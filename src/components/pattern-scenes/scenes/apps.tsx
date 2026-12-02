/* Scenes drawn as an app's own screen: a wallet request, a trading app, a task app, and a parking sign. */
import a from "./apps.module.css";
import { EthMark, QrCode, SceneCursor, WarnGlyph } from "./kit";

export function WalletDrainer() {
  return (
    <div className={a.app}>
      <div className={a.mark}><EthMark size={34} /></div>
      <div className={a.origin}>nft-airdrop-claim.app</div>
      <div className={a.wTitle}>Set approval for all</div>
      <div className={a.risk}><WarnGlyph /><span>Access to <b>all</b> your Pixel Foxes, now and later</span></div>
      <dl className={a.kv}>
        <div><dt>Spender</dt><dd><code>0x7a3f…c91e</code><small>Unknown</small></dd></div>
      </dl>
      <div className={a.wBtns}><span>Reject</span><span className={a.confirm}>Confirm</span></div>
      <div className={a.drained}>
        <b>Approved</b>
        <span>All Pixel Foxes moved to 0x7a3f…c91e</span>
      </div>
      <SceneCursor className={a.wdHand} />
    </div>
  );
}

export function PigButchering() {
  return (
    <div className={a.app}>
      <div className={a.total}>
        <b>£48,920.36</b>
        <span className={a.gain}>▲ £8,420.10 (20.8%) this week</span>
      </div>
      <svg className={a.chart} viewBox="0 0 280 90" preserveAspectRatio="none" aria-hidden="true">
        <defs><linearGradient id="pbg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" style={{ stopColor: "var(--s-ok)" }} stopOpacity=".18" /><stop offset="1" style={{ stopColor: "var(--s-ok)" }} stopOpacity="0" /></linearGradient></defs>
        <path d="M0 78 L20 74 L40 76 L60 68 L80 70 L100 60 L120 62 L140 52 L160 50 L180 40 L200 42 L220 30 L240 24 L260 16 L280 8 V90 H0Z" fill="url(#pbg)" />
        <path className={a.line} d="M0 78 L20 74 L40 76 L60 68 L80 70 L100 60 L120 62 L140 52 L160 50 L180 40 L200 42 L220 30 L240 24 L260 16 L280 8" fill="none" style={{ stroke: "var(--s-ok)" }} strokeWidth="2" vectorEffect="non-scaling-stroke" pathLength="1" />
      </svg>
      <div className={a.sheet}>
        <b>Withdrawal on hold</b>
        <span>Pay the 20% release tax of <strong>£9,784</strong> first.</span>
        <span className={a.sheetBtn}>Pay tax and withdraw</span>
      </div>
      <div className={a.taxPaid}>
        <b>£9,784 sent</b>
        <span>Withdrawal still on hold.</span>
      </div>
      <SceneCursor className={a.pigHand} />
    </div>
  );
}

export function TaskScam() {
  return (
    <div className={a.app}>
      <div className={a.bal}>
        <b>£214.60</b>
        <em className={a.frozen}>Frozen</em>
      </div>
      <ul className={a.tasks}>
        <li className={a.combo}><span><b>Combo order</b><small>Top up £320 to continue</small></span><em>+£96</em></li>
      </ul>
      <span className={a.locked}><svg width="13" height="15" style={{ width: "calc(13 * var(--s-u))", height: "calc(15 * var(--s-u))" }} viewBox="0 0 13 15" aria-hidden="true"><rect x="1" y="6.5" width="11" height="8" rx="2" fill="currentColor" /><path d="M3.5 6.5V4.5a3 3 0 0 1 6 0v2" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>Withdraw</span>
    </div>
  );
}

export function QrParking() {
  return (
    <div className={a.sign}>
      <div className={a.signHead}><span className={a.p}>P</span><b>Pay and display</b></div>
      <div className={a.qrZone}>
        <span className={a.orig}><QrCode size={104} seed={3} /></span>
        <span className={a.sticker}><QrCode size={104} seed={11} /><i className={a.tag}>Sticker</i></span>
        <span className={a.scanUrl}>parkfast-pay.co</span>
      </div>
    </div>
  );
}
