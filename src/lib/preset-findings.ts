/* Hand written findings for the cached reports, in the same shape pass two writes for live ones (findings.ts), so
   presets and the demo look as good as a live report. One per card, in the markdown's card order; the page still
   checks them against the markdown (findingsFor) and falls back to the plain cards if a report changes. */
import type { Finding } from "./findings";

/* The explainer template: a hook headline that names what happens, a lead sentence on what it means for you, a
   sentence on how it happens, and for the tip a concrete step with a real example. */
export const PRESET_FINDINGS: Record<string, Finding[]> = {
  "Tim Cook": [
    { severity: "high", headline: "Fake bosses and cloned videos of you",
      detail: "Anyone can find how to reach you, so impostors use your name to rush colleagues into moving money. Others clone your face and voice in videos that sell crypto.",
      sourceIds: ["s5", "s6"] },
    { severity: "tip", headline: "A secret word beats a perfect fake",
      detail: "A cloned voice or video can copy how you look and sound, but not a word only your people know. The FBI suggests exactly this.",
      action: "Agree a phrase with anyone who acts on your requests, and ask for it on any odd call", sourceIds: ["s6"] },
  ],
  "Jensen Huang": [
    { severity: "high", headline: "Fake news alerts aimed at your inbox",
      detail: "Big news weeks bring phishing dressed up as the latest story. Your work address is easy to guess, because NVIDIA uses first initial plus surname.",
      sourceIds: ["s3", "s4"] },
    { severity: "tip", headline: "Urgent hearing emails are fake until checked",
      detail: "Phishing copies the look of real messages about the hearings and pushes you to act fast. Don't click the link or reply.",
      action: "Call the sender on a number you already trust, never one in the message", sourceIds: ["s5"] },
  ],
};

export const DEMO_FINDINGS: Finding[] = [
  { severity: "medium", headline: "Your saved logins are up for sale",
    detail: "A program on one of your devices copied 23 saved logins in March. Criminals sell logs like these and try each password on other sites.",
    action: "Change those passwords first, then turn on two step sign in", sourceIds: ["s1"] },
  { severity: "high", headline: "Take home tests that steal your logins",
    detail: "A friendly recruiter sends a coding test and asks you to run it on your laptop. Hidden code then copies your passwords and wallets; a paid tasks offer on WhatsApp is the same pitch.",
    sourceIds: ["s2", "s3", "s4"] },
  { severity: "tip", headline: "Keep strangers' code off your laptop",
    detail: "Run any recruiter project somewhere you can throw away, so nothing it does can reach your real logins.",
    action: "Ask for an online editor like GitHub Codespaces, or open it in a throwaway virtual machine", sourceIds: [] },
];
