# Hackable

Hackable is a personal exposure check. Type an email, name or username and it checks public sources and breach data, then shows a short report, a bit like an MBTI result, of what a scammer could find about you and which scam patterns could follow. Every claim links to its source.

Built solo in one evening at the Innovators Guild Retail AI and Agents Hackathon, Hackable won the Agentic AI track and was one of two track winners. It uses Nebius Token Factory, Nemotron and Tavily.

![Landing page](docs/screenshots/landing-1440.png)

## Try it

Live: https://mangle-hackable.vercel.app

Set `SCAN_MODE=live` to use the available public sources. Some sources use the optional keys below. The presets work without them.

Run it locally:

```bash
pnpm install
pnpm dev
```

Then open http://localhost:3000.

Copy `.env.example` to `.env.local` and fill in only what you have. With nothing set, the app uses a mock model and synthetic results.

| Variable | Use |
| --- | --- |
| `SCAN_MODE` | Set to `live` to run real public checks |
| `NEBIUS_API_KEY` | Nebius Token Factory key for the Nemotron report |
| `NEBIUS_MODEL` | Optional, defaults to `nvidia/nemotron-3-super-120b-a12b` |
| `TAVILY_API_KEY` | Web and news search (falls back to DuckDuckGo without it) |
| `GITHUB_TOKEN` | Optional, raises GitHub API limits |

## How to test

1. Open the landing page.
2. Tap the Jensen Huang preset and read the report.
3. Press Back to return to the landing page.

The other presets are Tim Cook, Mangle Kuo and Jane Doe Smith, who is synthetic.

Checks:

```bash
pnpm exec vitest run                      # unit tests: 337 passed
pnpm exec next typegen                    # route types, needed before tsc
pnpm exec tsc --noEmit                    # type check
pnpm lint
BASE_URL=http://localhost:3000 pnpm exec playwright test   # Back button and click every control, at 390 and 1440 (needs pnpm dev running)
```

## Link previews

Real cases show an Open Graph card and every other link shows its site icon. Both are fetched ahead of time and committed (`src/data/link-cards.json`, `src/data/link-icons.json`, `public/link-previews`), so visitors never load an image or an icon from a third party. After adding a case, a further reading link or a source, run this once (it needs ImageMagick, and it only fetches what is missing):

```bash
node --no-warnings --import ./scripts/ts-register.mjs scripts/fetch-link-previews.mjs            # fetch what is missing
node --no-warnings --import ./scripts/ts-register.mjs scripts/fetch-link-previews.mjs --refresh  # fetch everything again
```

A page that cannot be fetched keeps a plain card with its site name and domain. The run lists each one.

## Explore

- [Scam patterns](https://mangle-hackable.vercel.app/patterns)
- [How it works](https://mangle-hackable.vercel.app/how-it-works)
- [Privacy](https://mangle-hackable.vercel.app/privacy)

The renderer tests run fixed inputs through the clean up pass: well formed reports plus messy ones such as fenced output, headings, unknown alert types, five cards, missing footnotes, raw HTML and JSON instead of markdown.

![Tim Cook preset on desktop](docs/screenshots/tim-1440.png)

<p>
  <img src="docs/screenshots/landing-390.png" alt="Landing page on a phone" width="260">
  <img src="docs/screenshots/tim-390.png" alt="Tim Cook preset on a phone" width="260">
</p>

## How it works

1. **Identify.** The search box splits what you type into emails, usernames, GitHub handles and names.
2. **Check public sources.** Each check runs with a short deadline and reports "could not check" rather than failing:
   LeakCheck and XposedOrNot (breach names), Hudson Rock Cavalier (infostealer logs), GitHub public API (profiles and public commit emails), Gravatar, Keybase, Hacker News, and Tavily web and news search.
3. **Reason.** Nemotron on Nebius Token Factory writes the report from the real findings only, matched against 24 scam patterns in 6 groups (work and money, logins, calls and impersonation, crypto and romance, life events and news, other).
4. **Report.** The model writes plain GitHub flavoured markdown. Each card is a GitHub alert (warning for a leak, caution for a scam pattern, tip for the one lesson, note for a detail) with footnote links to sources.
5. **Clean up and render.** Before rendering, a pure clean up pass strips code fences, turns headings into bold lines, maps unknown alert types to notes, drops links not on the source list and orphaned footnotes, keeps at most three cards, and splits long cards at sentence ends so no card fills the screen. It is rendered with react-markdown and remark-gfm, with no raw HTML.

## Stack

Next.js 16, React 19, TypeScript, Tailwind CSS 4, Vercel AI SDK with an OpenAI compatible provider for Nebius, Nemotron, Tavily, react-markdown with remark-gfm, Zod, Vitest and Playwright.

## Privacy

- Public data only. Live mode reads public APIs and never returns synthetic data.
- Nothing is stored. Results live in the page and are gone when you leave.
- The public figure presets (Tim Cook, Jensen Huang) use public role facts only and make no breach claims. Jane Doe Smith is synthetic. Mangle Kuo's preset is the author's own data, shared with consent.
- The subscribe card is a mock. It sends nothing.
- Keys are read from the server environment and never logged.

## Licence

Copyright 2026 Mangle Kuo. All rights reserved. You may read the code here, but you may not use, copy, modify or share it without written permission. See [LICENSE](LICENSE).
