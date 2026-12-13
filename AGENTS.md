# AGENTS.md

Coursewright is a client-only React SPA that turns a Course Blueprint JSON into a personal course tracker. There is no backend: courses, progress, notes, and schedule live in browser `localStorage` under `coursewright/state/v1`. Supabase is used only for optional accounts (magic link / Google OAuth); it does not sync courses yet. UI copy, docs, prompts, and test names are Russian; keep user-facing text Russian.

## Commands

- Node 22+ (required by `@supabase/supabase-js`) and pnpm. Install with `pnpm install`.
- `pnpm dev` — Vite dev server at `http://localhost:5173`; `#/demo` opens the demo course.
- `pnpm build` — runs `tsc --noEmit` then `vite build`. This is the typecheck; there is no separate lint or typecheck script and no ESLint/Prettier config.
- `pnpm test` — Vitest, currently 76 tests.
  - Single file: `pnpm test src/lib/validate.test.ts`
  - Single test: `pnpm test -t "имя теста"`
- `pnpm serve` — serves `dist` at `http://127.0.0.1:4173` with SPA fallback to `index.html`. `pnpm preview` is Vite's own preview server.
- `pnpm check:hosting` — verifies that CSP in `public/_headers`, `vercel.json` and the meta tag in built `dist/index.html` match and still allow `https://openrouter.ai` and `https://*.supabase.co`. Run `pnpm build` first; it is also a CI step.
- Windows launcher: `pwsh -ExecutionPolicy Bypass -File .\start.ps1` (`-Dev`, `-Port 8080`, `-NoBrowser`). It invokes Vite directly, so it does not run `tsc`; use `pnpm build` for a full typechecked build.
- If pnpm 10+ blocks esbuild's install script, run `pnpm approve-builds` (`pnpm-workspace.yaml` already lists `esbuild`). If `pnpm` is not on PATH, `start.ps1` falls back to Node/pnpm under `~/.dsh/dsh-runtimes/...`.
- CI is `.github/workflows/ci.yml` (tests + build); GitHub Pages deploy is `.github/workflows/deploy-pages.yml`. Hosting configs: `netlify.toml`, `vercel.json`, `public/_headers`; guide in `docs/HOSTING.md`.

## Layout

- `src/App.tsx` — manual hash router plus all top-level state mutations.
- `src/views/` — one component per route: dashboard, landing, import, AI generation, course, lesson, format, about, login, account.
- `src/components/` — UI pieces; `src/lib/` — pure logic with colocated `*.test.ts`; `src/data/demo.ts` — demo course used by tests.
- `src/lib/openrouter.ts` — BYOK OpenRouter client; `src/lib/aiGeneration.ts` — skeleton/lesson generation with validation-repair loops; `src/lib/aiSettings.ts` — separate localStorage key for the API key.
- `src/lib/supabase.ts` — lazy-loaded Supabase client and redirect URL helper; `src/lib/auth.ts` — magic link, Google OAuth, Russian error mapping; `src/lib/useAuth.ts` — session hook. `src/components/AuthSetupCard.tsx` explains how to enable accounts when env vars are missing.
- `supabase/schema.sql` — tables and RLS for accounts; apply manually in the Supabase SQL Editor. `.env.example` documents `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`; `.env.local` is gitignored.
- `src/types.ts` — Course Blueprint and persisted app-state types.
- `public/schema/course-blueprint-v1.json` — public JSON Schema. `README.md` and the `#/format` page document the same format.
- `scripts/serve.mjs` — static server used by `pnpm serve` and `start.ps1`.
- `docs/HOSTING.md` — deployment guide; `netlify.toml`, `vercel.json`, `public/_headers` hold host configs and security headers.
- `dist/` is generated and gitignored; edit `src/`, not `dist/`.

## Invariants and gotchas

