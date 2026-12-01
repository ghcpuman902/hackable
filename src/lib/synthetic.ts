import type { MaybePage } from "./maybe-groups";
/* Synthetic data only. No network calls. */
import type { Brand } from "@/components/brand-icons";
import type { PatternId } from "./patterns";
export type { Profile } from "./patterns";

/* ---- scan sources: one AI SDK tool each, one fan card each ---- */
export type ScanTool = "web" | "linkedin" | "github" | "hudsonRock" | "leakCheck" | "hibpTest"
  | "forum" | "peopleSearch" | "publicContact" | "social";
/* source, detail and facts are set only by live checks (SCAN_MODE=live); synthetic results leave them out.
   facts carry what the live report is built from. */
export type WebResultFact = { title: string; url: string; content?: string; status?: "confirmed" | "possible" };
export type Facts = {
  emails?: string[]; repos?: string[]; passwords?: boolean;
  /* creds: a stealer log, combolist or credential stuffing list. checked: the breach sources that answered. */
  breaches?: { name: string; date?: string; email?: string; passwords?: boolean; creds?: boolean }[];
  pastes?: { name: string; date?: string; email?: string; creds?: boolean }[]; checked?: string[];
  devices?: string[]; stealerLists?: string[]; noDevice?: boolean; profiles?: string[]; linked?: string[]; domains?: string[]; results?: number; username?: string; urls?: string[]; webResults?: WebResultFact[]; possibleWebResults?: WebResultFact[];
  /* Emails publicly listed for the person, each with the page it is on (the second search). */
  publicEmails?: { email: string; url: string; own?: boolean }[];
  /* Results that match the name alone, with no handle or email: maybe a namesake. Shown only as "Is this you?" links,
     never used in a card and never sent to a model. Each keeps only public headline facts (maybe-groups.ts). */
  maybe?: MaybePage[];
  /* The exact lookups a check made, as links a person can open to see the same answer (a Hudson Rock search for that
     email, the Have I Been Pwned page for it, and so on). */
  lookups?: { label: string; url: string }[];
  /* What the public Gravatar profile shows, for the preview in the report. */
  gravatar?: GravatarPreview;
};
export type GravatarPreview = { url?: string; avatar?: string; name?: string; bio?: string; location?: string; accounts: { label: string; url?: string }[] };
export type ScanResult = { found: string; hit: boolean; source?: "live" | "skipped" | "unavailable"; detail?: string; facts?: Facts };

export type FanCard = {
  tool: ScanTool;
  title: string;
  icon: { brand: Brand } | { lucide: string; bg: string };
  checking: string;
  result: ScanResult;
  /* shown on phones (the 06 phone scene has six check rows) */
  phone?: boolean;
};

/* Run order, as in 06: each source lights up in turn. Phone sources come first so the phone list fills top to bottom.
   Keep every status line under about 30 characters so it fits one 13px row at 390px. */
export const FAN: FanCard[] = [
  { tool: "hibpTest", title: "Data breaches", icon: { lucide: "shield-alert", bg: "#e5484d" },
    checking: "Checking breaches", result: { found: "Found: 3 breaches", hit: true }, phone: true },
  { tool: "github", title: "GitHub", icon: { brand: "github" },
    checking: "Checking GitHub", result: { found: "Found: email in commits", hit: true }, phone: true },
  { tool: "linkedin", title: "LinkedIn", icon: { brand: "linkedin" },
    checking: "Checking LinkedIn", result: { found: "Found: open to work", hit: false }, phone: true },
  { tool: "hudsonRock", title: "Stolen logins", icon: { lucide: "key-round", bg: "#f99c00" },
    checking: "Checking stealer logs", result: { found: "Found: 23 saved logins", hit: true }, phone: true },
  { tool: "peopleSearch", title: "People search", icon: { lucide: "user-search", bg: "#8e51ff" },
    checking: "Checking people search", result: { found: "Found: home town", hit: true }, phone: true },
  { tool: "publicContact", title: "Phone", icon: { lucide: "phone-call", bg: "#009767" },
    checking: "Checking your number", result: { found: "Found: mobile number", hit: true }, phone: true },
  { tool: "web", title: "Web", icon: { lucide: "globe", bg: "#00a5ef" },
    checking: "Checking the web", result: { found: "Found: 14 mentions", hit: false } },
  { tool: "leakCheck", title: "Leaked passwords", icon: { lucide: "lock", bg: "#0A66C2" },
    checking: "Checking leak lists", result: { found: "Found: 3 passwords", hit: true } },
  /* Generic icons: these checks cover many sites (Gravatar, forums, giveaway scams), so no one brand logo fits. */
  { tool: "social", title: "Social", icon: { lucide: "at-sign", bg: "#dd2a7b" },
    checking: "Checking social", result: { found: "Found: public profile", hit: false } },
  { tool: "forum", title: "Forums", icon: { lucide: "messages-square", bg: "#FF6600" },
    checking: "Checking forums", result: { found: "Found: 3 old posts", hit: false } },
];
/* Live mode has no free source for people search or phone numbers, so those cards are dropped. The rest keep
   the 06 order, and the first six still fill the phone list. */
