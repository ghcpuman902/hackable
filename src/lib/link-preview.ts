/* What an external link shows: a stored Open Graph card for the real cases, a stored site icon for every other link.
   Both are fetched once by scripts/fetch-link-previews.mjs and committed (src/data/link-cards.json, link-icons.json and
   public/link-previews), so the browser never asks a third party for an image or an icon. A link with nothing stored
   still gets a tidy fallback: its site name and domain, with no image and a plain globe in place of the icon. Pure, so
   it is tested. */
import cardData from "../data/link-cards.json";
import iconData from "../data/link-icons.json";

type StoredCard = { status: string; title?: string; site?: string; image?: string; width?: number; height?: number };
const CARDS = cardData as Record<string, StoredCard>;
const ICON_HOSTS: ReadonlySet<string> = new Set(iconData as string[]);

/* The card image's shape. Every stored image is cropped to it, so the space can be reserved before it loads. */
export const CARD_IMAGE = { width: 640, height: 335 } as const;

/* The domain of an address without www, or "" when it is not an address. */
export function domainOf(url: string): string {
  try { return new URL(url).hostname.toLowerCase().replace(/^www\./, ""); } catch { return ""; }
}

/* The stored icon of a site, or null when there is none (the page shows the globe then). */
export function iconFor(urlOrHost: string): string | null {
  const host = urlOrHost.includes("/") || urlOrHost.includes(":") ? domainOf(urlOrHost) : urlOrHost.toLowerCase().replace(/^www\./, "");
  return ICON_HOSTS.has(host) ? `/link-previews/icons/${host}.png` : null;
}

export type LinkCard = {
  url: string; domain: string;
  /* The outlet we name, else the page's own site name, else the domain. */
  site: string;
  /* The title we hold for the link, else the page's own Open Graph title, else the domain. */
  title: string;
  icon: string | null;
  image: { src: string; width: number; height: number } | null;
};

export function linkCard(url: string, own: { title?: string; outlet?: string } = {}): LinkCard {
  const stored = CARDS[url];
  const domain = domainOf(url);
  return {
    url, domain,
    site: own.outlet?.trim() || stored?.site?.trim() || domain,
    title: own.title?.trim() || stored?.title?.trim() || domain,
    icon: iconFor(domain),
    image: stored?.image ? { src: stored.image, width: stored.width ?? CARD_IMAGE.width, height: stored.height ?? CARD_IMAGE.height } : null,
  };
}
