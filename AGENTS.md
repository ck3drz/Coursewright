# AGENTS.md

Coursewright is a client-only React SPA that turns a Course Blueprint JSON into a personal course tracker. Guest data lives in browser `localStorage`; users may optionally sync courses, progress, notes, custom blocks, and schedule through Supabase after signing in (magic link / Google OAuth). There is no Coursewright-owned server. UI copy, docs, prompts, and test names are Russian; keep user-facing text Russian.

## Commands

- Node 22+ (required by `@supabase/supabase-js`) and pnpm. Install with `pnpm install`.
- `pnpm dev` — Vite dev server at `http://localhost:5173`; `#/demo` opens the demo course.
- `pnpm build` — runs `tsc --noEmit` then `vite build`. This is the typecheck; there is no separate lint or typecheck script and no ESLint/Prettier config.
- `pnpm test` — Vitest, currently 106 tests.
  - Single file: `pnpm test src/lib/validate.test.ts`
  - Single test: `pnpm test -t "имя теста"`
- `pnpm serve` — serves `dist` at `http://127.0.0.1:4173` with SPA fallback to `index.html`. `pnpm preview` is Vite's own preview server.
- `pnpm check:hosting` — verifies that CSP in `public/_headers`, `vercel.json` and the meta tag in built `dist/index.html` match, still allow `https://openrouter.ai` and `https://*.supabase.co`, and include `worker-src` / `manifest-src`; also checks `dist/sw.js`, the manifest, icon sizes and `no-cache` rules. Run `pnpm build` first; it is also a CI step.
- Windows launcher: `pwsh -ExecutionPolicy Bypass -File .\start.ps1` (`-Dev`, `-Port 8080`, `-NoBrowser`). It invokes Vite directly, so it does not run `tsc`; use `pnpm build` for a full typechecked build.
- If pnpm 10+ blocks esbuild's install script, run `pnpm approve-builds` (`pnpm-workspace.yaml` already lists `esbuild`). If `pnpm` is not on PATH, `start.ps1` falls back to Node/pnpm under `~/.dsh/dsh-runtimes/...`.
- CI is `.github/workflows/ci.yml` (tests + build); GitHub Pages deploy is `.github/workflows/deploy-pages.yml`. Hosting configs: `netlify.toml`, `vercel.json`, `public/_headers`; guide in `docs/HOSTING.md`.

## Layout

- `src/App.tsx` — manual hash router plus all top-level state mutations.
- `src/views/` — one component per route: dashboard, landing, import, AI generation, course, lesson, format, about, login, account.
- `src/components/` — UI pieces; `src/lib/` — pure logic with colocated `*.test.ts`; `src/data/demo.ts` — demo course used by tests.
- `src/lib/openrouter.ts` — BYOK OpenRouter client; `src/lib/aiGeneration.ts` — skeleton/lesson generation with validation-repair loops; `src/lib/aiSettings.ts` — separate localStorage key for the API key.
- `src/lib/supabase.ts` — lazy-loaded Supabase client and redirect URL helper; `src/lib/auth.ts` — magic link, Google OAuth, Russian error mapping; `src/lib/useAuth.ts` — session hook.
- `src/lib/cloudSync.ts`, `syncReconciliation.ts`, `syncStorage.ts`, `useCloudSync.ts` — RLS-scoped cloud persistence, three-way conflict handling, per-account local state, and sync lifecycle.
- `src/lib/pwa.ts` — pure install/offline helpers (standalone detection, iOS, session marker, persistent storage); `src/lib/usePwaUpdate.ts` — service worker registration, update prompt and connectivity state; `src/components/InstallCard.tsx` and `PwaUpdateToast.tsx` — the `#/account` card and the in-session update hint.
- `supabase/schema.sql` — sync tables, soft-delete columns, stable client IDs, and owner-only RLS; apply manually in the Supabase SQL Editor. `.env.example` documents `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`; `.env.local` is gitignored.
- `src/types.ts` — Course Blueprint and persisted app-state types.
- `public/schema/course-blueprint-v1.json` — public JSON Schema. `README.md` and the `#/format` page document the same format.
- `scripts/serve.mjs` — static server used by `pnpm serve` and `start.ps1`.
- `docs/HOSTING.md` — deployment guide; `netlify.toml`, `vercel.json`, `public/_headers` hold host configs and security headers.
- `dist/` is generated and gitignored; edit `src/`, not `dist/`.

## Invariants and gotchas