export const LIVE_DROPPED: ScanTool[] = ["peopleSearch", "publicContact"];
const PHONE_ROWS = FAN.filter((c) => c.phone).length;
const LIVE_FAN: FanCard[] = FAN.filter((c) => !LIVE_DROPPED.includes(c.tool)).map((c, i) => ({ ...c, phone: i < PHONE_ROWS }));
export const fanFor = (live: boolean): FanCard[] => (live ? LIVE_FAN : FAN);

/* Timing, as in 06: sources are checked one at a time. A new one starts every STEP_MS and
   each takes CHECK_MS, which is shorter, so only one card is checking at any moment. */
export const START_MS = 300;
/* Cached reports (presets and the Jane Doe Smith demo) run the same steps, compressed so the report is settled within 2s of the click. */
export const QUICK = { start: 60, step: 120, check: 90 };
export const STEP_MS = 720;
export const CHECK_MS = 640;

/* ---- landing ---- */

/* Recent people. `found` = where they were found, shown as small platform tiles under the name. */
export type Found = "linkedin" | "github" | "breach" | "forum" | "x" | "social" | "phone" | "web";
export const PEOPLE: { n: string; av: string; img?: string; found: Found[]; q: string }[] = [
  { n: "Jane Doe Smith", av: "#fde68a", img: "/avatars/jane-doe-smith.webp", found: ["linkedin", "github", "breach"], q: "Jane Doe Smith, jane@hibp-integration-tests.com, linkedin.com/in/janedoe-demo" },
  { n: "Alex Chen", av: "#bae6fd", img: "/avatars/alex-chen.webp", found: ["github", "forum", "x"], q: "Alex Chen, @alexchen, github.com/alexchen" },
  { n: "Priya Kapoor", av: "#fbcfe8", img: "/avatars/priya-kapoor.webp", found: ["social", "phone", "breach"], q: "Priya Kapoor, priya.k@example.org, +44 7700 900123" },
  { n: "Mark Reynolds", av: "#bbf7d0", img: "/avatars/mark-reynolds.webp", found: ["linkedin", "web"], q: "Mark Reynolds, linkedin.com/in/markreynolds" },
];

/* The services a live report really asks, shown on the landing page as logos. LinkedIn is read through web search
   results, never fetched. Have I Been Pwned is left out: it is only a local cache for consenting test emails. */
/* what: what we look at in that source, as live-sources.ts checks it. Shown when a source opens into a pill. */
export const SOURCES: { n: string; what: string; logo: { brand: Brand } | { src: string } }[] = [
  { n: "GitHub", what: "public commits and profile", logo: { brand: "github" } },
  { n: "LinkedIn", what: "profile in web results", logo: { brand: "linkedin" } },
  { n: "Hacker News", what: "public profile", logo: { brand: "hackernews" } },
  { n: "Gravatar", what: "your email's profile", logo: { brand: "gravatar" } },
  { n: "Keybase", what: "public profile", logo: { brand: "keybase" } },
  { n: "LeakCheck", what: "breached passwords", logo: { src: "/brand/sources/leakcheck.svg" } },
  { n: "XposedOrNot", what: "data breaches", logo: { src: "/brand/sources/xposedornot.svg" } },
  { n: "Hudson Rock", what: "infostealer logs", logo: { src: "/brand/sources/hudson-rock.png" } },
];

/* ---- report ---- */
export type MiniName = "flood" | "breach" | "steal" | "prof";

/* The demo report's patterns (synthetic mode): the first two, then one more behind a button. */
export const LEAD_PATTERNS: PatternId[] = ["contagious-interview", "email-bomb-fake-it-support"];
export const EXTRA_PATTERNS: PatternId[] = ["pass-the-cookie"];

export const DEMO_EMAIL = "jane@hibp-integration-tests.com";
export const DEMO_CHIPS = "Jane Doe, jane@hibp-integration-tests.com, linkedin.com/in/janedoe-demo";
/* The synthetic demo person (Jane Doe Smith, or the /?demo chips in synthetic mode): her report is cached, never live. */
const norm = (q: string) => q.split(/[,;\n]+/).map((s) => s.trim().toLowerCase()).filter(Boolean).join(",");
export const isDemoQuery = (q: string) => [PEOPLE[0].q, DEMO_CHIPS].some((d) => norm(d) === norm(q));
