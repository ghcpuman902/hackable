/* Hand written findings for the cached reports, in the same shape pass two writes for live ones (findings.ts), so
   presets and the demo look as good as a live report. One per card, in the markdown's card order; the page still
   checks them against the markdown (findingsFor) and falls back to the plain cards if a report changes. */
import type { Finding } from "./findings";

/* The explainer template: a hook headline that names what someone could do to you, a lead sentence on what it means
   for you, a sentence on how it happens, and only the tip carries a step, with a real example. */
export const PRESET_FINDINGS: Record<string, Finding[]> = {
  "Tim Cook": [
    { severity: "high", headline: "A fake you, asking staff for money",
      detail: "Your address and your face are public, so a fake Tim is easy to make. A lookalike email asks a colleague to pay quietly, and a cloned video of you sells crypto.",
      sourceIds: ["s5", "s6"] },
    { severity: "tip", headline: "A secret word beats a perfect fake",
      detail: "A cloned voice or video can copy how you look and sound, but it cannot know a phrase you never said in public.",
      action: "Agree a phrase with anyone who acts on your requests, and ask for it on any unusual one", sourceIds: ["s6"] },
  ],
  "Jensen Huang": [
    { severity: "high", headline: "Hearing emails that steal your login",
      detail: "This week a note about the hearings is the most believable lure. Someone posing as a journalist or aide writes to your address, which NVIDIA builds from first initial plus surname.",
      sourceIds: ["s3", "s4"] },
    { severity: "tip", headline: "Urgent hearing emails are fake until checked",
      detail: "A phishing link only works if you open it from the message itself.",
      action: "Reach the sender through their organisation's own website or a number you already trust", sourceIds: ["s5"] },
  ],
  "Kai Mercer": [
    { severity: "medium", headline: "Your wallet logins may already be sold",
      detail: "A program on one of your devices copied saved logins, wallet sites among them. Buyers load the saved sessions and skip your password and login codes.",
      sourceIds: ["s1"] },
    { severity: "high", headline: "A coding test that empties your wallet",
      detail: "Open to work on two sites tells a fake recruiter which test to send. Running their project copies your passwords, browser logins and wallets.",
      sourceIds: ["s2", "s3"] },
    { severity: "tip", headline: "Strangers' code never meets your wallets",
      detail: "Hidden software can only take what is on the machine that runs it.",
      action: "Open any test project in a throwaway virtual machine, or ask for GitHub Codespaces", sourceIds: [] },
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
      detail: "Scammers keep you to themselves, so telling someone you trust is what stops them.",
      action: "Talk to a friend before paying anyone you have not met, and check firms on the FCA register", sourceIds: [] },
  ],
};

export const DEMO_FINDINGS: Finding[] = [
  { severity: "medium", headline: "Your saved logins are up for sale",
    detail: "A program on one of your devices copied 23 saved logins in March. Buyers load the saved sessions and walk into your accounts.",
    sourceIds: ["s1"] },
  { severity: "high", headline: "Take home tests that steal your logins",
    detail: "Your commits tell a fake recruiter which test to send. Running it copies your passwords and wallets, and a paid tasks offer on WhatsApp is the same pitch.",
    sourceIds: ["s2", "s3", "s4"] },
  { severity: "tip", headline: "Keep strangers' code off your laptop",
    detail: "Their software can only reach what is on the machine that runs it.",
    action: "Ask for an online editor like GitHub Codespaces, or open it in a throwaway virtual machine", sourceIds: [] },
];