- Routing is hand-written: routes are the `Route` union in `src/types.ts` plus `parseHash` in `src/App.tsx`. Add new routes in both and build links with `courseHref` / `lessonHref` from `src/lib/routes.ts`. Existing routes: `#/`, `#/welcome`, `#/import`, `#/ai`, `#/format`, `#/about`, `#/demo`, `#/login`, `#/account`, `#/course/:id`, `#/course/:id/lesson/:moduleIndex/:lessonIndex`. Hash routing plus `base: './'` in `vite.config.ts` keeps static hosting rewrite-free.
- Accounts are optional and must never break the guest flow. `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are public (RLS is the only security boundary); never ship `service_role` or the database password. The SDK is imported dynamically in `src/lib/supabase.ts` so guests do not download it. `flowType: 'pkce'` is required because OAuth tokens in the URL hash would fight the hash router. Email sign-in has two paths: the magic link and the 6–10 digit code from the same email, verified via `verifyOtp` in `src/lib/auth.ts`. Keep the code path: installed PWAs on iOS cannot receive `https` links and have storage separate from Safari, so the link only signs in the browser. The Supabase email templates (Magic Link and Confirm signup) must include `{{ .Token }}`; `#/account` docs and `AuthSetupCard` explain this. On first sign-in, the current guest library is copied to the first account while the guest copy remains; local account states are separated. Course-content conflicts and divergent notes/schedule require explicit choices; only advance the saved sync baseline after local persistence and cloud writes succeed. Sign-out leaves local and cloud data intact.
- PWA is installability plus an offline shell only: no push, no background sync. `vite-plugin-pwa` runs in `prompt` mode with `injectRegister: null`; registration is manual in `src/lib/usePwaUpdate.ts` and only in production, because an inline registration script would be blocked by `script-src 'self'`. Updates show a hint (and a card in `#/account`) inside a running session and apply automatically on the next cold start via a `sessionStorage` marker. Manifest `start_url`/`scope`/`id` must stay relative (`./`) for GitHub Pages subpaths, icons live in `public/` and are referenced by `public/favicon.svg`. The service worker precaches the shell only; Supabase and OpenRouter requests must never be cached. `pnpm dev` has no service worker, so test offline behaviour with `pnpm build && pnpm serve`. CSP needs `worker-src 'self'` and `manifest-src 'self'` in all three sources.
- Hosting is plain static: publish `dist`, no server env vars. CSP lives in three places that must stay in sync: `public/_headers` (Netlify/Cloudflare), `vercel.json` (Vercel), and a meta tag injected at build time by `cspMetaPlugin` in `vite.config.ts` (GitHub Pages, which cannot set headers). Never put that meta tag in the source `index.html`: Vite dev injects an inline Fast Refresh preamble and `script-src 'self'` would block it. CSP must allow `connect-src https://openrouter.ai` for BYOK and `https://*.supabase.co` for accounts/sync; `pnpm check:hosting` enforces this. Guest `localStorage` is origin-bound; account data can be restored from Supabase after sign-in on a new origin.
- Lesson identity is positional: progress keys are `"<moduleIndex>.<lessonIndex>"` (`src/lib/plan.ts`), and schedule keys are `"<courseId>::<lessonKey>"` (`src/lib/schedule.ts`). Reordering or deleting lessons invalidates stored progress/schedule; add migration or reindexing if you do it.
- Guest persistence is defensive: `src/lib/store.ts` normalizes stored data. Account state and sync baselines are loaded through `src/lib/syncStorage.ts`; malformed top-level data must stop sync rather than be overwritten. Add persisted domain fields to normalization and focused tests.
- Import validation is custom, not `ajv`. `src/lib/validate.ts` leniently strips BOM, Markdown fences, and surrounding prose, repairs smart quotes and trailing commas, and returns Russian issues with field paths such as `modules[0].lessons[1].type` (capped at 30). Limits and defaults live in that file.
- When changing the blueprint format, keep these in sync: `src/types.ts`, `src/lib/validate.ts`, `public/schema/course-blueprint-v1.json`, `src/views/FormatView.tsx`, `src/lib/prompt.ts`, `src/lib/lessonMaterial.ts`, and `README.md`.
- AI mode is optional BYOK: requests go directly from the browser to OpenRouter, and the key is stored only when the user enables “remember”. Never add a shared/bundled API key. Prompts send course topic/structure, not notes or progress. `#/ai` UI is `src/views/AiGenerateView.tsx`; the lesson page also has a per-lesson BYOK button in `src/components/LessonMaterial.tsx`. The manual import flow must keep working without a key.
- Model-provided Markdown must go through `renderMarkdown` (`marked` + `DOMPurify`). Do not bypass sanitization with raw `dangerouslySetInnerHTML`; the renderer also forces external links to open in a new tab with `noopener noreferrer`.
- Dates are local-time based and day keys are `YYYY-MM-DD` from `src/lib/dates.ts`. Do not group calendar days with UTC `toISOString()`.
- Tailwind 4 runs through `@tailwindcss/vite`; theme tokens (colors, fonts) are defined in `src/index.css` under `@theme` (for example `bg-paper`, `text-ink`, `font-display`). Prefer tokens over raw hex values.
- TypeScript is strict with `noUnusedLocals` and `noUnusedParameters`; `pnpm build` fails on unused imports or parameters.
- Vitest runs in the `node` environment and only includes `src/**/*.test.ts`. There is no DOM/test setup, so DOM tests or `.test.tsx` files will not run without changing `vite.config.ts`.
- Notes, custom blocks, quiz results, and schedule overrides are included in account sync. `courseToJson` exports course/module/lesson content (it omits quizzes and progress); `courseToMarkdown` includes progress and custom blocks.
