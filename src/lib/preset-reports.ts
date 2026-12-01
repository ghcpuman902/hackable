/* Hand written reports for the presets and the Jane Doe Smith demo. These are the stage fallback. Keep in step with eval/golden/*.expected.md. */

const TIM_COOK = `**You are The Open Door: the most famous work inbox in tech, and you made it public yourself.**

Your address, tcook@apple.com, sits under your signature on a 2022 letter to the US Senate[^1], and you read it out to shareholders in 2016[^2]. Since 1 September 2026 you are Apple's executive chairman[^3], and @tim_cook reaches about 20 million people[^4].

> [!CAUTION]
> **Anyone can pretend to be you and ask for money.** Your address and your face are public, so a fake "Tim" is easy to make. A lookalike email asks a colleague to pay an invoice quietly[^5], and a cloned video of you promotes a crypto giveaway[^6].

**Both scams work from your public role alone.**

> [!TIP]
> **Agree a secret word with the people who act for you.** Your face and tcook@apple.com are public, so both are easy to fake, but nobody can fake a phrase you never said in public. Agree one with the staff who act on emails from tcook@apple.com, and ask for it on any payment request, as the FBI suggests[^6].

#HighValueIndividual #TheOpenDoor

[^1]: [2022 letter to the US Senate](https://9to5mac.com/wp-content/uploads/sites/6/2022/06/061022-Apple-Privacy-Letter-TC-1.pdf)
[^2]: [Tim Cook addresses shareholders](https://www.businessinsider.com/apple-ceo-tim-cook-addresses-shareholders-on-fbi-case-2016-2)
[^3]: [Apple newsroom](https://www.apple.com/newsroom/2026/04/tim-cook-to-become-apple-executive-chairman-john-ternus-to-become-apple-ceo/)
[^4]: [@tim_cook](https://x.com/tim_cook)
[^5]: [FBI: business email compromise](https://www.ic3.gov/PSA/2024/PSA240911)
[^6]: [FBI: criminals use generative AI to commit fraud](https://www.ic3.gov/PSA/2024/PSA241203)
`;

const JENSEN_HUANG = `**You are The Headline: this week, almost every story about AI has your name in it.**

NVIDIA reinstated you as chief executive on 23 November 2026[^1], and you are due before three House committees on 1 December[^2].

> [!CAUTION]
> **A fake hearing email could steal your login.** State groups send tailored phishing[^3], and this week a note about the hearings is the most believable lure there is. Someone posing as a journalist or committee aide writes to your work address, which is easy to guess because NVIDIA uses first initial plus surname[^4].

> [!TIP]
> **Check every urgent hearing email another way.** Your work address is easy to guess, and a phishing link only works if you open it from the message itself. Before you reply to anything about the 1 December hearings, find the committee's own contact page on house.gov[^5].

#HighValueIndividual #TargetOfSpies #TheHeadline

[^1]: [NVIDIA board reinstates Jensen Huang](https://nvidianews.nvidia.com/news/nvidia-board-reinstates-jensen-huang-as-president-ceo-and-board-director)
[^2]: [CNBC on the House hearings](https://www.cnbc.com/2026/11/24/jensen-huang-nvidia-congress-gtc.html)
[^3]: [CISA advisory on state backed phishing](https://www.cisa.gov/news-events/cybersecurity-advisories/aa23-341a)
[^4]: [NVIDIA email format](https://www.clay.com/dossier/nvidia-email-format)
[^5]: [NCSC: phishing, how to spot and report it](https://www.ncsc.gov.uk/guidance/suspicious-email-actions)
`;

