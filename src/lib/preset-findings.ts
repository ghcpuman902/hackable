/* Hand written findings for the cached reports, in the same shape pass two writes for live ones (findings.ts), so
   presets and the demo look as good as a live report. One per card, in the markdown's card order; the page still
   checks them against the markdown (findingsFor) and falls back to the plain cards if a report changes. */
import type { Finding } from "./findings";

export const PRESET_FINDINGS: Record<string, Finding[]> = {
  "Tim Cook": [
    { severity: "high", headline: "Anyone can pretend to be you",
      detail: "Everyone knows how to reach you, so a fake email from \u201cTim\u201d asking a colleague to move money is a known scam. So is a cloned video selling crypto.",
      sourceIds: ["s5", "s6"] },
    { severity: "tip", headline: "Agree a secret word",
      detail: "The FBI suggests a secret word or phrase that a fake voice or video can't know.",
      action: "Agree one with the people who act on your requests", sourceIds: ["s6"] },
  ],
  "Jensen Huang": [
    { severity: "high", headline: "Big news makes the best bait",
      detail: "Phishing dressed up as a news story feeds on weeks like this. Your work address is easy to guess, because NVIDIA uses first initial plus surname.",
      sourceIds: ["s3", "s4"] },
    { severity: "tip", headline: "Check urgent hearing messages another way",
      detail: "Treat any urgent message about the hearings as fake until you check it. Don't click the link or reply.",
      action: "Contact the sender through a number or address you already trust", sourceIds: ["s5"] },
  ],
};

export const DEMO_FINDINGS: Finding[] = [
  { severity: "medium", headline: "Your saved logins were copied",
    detail: "A program on one of your devices copied 23 saved logins in March. Stolen logins like these are often sold on.",
    action: "Change those passwords first", sourceIds: ["s1"] },
  { severity: "high", headline: "A coding test may be a trap",
    detail: "A recruiter's project can hide software that steals passwords and wallets when you run it. A paid tasks offer on WhatsApp is the same pitch.",
    sourceIds: ["s2", "s3", "s4"] },
  { severity: "tip", headline: "Keep recruiter projects off your main computer",
    detail: "Ask for an online editor instead.",
    action: "Open it in a throwaway virtual machine", sourceIds: [] },
];
