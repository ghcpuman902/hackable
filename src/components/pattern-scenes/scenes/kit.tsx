/* Shared pieces for the pattern scenes: a phone status bar, a browser address bar, avatars and small glyphs.
   Everything here is decorative (the scene wrapper carries role="img" and the label). */
import k from "./kit.module.css";

export const cx = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(" ");

export function StatusBar({ time = "9:41", sos = false, light = false }: { time?: string; sos?: boolean; light?: boolean }) {
  return (
    <div className={cx(k.status, light && k.statusLight)}>
      <b>{time}</b>
      <span className={k.statusRight}>
        {sos ? <em className={k.sos}>SOS only</em> : <Bars />}
        {!sos && <Wifi />}
        <Battery />
      </span>
    </div>
  );
}

const Bars = () => (
  <svg width="15" height="10" viewBox="0 0 15 10" aria-hidden="true"><rect x="0" y="7" width="3" height="3" rx=".8" /><rect x="4" y="5" width="3" height="5" rx=".8" /><rect x="8" y="2.5" width="3" height="7.5" rx=".8" /><rect x="12" y="0" width="3" height="10" rx=".8" /></svg>
);
const Wifi = () => (
  <svg width="13" height="10" viewBox="0 0 13 10" aria-hidden="true"><path d="M6.5 2.2c1.9 0 3.6.7 4.9 1.9l1.1-1.1A8.5 8.5 0 0 0 6.5.6 8.5 8.5 0 0 0 .5 3l1.1 1.1a7 7 0 0 1 4.9-1.9Zm0 3a4 4 0 0 1 2.8 1.1l1.1-1.1a5.6 5.6 0 0 0-7.8 0l1.1 1.1a4 4 0 0 1 2.8-1.1Zm0 3a1 1 0 0 0-.8.4L6.5 9.4l.8-.8a1 1 0 0 0-.8-.4Z" /></svg>
);
const Battery = () => (
  <svg width="22" height="10" viewBox="0 0 22 10" aria-hidden="true"><rect x=".5" y=".5" width="18" height="9" rx="2.5" fill="none" stroke="currentColor" opacity=".4" /><rect x="2" y="2" width="12" height="6" rx="1.3" /><rect x="19.6" y="3.3" width="1.6" height="3.4" rx=".8" opacity=".4" /></svg>
);

export function UrlBar({ url, warn = false, lead }: { url: string; warn?: boolean; lead?: React.ReactNode }) {
  return (
    <div className={k.urlRow}>
      <span className={k.dots}><i /><i /><i /></span>
      <span className={cx(k.url, warn && k.urlWarn)}>
        {warn ? <WarnGlyph /> : <Lock />}
        <span className={k.urlText}>{lead}{url}</span>
      </span>
    </div>
  );
}

export const Lock = () => (
  <svg width="9" height="11" viewBox="0 0 9 11" aria-hidden="true" className={k.glyph}><path d="M2 4.5V3.2a2.5 2.5 0 0 1 5 0v1.3" fill="none" stroke="currentColor" strokeWidth="1.3" /><rect x=".5" y="4.5" width="8" height="6" rx="1.5" /></svg>
);
export const WarnGlyph = () => (
  <svg width="11" height="10" viewBox="0 0 11 10" aria-hidden="true" className={k.glyph}><path d="M5.5.6 10.6 9.4H.4Z" fill="currentColor" /><rect x="5" y="3.6" width="1" height="3" rx=".5" fill="#fff" /><circle cx="5.5" cy="7.8" r=".6" fill="#fff" /></svg>
);
export const Chevron = ({ dir = "left" }: { dir?: "left" | "right" | "down" }) => (
  <svg width="8" height="13" viewBox="0 0 8 13" aria-hidden="true" className={k.glyph} style={{ transform: dir === "right" ? "scaleX(-1)" : dir === "down" ? "rotate(-90deg)" : undefined }}><path d="M6.5 1 1.5 6.5l5 5.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
);
export const Clip = () => (
  <svg width="12" height="13" viewBox="0 0 12 13" aria-hidden="true" className={k.glyph}><path d="M10.5 6 6 10.5a3 3 0 0 1-4.3-4.3L6.4 1.6a2 2 0 0 1 2.8 2.8L4.6 9a1 1 0 0 1-1.4-1.4l4.2-4.2" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" /></svg>
);

const HUES: Record<string, [string, string]> = {
  rose: ["#f9c8c4", "#c2453d"], blue: ["#c9dcf8", "#2b5aa8"], green: ["#c6ead6", "#1d7a4c"], amber: ["#f7dfb0", "#a1620d"],
  violet: ["#ddd2f7", "#6142b3"], grey: ["#e3e5e8", "#555b64"], teal: ["#c3e7e6", "#16736f"],
};
export type Hue = keyof typeof HUES;
export function Avatar({ initials, hue = "grey", size = 30 }: { initials: string; hue?: Hue; size?: number }) {
  const [bg, fg] = HUES[hue];
  return <span className={k.avatar} style={{ width: size, height: size, background: bg, color: fg, fontSize: Math.round(size * 0.36) }}>{initials}</span>;
}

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
  return <svg className={className} width={size} height={size} viewBox={`-1 -1 ${N + 2} ${N + 2}`} aria-hidden="true" shapeRendering="crispEdges"><rect x="-1" y="-1" width={N + 2} height={N + 2} fill="#fff" /><path d={d} fill="#111214" /></svg>;
}

/* Three dots that pulse while someone types; static dots under reduced motion. */
export const Typing = ({ className }: { className?: string }) => <span className={cx(k.typing, className)}><i /><i /><i /></span>;
