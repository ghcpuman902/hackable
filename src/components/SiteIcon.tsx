/* A site's icon in front of a link: the stored file when we have one, else a plain globe of the same size, so a link
   never shows a broken image and its text never moves when the icon loads (the size is fixed in link-preview.css). */
import { iconFor } from "@/lib/link-preview";
import { Lucide } from "./icons";
import "./link-preview.css";

export function SiteIcon({ url, size = 16 }: { url: string; size?: 14 | 16 | 20 }) {
  const src = iconFor(url);
  const cls = `site-icon s${size}`;
  /* eslint-disable-next-line @next/next/no-img-element -- a stored 64 pixel file shown at 14 to 20, nothing to optimise */
  return src ? <img className={cls} src={src} width={size} height={size} alt="" loading="lazy" decoding="async" /> : <span className={`${cls} none`} aria-hidden="true"><Lucide name="globe" w={2.25} /></span>;
}
