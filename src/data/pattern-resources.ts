// Further reading for the pattern sheet: write-ups by other people (agencies, regulators, newsrooms, researchers) who
// explain each pattern in more depth than a card can. Two to four per pattern, kept apart from `sources` in
// fraud-patterns.json (the evidence behind a card) and from the dated cases in the catalogue. Every address was checked
// for a 200 answer on 2 Dec 2026. Titles are short plain descriptions and use no dashes, like the rest of the copy.

import type { PatternId } from "@/lib/patterns";

export type PatternResource = { title: string; outlet: string; url: string };

const r = (outlet: string, title: string, url: string): PatternResource => ({ title, outlet, url });

export const PATTERN_RESOURCES: Record<PatternId, readonly PatternResource[]> = {
  "contagious-interview": [
    r("Palo Alto Networks Unit 42", "How North Korean actors pose as recruiters to reach tech job seekers", "https://unit42.paloaltonetworks.com/north-korean-threat-actors-lure-tech-job-seekers-as-fake-recruiters/"),
    r("Atlassian", "From fake interviews to malicious repositories", "https://www.atlassian.com/blog/how-we-build/disrupting-contagious-interview"),
    r("FBI IC3", "North Korea targeting the crypto industry with social engineering", "https://www.ic3.gov/PSA/2024/PSA240903"),
  ],
  "email-bomb-fake-it-support": [
    r("Microsoft Threat Intelligence", "How attackers misuse Quick Assist after flooding an inbox", "https://www.microsoft.com/en-us/security/blog/2024/05/15/threat-actors-misusing-quick-assist-in-social-engineering-attacks-leading-to-ransomware/"),
    r("CISA and FBI", "Black Basta ransomware advisory", "https://www.cisa.gov/news-events/cybersecurity-advisories/aa24-131a"),
    r("Rapid7", "The social engineering campaign linked to Black Basta", "https://www.rapid7.com/blog/post/2024/05/10/ongoing-social-engineering-campaign-linked-to-black-basta-ransomware-operators/"),
    r("CyberScoop", "Ransomware groups pose as fake tech support over Teams", "https://cyberscoop.com/ransomware-groups-pose-as-fake-tech-support-over-teams/"),
  ],
  "pass-the-cookie": [
    r("Microsoft Security", "Token tactics: how to prevent, detect and respond to cloud token theft", "https://www.microsoft.com/en-us/security/blog/2022/11/16/token-tactics-how-to-prevent-detect-and-respond-to-cloud-token-theft/"),
    r("CISA and FBI", "LummaC2 infostealer advisory", "https://www.cisa.gov/news-events/cybersecurity-advisories/aa25-141b"),
    r("MITRE ATT&CK", "Steal web session cookie, technique T1539", "https://attack.mitre.org/techniques/T1539/"),
  ],
  "fake-boss-payment": [
    r("Microsoft Security", "What is business email compromise", "https://www.microsoft.com/en-us/security/business/security-101/what-is-business-email-compromise-bec"),
    r("FBI IC3", "Business email compromise, the 55 billion dollar scam", "https://www.ic3.gov/PSA/2024/PSA240911"),
    r("CNN", "How a deepfake video call cost Arup 25 million dollars", "https://www.cnn.com/2024/05/16/tech/arup-deepfake-scam-loss-hong-kong-intl-hnk"),
  ],
  "deepfake-crypto-giveaway": [
    r("Bitdefender Labs", "Stream jacking 2.0: deepfakes on hijacked YouTube channels", "https://www.bitdefender.com/en-us/blog/labs/stream-jacking-2-0-deep-fakes-power-account-takeovers-on-youtube-to-maximize-crypto-doubling-scams"),
    r("Help Net Security", "The dark side of YouTube: malicious links, phishing and deepfakes", "https://www.helpnetsecurity.com/2025/04/23/most-common-youtube-scams/"),
    r("Which?", "How to spot and avoid AI scams", "https://www.which.co.uk/consumer-rights/advice/how-to-spot-and-avoid-ai-scams-aaDn52A8nDhR"),
  ],
  "state-spearphishing": [
    r("The Citizen Lab", "Rivers of Phish: phishing aimed at Russia's perceived enemies", "https://citizenlab.ca/research/sophisticated-phishing-targets-russias-perceived-enemies-around-the-globe/"),
    r("Google Threat Intelligence", "What's in an ASP? Phishing aimed at academics and critics of Russia", "https://cloud.google.com/blog/topics/threat-intelligence/creative-phishing-academics-critics-of-russia"),
    r("Google", "Advanced Protection Programme for people at high risk", "https://landing.google.com/advancedprotection/"),
    r("Access Now", "Digital Security Helpline, free help for civil society", "https://www.accessnow.org/help/"),
  ],
  "wallet-drainer": [
    r("Chainalysis", "Understanding crypto drainers", "https://www.chainalysis.com/blog/crypto-drainers/"),
    r("Check Point Research", "Wallet scam: a case study in crypto drainer tactics", "https://research.checkpoint.com/2024/wallet-scam-a-case-study-in-crypto-drainer-tactics/"),
    r("ethereum.org", "Ethereum security and scam prevention", "https://ethereum.org/security/"),
    r("Revoke.cash", "Learn about web3 security and token approvals", "https://revoke.cash/learn"),
  ],
  "sim-swap": [
    /* NCSC added 8 Dec 2026 and checked for a 200 answer that day. It takes the Cifas slot, since that report is already
       listed under Real cases on the same sheet. */
    r("NCSC", "SIM swap fraud: how criminals use phone numbers to access your online accounts", "https://www.ncsc.gov.uk/blogs/sim-swap-fraud-how-criminals-use-phone-numbers-to-access-your-online-accounts"),
    r("Krebs on Security", "Busting SIM swappers and SIM swap myths", "https://krebsonsecurity.com/2018/11/busting-sim-swappers-and-sim-swap-myths/"),
    r("Which?", "Mobile networks must step up to prevent SIM swap fraud", "https://www.which.co.uk/news/article/how-weak-security-checks-leave-the-door-unlocked-for-sim-swap-scammers-aSsLN6p0CMRq"),
    r("Krebs on Security", "Can we stop pretending SMS is secure now?", "https://krebsonsecurity.com/2021/03/can-we-stop-pretending-sms-is-secure-now/"),
  ],
  "pig-butchering": [
    r("Krebs on Security", "Massive losses define the epidemic of pig butchering", "https://krebsonsecurity.com/2022/07/massive-losses-define-epidemic-of-pig-butchering/"),
    r("FBI IC3", "Cryptocurrency investment schemes", "https://www.ic3.gov/PSA/2022/PSA221003"),
    r("Financial Conduct Authority", "Protect yourself from investment scams", "https://www.fca.org.uk/consumers/protect-yourself-scams"),
  ],
  "romance-scam": [
    r("Which?", "Signs of a romance scam", "https://www.which.co.uk/news/article/signs-of-a-romance-scam-anwtT9T4qCEd"),
    r("Which?", "Men in their twenties hit hardest by romance fraud", "https://www.which.co.uk/news/article/men-in-their-twenties-hit-hardest-by-romance-fraud-a4NkN1x6YEcY"),
    r("FBI IC3", "New verification schemes target users of online dating platforms", "https://www.ic3.gov/PSA/2024/PSA240426"),
  ],
  "task-scam": [
    r("Which?", "All you need to know about task scams", "https://www.which.co.uk/news/article/all-you-need-to-know-about-task-scams-ahqWP8Q1MreC"),
    r("Which?", "Know the signs of a job scam", "https://www.which.co.uk/news/article/know-the-signs-of-a-job-scam-aSXzi3R94fnj"),
    r("FBI IC3", "Scammers defraud people through work from home offers", "https://www.ic3.gov/PSA/2024/PSA240604"),
    r("BleepingComputer", "Online task scams hook victims like gambling", "https://www.bleepingcomputer.com/news/security/ftc-warns-of-online-task-job-scams-hooking-victims-like-gambling/"),
  ],
  "fake-bank-call": [
    r("Stop Scams UK", "159, the number that reaches your bank", "https://stopscamsuk.org.uk/our-programmes/159-phone-number/"),
    r("Citizens Advice", "Check if something might be a scam", "https://www.citizensadvice.org.uk/consumer/scams/check-if-something-might-be-a-scam/"),
    r("Which?", "What to know about the UK's most common crime", "https://www.which.co.uk/news/article/fraudsters-stole-almost-1.3bn-from-us-in-2025-what-to-know-about-the-uks-most-common-crime-a2wOr1F5NUJu"),
    r("FBI IC3", "Fake payroll and bank portals, then a call from the bank", "https://www.ic3.gov/PSA/2025/PSA250424"),
  ],
  "news-hook-phishing": [
    r("NCSC", "Phishing scams: how to spot and report them", "https://www.ncsc.gov.uk/collection/phishing-scams"),
    r("CISA", "Recognise and report phishing", "https://www.cisa.gov/secure-our-world/recognize-and-report-phishing"),
    r("Google Threat Intelligence", "Uncharmed: untangling Iran's APT42 operations", "https://cloud.google.com/blog/topics/threat-intelligence/untangling-iran-apt42-operations"),
  ],
  "payroll-change": [
    r("Microsoft Threat Intelligence", "Investigating targeted payroll pirate attacks at US universities", "https://www.microsoft.com/en-us/security/blog/2025/10/09/investigating-targeted-payroll-pirate-attacks-affecting-us-universities/"),
    r("The Register", "Payroll pirates conned the help desk and stole employees' pay", "https://www.theregister.com/security/2026/02/11/payroll-pirates-conned-the-help-desk-stole-employees-pay/4414984"),
    r("FBI IC3", "Fake employee self service websites steal details and pay", "https://www.ic3.gov/PSA/2025/PSA250424"),
  ],
  "after-move-council-letter": [
    r("GOV.UK", "Change the address on your driving licence, free on GOV.UK", "https://www.gov.uk/change-address-driving-licence"),
    r("Which?", "How to spot a copycat website", "https://www.which.co.uk/consumer-rights/advice/how-to-spot-a-copycat-website-a4iDh0D1VIP7"),
    r("Which?", "Rip off checking firms in driving licence searches", "https://www.which.co.uk/news/article/rip-off-checking-firms-appear-in-73-of-driving-licence-renewal-searches-which-warns-a0sSw6E46swq"),
    r("GOV.UK", "Motorists warned of sites charging for free DVLA services", "https://www.gov.uk/government/news/motorists-warned-of-websites-charging-a-premium-for-dvla-services-free-on-govuk"),
  ],
  "marketplace-fake-buyer": [
    r("Which?", "How we listed fake bargains on marketplace websites", "https://www.which.co.uk/news/article/its-a-steal-how-we-listed-fake-bargains-on-marketplace-websites-aQDLs8m1bFWa"),
    r("Avast", "How to avoid the fake buyers flooding Facebook Marketplace", "https://blog.avast.com/how-to-avoid-the-fake-buyers-flooding-facebook-marketplace"),
    r("Police Scotland", "Online marketplace fraud", "https://www.scotland.police.uk/advice/scams-and-frauds/online-marketplace-fraud/"),
  ],
  "fake-booking-or-visa": [
    r("Malwarebytes", "Travellers to the UK targeted in ETA scams", "https://www.malwarebytes.com/blog/news/2025/09/travelers-to-the-uk-targeted-in-eta-scams"),
    r("Malwarebytes", "A Booking.com reservation abused to steal from travellers", "https://www.malwarebytes.com/blog/news/2025/06/booking-com-abused-by-cybercriminals-to-steal-from-travelers"),
    r("Bitdefender", "How WhatsApp hotel scams target travellers", "https://www.bitdefender.com/en-us/blog/hotforsecurity/travelers-targeted-by-whatsapp-hotel-scams"),
    r("GOV.UK", "Get an electronic travel authorisation, the official route", "https://www.gov.uk/eta"),
  ],
  "qr-code-phishing": [
    r("NCSC", "QR codes, what's the real risk?", "https://www.ncsc.gov.uk/blog-post/qr-codes-whats-real-risk"),
    r("Which?", "Quishing scams: how to spot and avoid dodgy QR codes", "https://www.which.co.uk/news/article/quishing-scams-warning-how-to-spot-and-avoid-dodgy-qr-codes-asYsH0h6jjP1"),
    r("FBI IC3", "Criminals tampering with QR codes to steal money", "https://www.ic3.gov/PSA/2022/PSA220118"),
  ],
  "mfa-fatigue": [
    r("The Verge", "Uber's hack shows the stubborn power of social engineering", "https://www.theverge.com/2022/9/16/23356959/uber-hack-social-engineering-threats"),
    r("CSO Online", "MFA fatigue attacks are on the rise: how to defend against them", "https://www.csoonline.com/article/573699/multi-factor-authentication-fatigue-attacks-are-on-the-rise-how-to-defend-against-them.html"),
    r("CISA", "Implementing number matching in MFA apps", "https://www.cisa.gov/sites/default/files/publications/fact-sheet-implement-number-matching-in-mfa-applications-508c.pdf"),
    r("CISA and FBI", "Scattered Spider advisory", "https://www.cisa.gov/news-events/cybersecurity-advisories/aa23-320a"),
  ],
  "credential-stuffing": [
    r("Cloudflare", "Password reuse is rampant: nearly half of logins are compromised", "https://blog.cloudflare.com/password-reuse-rampant-half-user-logins-compromised"),
    r("OWASP", "Credential stuffing", "https://community.owasp.org/attacks/Credential_stuffing"),
    r("NCSC", "Protect your accounts with a strong, separate password for email", "https://www.ncsc.gov.uk/collection/top-tips-for-staying-secure-online/protect-your-accounts"),
    r("NCSC", "Data breach guidance for individuals", "https://www.ncsc.gov.uk/guidance/data-breaches"),
  ],
  "voice-clone-family": [
    r("Which?", "How to spot and avoid AI scams", "https://www.which.co.uk/consumer-rights/advice/how-to-spot-and-avoid-ai-scams-aaDn52A8nDhR"),
    r("Starling Bank", "Staying safe against AI voice cloning, and why to agree a safe phrase", "https://www.starlingbank.com/safe-phrases/"),
    r("Police Scotland", "Voice cloning scams", "https://www.scotland.police.uk/advice/scams-and-frauds/voice-cloning-scams"),
    r("FBI IC3", "Criminals use generative AI to facilitate financial fraud", "https://www.ic3.gov/PSA/2024/PSA241203"),
  ],
  "doxxing-swatting": [
    r("UK Government Security", "Doxing, what it is and how to reduce the risk", "https://www.security.gov.uk/services-resources/gsecs/security-education-and-awareness-centre-seac/campaigns/doxing/"),
    r("CISA", "Protective measures to reduce doxing", "https://www.cisa.gov/sites/default/files/2026-04/Protective-Measures-to-Reduce-Doxing_508%20Compliant.pdf"),
    r("Coalition Against Online Violence", "Doxxing: emergency steps to take", "https://onlineviolenceresponsehub.org/doxxing-emergency-steps-to-take"),
    r("StopDox Foundation", "What to do after being doxxed", "https://stopdox.org/what-to-do-after-doxxing/"),
  ],
  "leaked-password-extortion": [
    r("NCSC", "Sextortion emails: how to protect yourself", "https://www.ncsc.gov.uk/guidance/sextortion-scams-how-to-protect-yourself"),
    r("Malwarebytes", "I recorded you emails reuse passwords found in disposable inboxes", "https://www.malwarebytes.com/blog/news/2026/03/sextortion-i-recorded-you-emails-reuse-passwords-found-in-disposable-inboxes"),
    r("SANS Internet Storm Center", "A quick look at sextortion at scale", "https://isc.sans.edu/diary.html?date=2025-09-02"),
    r("BleepingComputer", "ShinyHunters data leaks fuel a 2,000 dollar sextortion scam", "https://www.bleepingcomputer.com/news/security/shinyhunters-data-leaks-fuel-2-000-sextortion-email-scam/"),
  ],
  "fake-charity": [
    r("Donate with Confidence", "Steps to safer giving", "https://donatewithconfidence.campaign.gov.uk/"),
    r("Fundraising Regulator", "Tips for giving safely to charity", "https://www.fundraisingregulator.org.uk/about-fundraising/resources/tips-giving-safely-charity-advice-public"),
    r("BBC Rip Off Britain", "Charity scams: how to protect yourself", "https://www.bbc.co.uk/programmes/articles/4qNvN3tPtQYPznrHpgNBcgF/charity-scams-how-to-protect-yourself"),
    r("Netcraft", "How criminals exploit a disaster, Hurricane Melissa relief scams", "https://www.netcraft.com/blog/hurricane-melissa-jamaica-relief-scams"),
  ],
  "clickfix-fake-captcha": [
    r("Microsoft Threat Intelligence", "Think before you Click(Fix): analysing the ClickFix technique", "https://www.microsoft.com/en-us/security/blog/2025/08/21/think-before-you-clickfix-analyzing-the-clickfix-social-engineering-technique/"),
    r("The Register", "Fake CAPTCHA tests trick users into running malware", "https://www.theregister.com/security/2025/08/22/fake-captcha-tests-trick-users-into-running-malware/826061"),
    r("BleepingComputer", "ClickFix delivers infostealers and RATs in fake Booking.com emails", "https://www.bleepingcomputer.com/news/security/clickfix-attack-delivers-infostealers-rats-in-fake-bookingcom-emails/"),
  ],
  "fake-investor-crypto-collateral": [
    r("FBI IC3", "Investment fraud involving cryptocurrency and travel to Europe", "https://www.ic3.gov/PSA/2026/PSA261201"),
    r("The Record", "Tech startup founders get an FBI warning about a crypto theft scam", "https://therecord.media/tech-startup-founders-crypto-scam-fbi-warning"),
    r("FBI IC3", "Cryptocurrency investment schemes", "https://www.ic3.gov/PSA/2022/PSA221003"),
  ],
  /* Added 8 Dec 2026, not yet checked for a 200 answer. */
  "poisoned-dev-tools": [
    r("Model Context Protocol", "Security best practices for MCP servers and clients", "https://modelcontextprotocol.io/specification/2025-06-18/basic/security_best_practices"),
    r("npm Docs", "Threats and mitigations when installing packages", "https://docs.npmjs.com/threats-and-mitigations"),
    r("OWASP Cheat Sheet Series", "NPM security cheat sheet", "https://cheatsheetseries.owasp.org/cheatsheets/NPM_Security_Cheat_Sheet.html"),
    r("GitHub Docs", "About supply chain security", "https://docs.github.com/en/code-security/supply-chain-security/understanding-your-software-supply-chain/about-supply-chain-security"),
  ],
};