const JANE_DOE_SMITH = `**You are The Job Hunter: someone who changed jobs recently and is easy to find on every site.**

Your email appears in public code commits, and you use the same username on several sites, so a recruiter message looks believable.

> [!WARNING]
> **Someone may be selling your saved logins.** A program on one of your devices copied 23 saved logins in March. Logs like this are sold on, and whoever buys it loads your saved sessions to open your accounts[^1].

> [!CAUTION]
> **A coding test could steal your passwords.** Your public commits tell a fake recruiter what test to send. You run their project on your laptop and hidden software copies your passwords and wallets[^2][^3], and a paid tasks offer on WhatsApp is the same pitch[^4].

> [!TIP]
> **Keep a recruiter's code off your own computer.** Your public commits invite the test, and its software can only reach what is on the machine that runs it. Ask for GitHub Codespaces, and never open their project on the laptop that holds your saved logins.

#JobHunter #NewJob

[^1]: [MITRE ATT&CK: steal web session cookie](https://attack.mitre.org/techniques/T1539/)
[^2]: [Unit 42: fake job campaigns](https://unit42.paloaltonetworks.com/two-campaigns-by-north-korea-bad-actors-target-job-hunters/)
[^3]: [FBI: North Korean social engineering](https://www.ic3.gov/PSA/2024/PSA240903)
[^4]: [FBI: paid tasks job scams](https://www.ic3.gov/PSA/2024/PSA240604)
`;

/* The three made up presets: synthetic facts, so only the scam claims carry footnotes, to their patterns' own sources. */
const KAI_MERCER = `**You are The Open Wallet: a crypto developer whose logins and job hunt are both out in the open.**

Your GitHub commits show your email, and your GitHub and LinkedIn both say you are open to work. A stealer log holds your wallet logins, and your passwords turned up in 2 leaks.

> [!WARNING]
> **Someone may already hold your wallet logins.** A stealer log lists one of your devices, with saved logins for two wallet sites. Anyone who buys the log can load those sessions and open your wallets without your password or login codes[^1].

> [!CAUTION]
> **A coding test could empty your wallet.** Your GitHub and LinkedIn both say you are open to work, so a fake recruiter knows which test to send. You run their project, and hidden code copies your passwords, browser logins and wallets[^2][^3].

> [!TIP]
> **Keep a recruiter's code away from your wallets.** Your open to work profiles invite the test, and hidden code only reaches the machine that runs it. Open any test project in a throwaway virtual machine, never on the device that holds your wallet logins.

#CryptoWorker #PublicCommitEmail #PasswordsInBreaches #StealerLog #TheOpenWallet

[^1]: [MITRE ATT&CK: steal web session cookie](https://attack.mitre.org/techniques/T1539/)
[^2]: [Unit 42: fake job campaigns](https://unit42.paloaltonetworks.com/two-campaigns-by-north-korea-bad-actors-target-job-hunters/)
[^3]: [FBI: North Korean social engineering](https://www.ic3.gov/PSA/2024/PSA240903)
`;

const ELLIS_GREY = `**You are The Quiet One: almost nothing about you is online.**

We found no breaches, no public profiles and one old mention on the web.

> [!NOTE]
> **A fake parking code needs nothing about you.** QR code scams only need a sign you walk past. A sticker over the real code on a car park sign opens a lookalike payment page that takes your card details[^1].

> [!TIP]
> **Pay only on an address you can read.** A fake code only works if you pay on the page it opens. After scanning, check the web address, and pay for parking in the operator's own app, such as RingGo.

#NoProfile #TheQuietOne

[^1]: [FBI: QR code scams](https://www.ic3.gov/PSA/2022/PSA220118)
`;

const ROSE_HART = `**You are The Open Book: your photos and hobbies are public, and they make easy small talk.**

Your public photos, hobby posts and open profile can be read by anyone. One old breach includes your email, but nothing in it pairs the address with a password.

> [!CAUTION]
> **A new friend could talk you out of money.** Your hobby posts hand a stranger the perfect opening line. They chat for weeks, then hit a sudden crisis and ask for money[^1], or show you a trading app where your savings seem to grow[^2].

> [!TIP]
> **Talk to a friend before you send money.** Your public hobby posts make a stranger's first message feel real, and a second opinion breaks the spell. Tell a friend before paying anyone you met through your hobby, and check any trading firm on the FCA register.

#RomanceTarget #TheOpenBook

[^1]: [FBI: romance scams](https://www.ic3.gov/PSA/2024/PSA240426)
[^2]: [FBI: fake investment friendships](https://www.ic3.gov/PSA/2022/PSA221003)
`;

export const PRESET_REPORTS: Record<string, string> = {
  "Tim Cook": TIM_COOK,
  "Jensen Huang": JENSEN_HUANG,
  "Kai Mercer": KAI_MERCER,
  "Ellis Grey": ELLIS_GREY,
  "Rose Hart": ROSE_HART,
};

export const DEMO_REPORT = JANE_DOE_SMITH;
