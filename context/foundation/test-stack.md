# Test stack

## E2E

<!-- Written by /10x-e2e-setup. Re-run it to change this section; other skills only read it. -->

- runner: Playwright Test, @playwright/test 1.65.1
- config: playwright.config.ts
- single-spec command: npx playwright test tests/e2e/<name>.spec.ts
- full-suite command: npx playwright test
- base URL: http://localhost:4321
- port: 4321 (detected from the `astro preview` default, no server.port in astro.config.mjs; detected default 4321, override with E2E_PORT)
- web server command: npm run build && npm run preview -- --port $E2E_PORT (4321 when unset); reuseExistingServer outside CI
- auth setup project: setup (tests/e2e/auth.setup.ts), credentials from E2E_USERNAME / E2E_PASSWORD in .env (local Supabase only; organizer flows use E2E_ORGANIZER_USERNAME / E2E_ORGANIZER_PASSWORD from the seeded account in supabase/seed.sql)
- storageState: playwright/.auth/user.json (gitignored)
- seed: tests/e2e/seed.spec.ts — protects #1 (a player lands on the wrong list: sign-up places them on the main list at rank 1, survives reload, withdraw cleans up)
- browser CLI: playwright-cli (global @playwright/cli; run with a named session, -s=10xDevs4_0), command skill at .claude/skills/playwright-cli/SKILL.md
- updated: 2026-11-19
