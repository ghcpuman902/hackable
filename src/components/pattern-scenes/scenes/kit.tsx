/* Shared pieces for the pattern scenes: a URL line, small glyphs and brand marks.
   Everything here is decorative (the scene wrapper carries role="img" and the label). */
import k from "./kit.module.css";

export const cx = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(" ");

/* A pointer the scenes can walk across a card. Hidden when the person prefers less motion. */
export function SceneCursor({ className }: { className?: string }) {
  return (
    <svg className={cx(k.cursor, className)} width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M5 2.8v18.2l5.1-4.6 3.2 7.4 2.8-1.2-3.2-7.3L20 14.2Z" fill="currentColor" stroke="var(--s-bg)" strokeWidth="1.4" strokeLinejoin="round" />
    </svg>
  );
}

/* Only used where the address itself is the giveaway: the URL, nothing around it. */
export function UrlBar({ url, warn = false }: { url: string; warn?: boolean }) {
  return (
    <div className={k.urlRow}>
      <span className={cx(k.url, warn && k.urlWarn)}>{warn && <WarnGlyph />}<span className={k.urlText}>{url}</span></span>
    </div>
  );
}

export const WarnGlyph = () => (
  <svg width="11" height="10" style={{ width: "calc(11 * var(--s-u))", height: "calc(10 * var(--s-u))" }} viewBox="0 0 11 10" aria-hidden="true" className={k.glyph}><path d="M5.5.6 10.6 9.4H.4Z" fill="currentColor" /><rect x="5" y="3.6" width="1" height="3" rx=".5" style={{ fill: "var(--s-bg)" }} /><circle cx="5.5" cy="7.8" r=".6" style={{ fill: "var(--s-bg)" }} /></svg>
);

/* Simple brand marks, drawn inline. */
export const EthMark = ({ size = 22 }: { size?: number }) => (
  <svg width={size * 0.64} height={size} style={{ width: `calc(${size * 0.64} * var(--s-u))`, height: `calc(${size} * var(--s-u))` }} viewBox="0 0 16 25" aria-hidden="true"><path d="M8 0 .2 12.8 8 17.3l7.8-4.5Z" fill="#454a75" /><path d="M8 0v17.3l7.8-4.5Z" fill="#8a92b2" /><path d="M8 18.7.2 14.2 8 25l7.8-10.8Z" fill="#454a75" /><path d="M8 18.7V25l7.8-10.8Z" fill="#8a92b2" />{/* brand: Ethereum */}</svg>
);
export const BtcMark = ({ size = 16 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden="true" style={{ width: `calc(${size} * var(--s-u))`, height: `calc(${size} * var(--s-u))`, display: "inline-block", verticalAlign: "-0.2em" }}><circle cx="8" cy="8" r="8" fill="#f7931a" /><path d="M6 4.2h2.6c1.1 0 1.8.5 1.8 1.4 0 .7-.4 1.1-1 1.3.8.2 1.3.7 1.3 1.5 0 1-.8 1.6-2 1.6H6Zm1.3 1v1.2h1.1c.4 0 .7-.2.7-.6s-.3-.6-.7-.6Zm0 2.1v1.4h1.2c.5 0 .8-.2.8-.7s-.3-.7-.8-.7ZM7.2 3v1.2M8.6 3v1.2M7.2 10.8V12M8.6 10.8V12" fill="none" stroke="#fff" strokeWidth=".9" strokeLinecap="butt" />{/* brand: Bitcoin */}</svg>
);

/* A 25 by 25 QR-looking grid: three finder squares and seeded noise, drawn as one SVG path. */
export function QrCode({ size = 60, seed = 1, className }: { size?: number; seed?: number; className?: string }) {
  const N = 25;
  let s = seed * 9301 + 49297;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  const finder = (x: number, y: number) => {
    for (const [fx, fy] of [[0, 0], [N - 7, 0], [0, N - 7]]) {
      const dx = x - fx, dy = y - fy;
      if (dx >= -1 && dx <= 7 && dy >= -1 && dy <= 7) {
        if (dx < 0 || dy < 0 || dx > 6 || dy > 6) return 0;
        const edge = dx === 0 || dy === 0 || dx === 6 || dy === 6;
        const core = dx >= 2 && dx <= 4 && dy >= 2 && dy <= 4;
        return edge || core ? 1 : 0;
      }
    }
    return -1;
  };
  let d = "";
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const f = finder(x, y);
    if (f === 1 || (f === -1 && rnd() > 0.52)) d += `M${x} ${y}h1v1h-1z`;
  }
  return <svg className={className} width={size} height={size} style={{ width: `calc(${size} * var(--s-u))`, height: `calc(${size} * var(--s-u))` }} viewBox={`-1 -1 ${N + 2} ${N + 2}`} aria-hidden="true" shapeRendering="crispEdges"><rect x="-1" y="-1" width={N + 2} height={N + 2} style={{ fill: "var(--s-bg)" }} /><path d={d} style={{ fill: "var(--s-text)" }} /></svg>;
}