- Routing is hand-written: routes are the `Route` union in `src/types.ts` plus `parseHash` in `src/App.tsx`. Add new routes in both and build links with `courseHref` / `lessonHref` from `src/lib/routes.ts`. Existing routes: `#/`, `#/welcome`, `#/import`, `#/ai`, `#/format`, `#/about`, `#/demo`, `#/login`, `#/account`, `#/course/:id`, `#/course/:id/lesson/:moduleIndex/:lessonIndex`. Hash routing plus `base: './'` in `vite.config.ts` keeps static hosting rewrite-free.
- Accounts are optional and must never break the local flow. `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are public (RLS is the only security boundary); never ship `service_role` or the database password. The SDK is imported dynamically in `src/lib/supabase.ts` so guests do not download it. `flowType: 'pkce'` is required because OAuth tokens in the URL hash would fight the hash router; redirect targets contain no hash, so users land on `#/` after sign-in. Sign-out clears the session but leaves the local library alone.
- Hosting is plain static: publish `dist`, no server env vars. CSP lives in three places that must stay in sync: `public/_headers` (Netlify/Cloudflare), `vercel.json` (Vercel), and a meta tag injected at build time by `cspMetaPlugin` in `vite.config.ts` (GitHub Pages, which cannot set headers). Never put that meta tag in the source `index.html`: Vite dev injects an inline Fast Refresh preamble and `script-src 'self'` would block it. CSP must allow `connect-src https://openrouter.ai` for BYOK and `https://*.supabase.co` for accounts; `pnpm check:hosting` enforces all of this. `localStorage` is origin-bound, so changing the domain or port gives an empty library; document export/migration rather than assuming data moves.
- Lesson identity is positional: progress keys are `"<moduleIndex>.<lessonIndex>"` (`src/lib/plan.ts`), and schedule keys are `"<courseId>::<lessonKey>"` (`src/lib/schedule.ts`). Reordering or deleting lessons invalidates stored progress/schedule; add migration or reindexing if you do it.
- Persistence is defensive: `src/lib/store.ts` normalizes and silently drops malformed stored data. Add new persisted fields to `normalizeProgress` / `normalizeCourse` and cover them in `src/lib/store.test.ts`, or data will disappear on reload.
- Import validation is custom, not `ajv`. `src/lib/validate.ts` leniently strips BOM, Markdown fences, and surrounding prose, repairs smart quotes and trailing commas, and returns Russian issues with field paths such as `modules[0].lessons[1].type` (capped at 30). Limits and defaults live in that file.
- When changing the blueprint format, keep these in sync: `src/types.ts`, `src/lib/validate.ts`, `public/schema/course-blueprint-v1.json`, `src/views/FormatView.tsx`, `src/lib/prompt.ts`, `src/lib/lessonMaterial.ts`, and `README.md`.
- AI mode is optional BYOK: requests go directly from the browser to OpenRouter, and the key is stored only when the user enables “remember”. Never add a shared/bundled API key. Prompts send course topic/structure, not notes or progress. `#/ai` UI is `src/views/AiGenerateView.tsx`; the lesson page also has a per-lesson BYOK button in `src/components/LessonMaterial.tsx`. The manual import flow must keep working without a key.
- Model-provided Markdown must go through `renderMarkdown` (`marked` + `DOMPurify`). Do not bypass sanitization with raw `dangerouslySetInnerHTML`; the renderer also forces external links to open in a new tab with `noopener noreferrer`.
- Dates are local-time based and day keys are `YYYY-MM-DD` from `src/lib/dates.ts`. Do not group calendar days with UTC `toISOString()`.
- Tailwind 4 runs through `@tailwindcss/vite`; theme tokens (colors, fonts) are defined in `src/index.css` under `@theme` (for example `bg-paper`, `text-ink`, `font-display`). Prefer tokens over raw hex values.
- TypeScript is strict with `noUnusedLocals` and `noUnusedParameters`; `pnpm build` fails on unused imports or parameters.
- Vitest runs in the `node` environment and only includes `src/**/*.test.ts`. There is no DOM/test setup, so DOM tests or `.test.tsx` files will not run without changing `vite.config.ts`.
- Notes, custom blocks, quiz results, and schedule overrides are local-only. `courseToJson` exports course/module/lesson content (it omits quizzes and progress); `courseToMarkdown` includes progress and custom blocks.
