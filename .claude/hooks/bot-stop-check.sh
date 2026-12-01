#!/bin/sh
# Bot verify gate (copied from tfl-ts, approved by Mangle 1 Dec 2026). Runs only for bot-launched runs.
# Check: tsc + eslint. Vitest, build and Playwright are run by the launching bot afterwards.
[ "$BOT_RUN" = "1" ] || exit 0
cd "${CLAUDE_PROJECT_DIR:-.}" || exit 0
{ npx tsc --noEmit -p tsconfig.json && pnpm -s lint; } 1>&2 || exit 2
