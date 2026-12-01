# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev          # Astro dev server on the Cloudflare workerd runtime
npm run build         # production build to dist/
npm run preview       # serve the production build locally
npm run lint           # eslint . (type-checked rules)
npm run lint:fix
npm run format         # prettier --write .
npx astro check        # type-check .astro files (CI runs this after `npx astro sync`)
npm run smoke           # BASE_URL=http://localhost:4321 npm run smoke — walks sign-up/sign-in/protected-page/sign-out over HTTP against a running server
npm run db:start        # supabase start — boots the local Supabase stack (requires Docker)
npm run db:stop         # supabase stop
npm run db:reset        # supabase db reset — reapplies all local migrations + seed
npm run db:new          # supabase migration new — invoked as `npm run db:new -- <name>`
npm run db:push         # supabase db push — local/manual override, prompts before pushing to production
```

There is no unit/integration test suite — `npm run smoke` (`scripts/smoke.mjs`) is a dependency-free sanity check for the auth flow, not a substitute for real tests. CI (`.github/workflows/ci.yml`) runs `lint` → `astro check` → `build` on one job, and a separate `smoke` job that spins up a local Supabase via the Supabase CLI.

## Architecture

- **Astro v7, `output: "server"`**, deployed to **Cloudflare Workers** via `@astrojs/cloudflare` (`astro.config.mjs`, `wrangler.jsonc`). React 19 is used for interactive islands only (auth forms, UI primitives), not full-page rendering.
- **Two env files are required locally, for two different runtimes**: `.env` (Node, used by `supabase`/tooling) and `.dev.vars` (Cloudflare workerd, used by `npm run dev`/`preview`). Both are copied from `.env.example` and must carry `SUPABASE_URL`/`SUPABASE_KEY`. `SUPABASE_URL`/`SUPABASE_KEY` are declared as **optional** server-only secrets in the `astro:env` schema — `src/lib/supabase.ts#createClient` returns `null` when they're unset instead of throwing, so auth silently no-ops rather than crashing when Supabase isn't configured.
- **Auth/session flow**: `src/middleware.ts` builds a Supabase server client per-request from cookies, sets `context.locals.user`, and redirects unauthenticated requests away from any path in its `PROTECTED_ROUTES` array (currently `["/dashboard"]`) to `/auth/signin`. Add new protected paths there, not per-page.
- **Organizer role**: the middleware also sets `context.locals.isOrganizer` from the `public.is_organizer()` SQL function (fail-closed). Organizer-only pages live under `/organizer/*` and organizer APIs under `/api/organizer/*`, gated centrally by `ORGANIZER_ROUTES` (anon page → sign-in redirect, anon API → 401, non-organizer → 403). The app check is not the security boundary: every new table with organizer-only writes must also enforce `public.is_organizer()` in its RLS policies. Organizers are granted via SQL only (see README "Organizer accounts").
- Auth UI (`src/pages/auth/*.astro` + `src/components/auth/*.tsx`) posts to matching API routes under `src/pages/api/auth/{signin,signup,signout}.ts`.
- Path alias `@/*` → `src/*` (`tsconfig.json`), used throughout instead of relative imports.
- `src/components/ui/` holds shadcn-style primitives (`class-variance-authority` + `tailwind-merge`); Tailwind v4 is wired via the `@tailwindcss/vite` plugin, no `tailwind.config.*` file.
- ESLint (`eslint.config.js`) wraps `eslint-plugin-react` with `fixupPluginRules` (ESLint 10 removed the context APIs it still relies on) and gives `.astro` files a non-`projectService` TS parser project because `astro-eslint-parser` doesn't support `projectService` yet.
- `supabase/migrations/` is pushed to production automatically by the `deploy` job in `.github/workflows/ci.yml` on merge to `main`, once the `SUPABASE_ACCESS_TOKEN`/`SUPABASE_DB_PASSWORD`/`SUPABASE_PROJECT_REF` secrets are set.

## Guardrails

Skills must not write to `context/archive/`. Archived changes are immutable; if a resolved target path starts with `context/archive/`, abort with: "This change is archived. Open a new change with `/10x-new` instead."

<!-- BEGIN @przeprogramowani/10x-cli -->

## Zestaw narzędzi AI 10xDevs — Moduł 3, Lekcja 4 (testy E2E)

**W przypadku testów E2E używaj dwóch umiejętności M3L4 w tej kolejności:**

1. **`/10x-e2e-setup`** — jednorazowa konfiguracja: konfiguracja Playwright (`webServer`,
   projekt uwierzytelniania `setup`, `storageState`), zielony test seed oraz `context/foundation/test-stack.md`.
2. **`/10x-e2e`** — pętla dla każdego ryzyka: ryzyko → eksploracja uruchomionej aplikacji za pomocą
   `playwright-cli` → generowanie → przegląd względem pięciu antywzorców → ponowne zapytanie po nazwie → weryfikacja poprzez celowe wprowadzenie błędu.

Katalogi `references/` umiejętności zawierają pełne reguły, antywzorce, wzorzec seed oraz
szablon promptu.

Kilka twardych zasad obowiązujących jeszcze przed wywołaniem umiejętności:

- **Lokatory:** najpierw `getByRole` / `getByLabel` / `getByText`; `getByTestId`
  tylko wtedy, gdy atrybuty dostępności są niejednoznaczne. Nigdy selektory CSS, XPath
  ani struktura DOM.
- **Nigdy `page.waitForTimeout()`.** Czekaj na stan: `toBeVisible()`,
  `waitForURL()`, `waitForResponse()`.
- **Niezależność testów + czyszczenie.** Każdy test uruchamia się samodzielnie — własna konfiguracja,
  akcja, asercja i czyszczenie; unikalne identyfikatory (sufiks timestamp), aby równoległe uruchomienia
  i ponowne uruchomienia nie kolidowały.

Dwie granice, które należy jasno rozróżniać:

- **DOM (snapshot) jest domyślny.** Vision (`--caps=vision`) stanowi uzupełnienie dla
  ryzyk wyłącznie wizualnych (układ, z-index, animacja); do regresji pikselowych preferuj
  deterministyczne narzędzia (`toHaveScreenshot`, Argos, Lost Pixel). Wybór/koszt modelu VLM
  to temat debugowania (Lekcja 5), a nie testowania.
- **Czerwony test jest sygnałem, a nie obowiązkiem.** Zmieniony selektor → zaktualizuj
  lokator w sprawdzonym diffie. Zmienione zachowanie biznesowe → test wykrył
  błąd; nigdy nie edytuj asercji, aby je dopasować. Naprawianie nieudanych testów to Lekcja 5.

<!-- END @przeprogramowani/10x-cli -->
