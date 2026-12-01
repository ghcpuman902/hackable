/* Hand written findings for the cached reports, in the same shape pass two writes for live ones (findings.ts), so
   presets and the demo look as good as a live report. One per card, in the markdown's card order; the page still
   checks them against the markdown (findingsFor) and falls back to the plain cards if a report changes. */
import type { Finding } from "./findings";
import type { FoundFact } from "./found-facts";
import { SAMPLE } from "./source-logo";

/* The explainer template: a hook headline that names what someone could do to you, a lead sentence on what it means
   for you, a sentence on how it happens, and only the tip carries a step, with a real example. */
export const PRESET_FINDINGS: Record<string, Finding[]> = {
  "Tim Cook": [
    { severity: "high", headline: "A fake you, asking staff for money",
      detail: "Your address and your face are public, so a fake Tim is easy to make. A lookalike email asks a colleague to pay quietly, and a cloned video of you sells crypto.",
      sourceIds: ["s5", "s6"] },
    { severity: "tip", headline: "A secret word beats a fake Tim",
      detail: "Your face and tcook@apple.com are public, so both are easy to fake. Nobody can fake a phrase you never said in public.",
      action: "Agree a phrase with staff who act on tcook@apple.com emails, and ask for it on any payment request", sourceIds: ["s6"] },
  ],
  "Jensen Huang": [
    { severity: "high", headline: "Hearing emails that steal your login",
      detail: "This week a note about the hearings is the most believable lure. Someone posing as a journalist or aide writes to your address, which NVIDIA builds from first initial plus surname.",
      sourceIds: ["s3", "s4"] },
    { severity: "tip", headline: "Urgent hearing emails are fake until checked",
      detail: "Your work address is easy to guess, so a fake aide can write to you this week. A link only works if you open it from the message.",
      action: "Before replying about the 1 December hearings, find the committee's own contact page on house.gov", sourceIds: ["s5"] },
  ],
  "Kai Mercer": [
    { severity: "medium", headline: "Your wallet logins may already be for sale",
      detail: "Anyone who buys that log can load your saved sessions. They open your wallets without your password or login codes.",
      sourceIds: ["s1"] },
    { severity: "high", headline: "A coding test that empties your wallet",
      detail: "That tells a fake recruiter which test to send. You run their project, and hidden code copies your passwords, browser logins and wallets.",
      sourceIds: ["s2", "s3"] },
    { severity: "tip", headline: "Strangers' code never meets your wallets",
      detail: "Your open to work profiles invite the test, and hidden code only reaches the machine that runs it.",
      action: "Open test projects in a throwaway virtual machine, never on the device with your wallet logins", sourceIds: [] },
  ],
  "Ellis Grey": [
    { severity: "low", headline: "A fake parking code needs nothing about you",
      detail: "QR code scams only need a sign you walk past. A sticker over the real code opens a lookalike page that takes your card details.",
      sourceIds: ["s1"] },
    { severity: "tip", headline: "Pay only on an address you can read",
      detail: "A fake code only works if you pay on the page it opens.",
      action: "Check the web address after scanning, and pay for parking in the operator's own app, such as RingGo", sourceIds: [] },
  ],
  "Rose Hart": [
    { severity: "high", headline: "A new friend with a sudden crisis",
      detail: "Your hobby posts hand a stranger the perfect opening line. After weeks of chat comes a plea for money, or a trading app where your savings seem to grow.",
      sourceIds: ["s1", "s2"] },
    { severity: "tip", headline: "A second opinion breaks the spell",
      detail: "Your public hobby posts make a stranger's first message feel real. A second opinion breaks the spell they build.",
      action: "Tell a friend before paying anyone you met through your hobby, and check firms on the FCA register", sourceIds: [] },
  ],
};

export const DEMO_FINDINGS: Finding[] = [
  { severity: "medium", headline: "Your saved logins may be for sale",
    detail: "Logs like this are sold on. Whoever buys it loads your saved sessions and opens your accounts without a password.",
    sourceIds: ["s1"] },
  { severity: "high", headline: "Take home tests that steal your logins",
    detail: "That tells a fake recruiter which test to send. You run it, and it copies your passwords and wallets, the same trick as a paid tasks offer on WhatsApp.",
    sourceIds: ["s2", "s3", "s4"] },
  { severity: "tip", headline: "Keep strangers' code off your laptop",
    detail: "Your public commits invite the test, and its software only reaches the machine that runs it.",
    action: "Ask for GitHub Codespaces, and never open their project on the laptop with your saved logins", sourceIds: [] },
];

/* What each preset's risk cards are about, as a live scan's found-facts.ts would write it: what was found, where, and
   by which kind of check. Public figures get public role facts only; the made up people get made up facts. The card's
   own words pick its fact (foundFor), through each fact's keys. */
export const PRESET_FOUND: Record<string, FoundFact[]> = {
  "Tim Cook": [
    { topic: "web", url: "https://9to5mac.com/wp-content/uploads/sites/6/2022/06/061022-Apple-Privacy-Letter-TC-1.pdf", label: "2022 letter to the US Senate", keys: ["Tim"],
      text: "Your work address, tcook@apple.com, is on your 2022 letter to the US Senate, and @tim_cook reaches about 20 million people." },
  ],
  "Jensen Huang": [
    { topic: "news", url: "https://www.cnbc.com/2026/11/24/jensen-huang-nvidia-congress-gtc.html", label: "CNBC on the House hearings", keys: ["hearing"],
      text: "You face three House committees on 1 December, and NVIDIA work addresses use first initial plus surname." },
  ],
  "Kai Mercer": [
    { topic: "stealer", url: SAMPLE, keys: ["saved sessions", "wallets without"],
      text: "A stealer log search lists one infected device for your email, with saved logins for two wallet sites." },
    { topic: "job", url: SAMPLE, keys: ["recruiter"],
      text: "Your GitHub and LinkedIn profiles both say you are open to work." },
  ],
  "Ellis Grey": [
    { topic: "web", url: SAMPLE, keys: ["QR", "sign"],
      text: "We found no breaches and no public profiles for you, and one old mention on the web." },
  ],
  "Rose Hart": [
    { topic: "web", url: SAMPLE, keys: ["hobby"],
      text: "Your photos and hobby posts are public, and one old breach lists your email without a password." },
  ],
};

export const DEMO_FOUND: FoundFact[] = [
  { topic: "stealer", url: SAMPLE, keys: ["saved sessions"],
    text: "A stealer log search lists one of your devices, with 23 saved logins copied in March." },
  { topic: "github", url: SAMPLE, keys: ["recruiter"],
    text: "Your email is in public commits, and you use the same username on several sites." },
];
