/* A preview card for one prominent link, such as a real case: its stored Open Graph image on top, then the site, the
   title and the domain. The image's space is reserved by its shape, and a link with no stored image has no image area at
   all (known when the page is built), so nothing moves as images load. */
import { ArrowUpRight } from "lucide-react";
import type { ReactNode } from "react";
import { linkCard } from "@/lib/link-preview";
import { SiteIcon } from "./SiteIcon";
import "./link-preview.css";

export function LinkCard({ url, title, outlet, date }: { url: string; title: string; outlet: string; date?: ReactNode }) {
  const c = linkCard(url, { title, outlet });
  return (
    <a className="lc" href={url} target="_blank" rel="noopener noreferrer">
      {c.image && (
        <span className="lc-img">
          {/* eslint-disable-next-line @next/next/no-img-element -- stored already cropped and compressed to this size */}
          <img src={c.image.src} width={c.image.width} height={c.image.height} alt="" loading="lazy" decoding="async" />
        </span>
      )}
      <span className="lc-body">
        <span className="lc-meta"><SiteIcon url={url} />{date}{date ? " · " : ""}{c.site}</span>
        <span className="lc-title">{c.title}</span>
        <span className="lc-domain">{c.domain}<ArrowUpRight size={16} aria-hidden="true" /></span>
      </span>
    </a>
  );
}
