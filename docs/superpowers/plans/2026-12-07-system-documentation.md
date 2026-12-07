# System Documentation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A public GitBook user manual (Markdown in the public `ubuntumed` repo) and a local-only Docusaurus developer site (in the private `Antenatal-api` repo), both written from the current code.

**Architecture:** `Antenatal-api/dev-docs/` is a standalone Docusaurus 3 site with its own install, started by `pnpm docs` and never deployed; it has hand-written pages plus two archive instances (the backend's own `docs/`, and the sibling `ubuntumed/docs/superpowers/`). `ubuntumed/user-manual/` is plain Markdown that GitBook reads via Git Sync (`.gitbook.yaml`), guarded by a Vitest test (links, images, wording) and illustrated by a Playwright screenshot script.

**Tech Stack:** Docusaurus 3.10.2 (+ `@docusaurus/theme-mermaid`), GitBook Git Sync, Markdown, Vitest, Playwright (headless Chromium), pnpm, Node 24.

**Spec:** `ubuntumed/docs/superpowers/specs/2026-12-07-system-documentation-design.md`

**Repos & branches:** Tasks 1–6 run in `/home/ebenezer/Projects/ubuntu/Antenatal-api` on branch `docs/dev-docs`. Tasks 7–12 run in `/home/ebenezer/Projects/ubuntu/ubuntumed` on branch `docs/user-manual`. Nothing is pushed by any task; pushing/PRs happen after the final review, with the owner's approval.

## Global Constraints

- **Code is the source of truth.** Every statement about behaviour must be checked against the current code. Old docs, specs, plans and ledgers are leads to verify, never sources. Where they disagree with the code, write what the code does.
- **Developer docs never in the public repo.** Nothing under `ubuntumed/` may contain demo passwords, seeded account emails (`*@ubuntumed.rw`), `.env` values, the Neon host, or exact risk thresholds. Those belong only in `Antenatal-api/dev-docs/`.
- **Developer docs are never deployed.** No deploy script, no CI publishing, no hosting config. `docs:check` builds into the git-ignored `dev-docs/build` purely as a link/parse check.
- **Public manual wording rule** (mirrors `ubuntumed/src/lib/no-engine-wording.test.ts`): the manual never uses "AI", "rule"/"rules", "rule engine", "model", "algorithm" or "machine learning". The risk colour is "the system's assessment", which a clinician confirms or changes. Dev docs may name the AI and the rules freely.
- **No real personal data.** Screenshots and examples use only the demo data already in the dev database. Do not print demo logins in the manual.
- **Shared dev database (Neon cloud) is read-only for this work.** Never run `prisma:seed`, migrations, or anything that writes; screenshots never submit a form, accept a request, or click any save/confirm/close button.
- **Code references in dev docs are inline code paths**, prefixed by repo: `Antenatal-api/src/modules/visits/visits.service.ts`, `ubuntumed/src/lib/api/client.ts`. Not Markdown links (they would break the link check).
- **English only.** Plain language in the manual (readers: nurses, CHWs, facility managers, partners).
- **Role names** exactly as the app shows them (`ubuntumed/src/lib/auth/role-routes.ts` `ROLE_LABEL`): Nurse (ANC), Laboratory Nurse, Gynecologist, Hospital Administrator, Community Health Worker, Pharmacist.
- **Commits:** one or more per task, conventional `docs:`/`chore:`/`test:` prefixes, **no Claude co-author or "Generated with" lines**.
- **Untouched app behaviour.** No changes to app/API source except the build-exclusion config in Task 1, the shared wording helper in Task 7, and dev-dependency/script additions named below.

## Review Focus

1. **Stale facts copied from old docs** — a page states something the code no longer does (e.g. role list, endpoint path, threshold). Reviewer spot-checks at least five concrete claims per content task against the cited files. Each content task's "verify" step requires the implementer to list claim → file evidence in the report.
2. **Sibling repo missing** — someone clones only `Antenatal-api` and runs `pnpm docs`: site must still start. Pinned by Task 1 Step 6 (`UBUNTUMED_DIR=/nonexistent pnpm docs:check`).
3. **Old archive docs breaking the build** — raw `<`, `{}` or HTML in old Markdown crashing MDX. Pinned by Task 1 using `markdown.format: 'detect'` and `docs:check` over the full archive.
4. **Dev-docs leaking into the API build or lint** — `nest build` compiling `dev-docs/*.ts`, or Jest picking it up. Pinned by Task 1 Step 7 (`pnpm build` then assert `dist/` has no `dev-docs`).
5. **Sensitive data in the public manual** — a credential, seeded email, `localhost` URL or threshold slipping into `user-manual/`. Pinned by the Task 7 guard test.

---

## Part 1 — Developer docs (`Antenatal-api`, branch `docs/dev-docs`)

### Task 1: Docusaurus site scaffold with archive

**Files:**
- Create: `dev-docs/package.json`, `dev-docs/docusaurus.config.ts`, `dev-docs/sidebars.ts`, `dev-docs/docs/intro.md`, `dev-docs/src/css/custom.css`, `dev-docs/README.md`
- Modify: `package.json` (scripts), `tsconfig.json` (exclude), `.gitignore`

**Interfaces:**
- Produces: `pnpm docs` (dev server), `pnpm docs:check` (build check). Sidebar id `devSidebar` in `sidebars.ts` with categories, in order: `Overview`, `Architecture`, `Risk & AI`, `Domains`, `Conventions`, `Known gaps`. Later tasks add pages under `dev-docs/docs/<section-folder>/` and register them in the matching category. Folders: `overview/`, `architecture/`, `risk-ai/`, `domains/`, `conventions/`, `known-gaps/`.
- Produces: archive routes `/archive/backend` (plugin id `backend-archive`) and `/archive/frontend` (plugin id `frontend-archive`), both with autogenerated sidebars, both linked from the navbar.

- [ ] **Step 1:** Create branch: `git checkout -b docs/dev-docs`.
- [ ] **Step 2:** Create `dev-docs/package.json` (`"private": true`, name `ubuntumed-dev-docs`) with exact versions `@docusaurus/core`, `@docusaurus/preset-classic`, `@docusaurus/theme-mermaid`, `@docusaurus/module-type-aliases`, `@docusaurus/tsconfig`, `@docusaurus/types` all `3.10.2`, plus `react`/`react-dom` and `typescript` at the versions Docusaurus 3.10.2 supports. Scripts: `start` = `docusaurus start`, `check` = `docusaurus build --out-dir build`, `clear` = `docusaurus clear`. No `deploy`/`serve` script. Install with `pnpm --dir dev-docs install --ignore-workspace` so it gets its own `dev-docs/pnpm-lock.yaml`.
- [ ] **Step 3:** Write `docusaurus.config.ts`:
  - title `UbuntuMed Developer Docs`, `url: 'http://localhost'`, `baseUrl: '/'`, `onBrokenLinks: 'throw'`, `markdown: { format: 'detect', mermaid: true, hooks: { onBrokenMarkdownLinks: 'warn' } }`, themes `['@docusaurus/theme-mermaid']`, blog disabled.
  - Preset docs: `path: 'docs'`, `routeBasePath: '/'`, `sidebarPath: './sidebars.ts'`.
  - Plugin `@docusaurus/plugin-content-docs` id `backend-archive`: `path: '../docs'`, `routeBasePath: 'archive/backend'`, `exclude: ['ci-workflows-archive/**']`, autogenerated sidebar.
  - Plugin id `frontend-archive`: `path` = `process.env.UBUNTUMED_DIR ?? '../../ubuntumed'` + `/docs/superpowers`, `routeBasePath: 'archive/frontend'`; **added only if that directory exists** (`fs.existsSync`). When absent, the navbar item for it is omitted and `intro.md` already says the section needs the sibling checkout.
  - Navbar: Docs, Backend archive, Frontend archive (conditional). No GitHub/edit links.
- [ ] **Step 4:** `sidebars.ts` with the six categories above (empty categories are not allowed by Docusaurus — give each a generated index: `link: { type: 'generated-index' }`). `docs/intro.md` (slug `/`): one paragraph on what the site is, that it is local only and never deployed, how to run it, and that the archive is historical (code wins). `dev-docs/README.md`: the same in three lines.
- [ ] **Step 5:** Root `package.json` scripts: `"docs": "pnpm --dir dev-docs start"`, `"docs:check": "pnpm --dir dev-docs check"`. `.gitignore`: `/dev-docs/node_modules`, `/dev-docs/build`, `/dev-docs/.docusaurus`. `tsconfig.json`: add `"exclude": ["node_modules", "dist", "dev-docs"]`. Confirm `tsconfig.build.json` inherits it (its own `exclude` overrides — add `"dev-docs"` there too).
- [ ] **Step 6:** Verify:
  - `pnpm docs:check` → exits 0, `[SUCCESS] Generated static files`, no broken-link errors. Warnings from archive Markdown links are acceptable; list their count in the report.
  - `UBUNTUMED_DIR=/nonexistent pnpm docs:check` → exits 0.
- [ ] **Step 7:** Verify the API is unaffected: `pnpm build` exits 0 and `ls dist | grep -c dev-docs` prints `0`; `pnpm test` passes with the same suite count as before the task (record both numbers).
- [ ] **Step 8:** Commit: `git add dev-docs package.json tsconfig.json tsconfig.build.json .gitignore && git commit -m "docs: add local-only developer docs site"` (do not commit `dev-docs/node_modules` or `build`).

### Content-task method (applies to Tasks 2–6)

For each page: read the cited code first, then write. Every page starts with a one-sentence summary, ends with a **"Where it lives in the code"** list of inline code paths. Use Mermaid for one diagram where a flow is easier seen than read. In the report, list for each page at least five `claim → file:line` evidence pairs. Run `pnpm docs:check` (exit 0) before committing. Commit message: `docs(dev-docs): <section>`.

### Task 2: Overview & local setup

**Files:** Create `dev-docs/docs/overview/what-it-is.md`, `system-map.md`, `local-setup.md`, `demo-accounts.md`; register in `Overview`.

- `what-it-is.md`: purpose, users (six roles), facility levels, risk colours, what each repo is.
- `system-map.md`: Mermaid diagram of web (Next.js) → API (NestJS, `/api`, Swagger at `/api/docs`) → Postgres (Prisma), Redis (BullMQ, Bull Board path from `app.module.ts`), AI service (FastAPI, `AI_SERVICE_URL`); ports from `main.ts`, `docker-compose.yml`, `services/ai/main.py`.
- `local-setup.md`: prerequisites, env vars (names and meaning from `.env.example` and `ubuntumed/.env.local` key `NEXT_PUBLIC_API_URL` — **names only, never values**), Docker Compose services `postgres`, `redis`, `api`, `ai`, migrations and seed commands, starting web with `pnpm dev`, running the AI service, tests in each repo. Warn that a shared cloud database must not be reseeded.
- `demo-accounts.md`: table of seeded accounts per role from `prisma/seed.ts` (email, password, role, facility). This page exists only here (private repo).

### Task 3: Architecture

**Files:** Create `dev-docs/docs/architecture/backend-modules.md`, `data-model.md`, `queues-and-jobs.md`, `auth-and-roles.md`, `frontend-structure.md`; register in `Architecture`.

- `backend-modules.md`: table of every folder in `src/modules/` (33) — one-line purpose, main controller routes prefix; app setup (`main.ts`, `app.setup.ts`: global prefix, validation, compression, CORS, Swagger), config (`src/config/*`, Joi schema in `app.module.ts`), response shape (`src/common/types/api-response.type.ts`).
- `data-model.md`: the main Prisma models grouped by domain with key relations (Mermaid ER diagram of Patient → Pregnancy → Visit → VitalSigns/LabResult/Symptom/RiskAssessment/RiskReview, Referral, Alert, ChwAssignment, CommunityVisit), enums that matter; migrations workflow.
- `queues-and-jobs.md`: each BullMQ queue, its processor file, what enqueues it, retry/debounce behaviour; scheduled jobs (`@nestjs/schedule` usages); Bull Board.
- `auth-and-roles.md`: login/JWT flow, guards/decorators, backend `UserRole` ↔ frontend `Role` mapping (`ubuntumed/src/lib/auth/role-mapping.ts`), session storage, idle sign-out, password reset, `RoleGuard`, facility scoping rules as they are today.
- `frontend-structure.md`: App Router layout (`src/app/dashboard/<role>/…`), `lib/api/client.ts` (base URL, auth header, errors), `lib/*/…-api.ts` + React Query hooks pattern, `query-client.ts`, components layout, tests (Vitest + MSW `src/test/server.ts`), the Next.js 16 caveat from `AGENTS.md`.

### Task 4: Risk & AI

**Files:** Create `dev-docs/docs/risk-ai/how-the-colour-is-decided.md`, `rule-engine.md`, `ai-service.md`, `training-and-retraining.md`, `open-clinical-questions.md`; register in `Risk & AI`.

- `how-the-colour-is-decided.md`: the pipeline (rules → AI second check that only raises → clinician decision → referral outcome; emergency triage forces RED); writers and readers of `RiskAssessment.riskLevel` (verify the table in `docs/risk-colour-readers.md` against `risk-classification`, `risk-review`, `visits`, `referrals` services); "incomplete information" (`missing`); the frontend's no-engine-wording rule and why.
- `rule-engine.md`: every rule in `src/modules/risk-classification/engines/rule.engine.ts` as a table (input, threshold **copied exactly**, resulting colour, reason text); when classification runs (vitals/labs/symptoms saves, `/assess`, after lab results).
- `ai-service.md`: `services/ai` layout, `/classify` request/response (from `services/ai/contract/*.json`), the 22 features used, availability handling in `ai-prediction.service.ts` when the service is down, model registry.
- `training-and-retraining.md`: dataset and labels, acceptance bars and retraining minimums **as in the code** (`services/ai/app/ml/*`), scripts `label:training-rows`, `export:decisions`, `report:ai`, `test:ai-real`.
- `open-clinical-questions.md`: short summary of `docs/clinical-lead-questions.md` (still open as of writing) with a link to the archive copy.

### Task 5: Domains (part 1)

**Files:** Create `dev-docs/docs/domains/patients-and-pregnancies.md`, `visits-and-assessment.md`, `lab-requests.md`, `referrals.md`; register in `Domains`.

Each page: what it is in clinical terms; lifecycle/states (Mermaid state diagram where there is one); key endpoints (method, path, roles — from the controllers); models; business rules (validation, locks, side effects such as alerts/notifications/re-classification); the frontend screens and `lib/patients/*-api.ts` modules that use it.
- Patients & pregnancies: registration (Rwanda location cascade), partner, acknowledgments, comments, close/new pregnancy, patient lock.
- Visits & assessment: the wizard steps (`ubuntumed/src/components/patients/assessment/*`) mapped to the endpoints they call, finalisation, emergency visits.
- Lab requests: catalog, priorities, `PENDING → IN_PROGRESS → COMPLETED`, results entry mapping, critical flags, comments, re-assessment after results.
- Referrals: creation, routing/urgency, facility distances, close with outcome, effect on risk review, follow-ups.

### Task 6: Domains (part 2), Conventions, Known gaps, README

**Files:** Create `dev-docs/docs/domains/alerts-and-notifications.md`, `chw.md`, `pharmacy-and-billing.md`, `reports-and-dashboard.md`, `dev-docs/docs/conventions/working-on-ubuntumed.md`, `dev-docs/docs/known-gaps/current-gaps.md`; Modify `README.md` (replace the NestJS template).

- Alerts & notifications: alert creation/escalation/acknowledge, channels, notification feed and reads, which roles get what (from `notifications`/`notification-feed` services).
- CHW: isibo auto-assignment, assignments, home visits, scheduling (7/14/28-day), CHW emergency → nurse confirm.
- Pharmacy & billing: drug requests, prescriptions, inventory, consumables, invoices.
- Reports & dashboard: per-role dashboard aggregates, reports module, worklists, audit log.
- Conventions: commands for both repos; tests; branch/PR flow (backend: branch + PR on `ubuntu-med/Antenatal-api`; frontend: `muhireyves250/ubuntu`); "backend owns all logic, frontend is the reference UX"; the no-engine-wording rule; commit style; how to update these docs and the public manual (manual lives in `ubuntumed/user-manual/`, GitBook syncs it).
- Known gaps: gaps that exist **in the code today** — verify each candidate (e.g. the four `KNOWN GAP` comments in `ubuntumed/src/lib/patients/use-patients.ts`, the `confirm-ai-risk` deprecation, Swagger exposed in every environment, stub/unwired features you find) with file evidence; drop any that are fixed.
- `README.md`: what the API is, quick start (install, env, Docker Compose, migrate, start), test commands, link to `pnpm docs`, Swagger path. ≤ 60 lines.

---

## Part 2 — User manual (`ubuntumed`, branch `docs/user-manual`)

### Task 7: Manual scaffold, GitBook config and guard test

**Files:**
- Create: `.gitbook.yaml`, `user-manual/README.md`, `user-manual/SUMMARY.md`, `user-manual/.gitbook/assets/.gitkeep`, `src/test/engine-wording.ts`, `src/lib/user-manual.test.ts`
- Modify: `src/lib/no-engine-wording.test.ts` (import the shared matcher instead of defining it)

**Interfaces:**
- Produces: `isEngineWording(line: string): boolean` exported from `src/test/engine-wording.ts` (same patterns as today: `/\bAI\b/` or `/\b(rules?|rule engine|model|algorithm)\b|machine learning/i`).
- Produces: manual chapter files (stubs now, filled by Tasks 9–11), all listed in `SUMMARY.md`:
  `what-is-ubuntumed.md`, `getting-started.md`, `roles/nurse.md`, `roles/laboratory-nurse.md`, `roles/gynecologist.md`, `roles/pharmacist.md`, `roles/hospital-administrator.md`, `roles/community-health-worker.md`, `patient-journey.md`, `faq-and-glossary.md`. Images live in `user-manual/.gitbook/assets/` and are referenced as `.gitbook/assets/<name>.png` relative to the manual root (use the right `../` from `roles/`).

- [ ] **Step 1:** `git checkout -b docs/user-manual`.
- [ ] **Step 2:** `.gitbook.yaml`:
  ```yaml
  root: ./user-manual/
  structure:
    readme: README.md
    summary: SUMMARY.md
  ```
- [ ] **Step 3: Write the failing test** `src/lib/user-manual.test.ts` (reads `path.resolve(__dirname, "../../user-manual")`):
  - `it("lists every chapter in SUMMARY.md and each link resolves")` — every `](x.md)` link in `SUMMARY.md` exists; every `.md` under `user-manual/` (excluding `.gitbook/`) is listed in `SUMMARY.md`; `SUMMARY.md` contains all ten chapter paths above.
  - `it("has no broken relative links or missing images")` — every relative `](…)` target in every chapter (strip `#anchor`) exists on disk.
  - `it("never names the AI or the rules")` — no line of any chapter satisfies `isEngineWording`.
  - `it("contains nothing private")` — no chapter matches `/localhost|127\.0\.0\.1|@ubuntumed\.rw|neon\.tech|password\s*[:=]/i`.
  - `it("detects the problems it guards against")` — the private-data regex matches `"login uwase@ubuntumed.rw"` and `isEngineWording("the AI said red")` is true.
- [ ] **Step 4:** Run `pnpm test src/lib/user-manual.test.ts` → FAIL (manual files missing).
- [ ] **Step 5:** Move the matcher into `src/test/engine-wording.ts` (excluded from the wording scan because it is under `test/`), use it in `no-engine-wording.test.ts`. Create `README.md` (landing: one paragraph on UbuntuMed, "accounts are issued by your hospital administrator", how the manual is organised), `SUMMARY.md` (GitBook format: `# Table of contents`, `* [Welcome](README.md)`, grouped headings "Start here", "Your role", "How it fits together"), and each chapter stub with its `# Title` only.
- [ ] **Step 6:** `pnpm test` → all pass (including the unchanged `no-engine-wording` suite). `pnpm lint` → no new errors. `pnpm build` → succeeds (manual untouched by Next).
- [ ] **Step 7:** Commit: `git commit -m "docs: user manual skeleton for GitBook with a guard test"`.

### Task 8: Screenshot script

**Files:** Create `scripts/manual-screenshots.mjs`; Modify `package.json` (devDependency `playwright`, script `"manual:screenshots": "node scripts/manual-screenshots.mjs"`), `.gitignore` (nothing new unless the script writes temp files).

**Interfaces:**
- Produces: `pnpm manual:screenshots [--only <name>]` writing `user-manual/.gitbook/assets/<name>.png` at viewport 1280×800, device scale 1, plus a 390×844 variant only where a shot lists `mobile: true`.
- The shot list is an array in the script: `{ name, role, path, waitFor, mobile? }`. Logins come from env vars `MANUAL_<ROLE>_EMAIL` / `MANUAL_<ROLE>_PASSWORD` (ROLE ∈ `NURSE`, `LAB_NURSE`, `GYNECOLOGIST`, `PHARMACIST`, `HOSPITAL_ADMIN`, `CHW`) and base URL `MANUAL_BASE_URL` (default `http://localhost:3000`). **No credential appears in the repo.** Missing env for a role → that role's shots are skipped with a printed warning.

- [ ] **Step 1:** Add `playwright` (exact current version) as a devDependency; Chromium is already in `~/.cache/ms-playwright`.
- [ ] **Step 2:** Write the script: launch headless Chromium, per role log in through `/login`, visit each `path`, wait for `waitFor` selector, screenshot. **Read-only:** the script only navigates and opens views; it never clicks submit/save/accept/confirm/close/delete buttons and never types into a form that it then submits. Opening a modal or wizard step for display is allowed if closing it discards input.
- [ ] **Step 3:** Seed the list with one dashboard shot per role (`<role>-dashboard`) and `login`.
- [ ] **Step 4:** Verify: with the API (`Antenatal-api`: `pnpm start:dev`) and web (`pnpm dev`) running and the env vars exported from the seeded accounts listed in `Antenatal-api/dev-docs/docs/overview/demo-accounts.md`, `pnpm manual:screenshots` writes `login.png` and six `*-dashboard.png`; open two and confirm they show the real UI and no error states. Confirm `git status` shows no credential files.
- [ ] **Step 5:** Commit the script, `package.json`, lockfile and the seven PNGs: `git commit -m "docs: screenshot script for the user manual"`.

### Manual content method (applies to Tasks 9–11)

Write from `src/lib/help/help-topics.ts` **and** the real pages/components it names — verify every button label, menu name and step against the component source (exact on-screen text in “quotes”). Second person, short numbered steps, one screenshot per main screen (add shots to the script's list and regenerate with `--only`). Describe the risk colour as the system's assessment that a clinician confirms or changes. Follow the Global Constraints wording and privacy rules. In the report, list each step → component file evidence for at least five steps per chapter. Run `pnpm test src/lib/user-manual.test.ts` (pass) before committing. Commit message: `docs(manual): <chapters>`.

### Task 9: What UbuntuMed is, Getting started, FAQ & glossary

**Files:** Fill `user-manual/README.md` (polish), `what-is-ubuntumed.md`, `getting-started.md`, `faq-and-glossary.md`.

- What it is: the problem, who uses it, facility levels, the four colours in plain language (what each means for the mother's care, not how it is computed), privacy note (accounts issued by a hospital administrator).
- Getting started: sign in, forgot/reset password, idle sign-out, the dashboard layout (sidebar, top bar search, notifications panel, profile panel, settings), mobile bottom navigation, the “Need help?” assistant.
- FAQ & glossary: ANC, CHW, isibo, cell/sector/district, referral, follow-up, risk colours, emergency/danger signs; FAQ entries taken from help topics that are cross-role.

### Task 10: Role chapters — Nurse, Laboratory Nurse, Gynecologist

**Files:** Fill `roles/nurse.md`, `roles/laboratory-nurse.md`, `roles/gynecologist.md`.

- Nurse: dashboard, patient registry and registration, patient page tabs, pregnancies (new/close), the assessment wizard step by step, lab orders and waiting for results, danger signs/emergency, alerts and acknowledging, referrals (create/close), visits list, community reports, inventory, assigning a CHW.
- Laboratory Nurse: queue, opening a request, starting it, entering results and critical values, comments, history.
- Gynecologist: dashboard, reviewing referred/high-risk cases, the risk review panel (confirm or change the colour, with a note when lowering), specialist notes/recommendations, closing referrals.

### Task 11: Role chapters — Pharmacist, Hospital Administrator, CHW; Patient journey

**Files:** Fill `roles/pharmacist.md`, `roles/hospital-administrator.md`, `roles/community-health-worker.md`, `patient-journey.md`.

- Pharmacist: request queue, request detail, dispensing, history.
- Hospital Administrator: dashboard, staff management (register staff, roles), reports (maternal care, laboratory, referrals, staff performance).
- CHW: dashboard, assigned mothers, patient view, recording a home visit, reporting danger signs, schedule.
- Patient journey: one mother's path end to end (CHW visit → nurse assessment → lab → colour confirmed → referral → gynecologist → outcome → follow-up), linking to each role chapter; one Mermaid-free numbered narrative (GitBook renders Mermaid only via integration — use a simple image-free list).

### Task 12: Housekeeping — README and CLAUDE.md

**Files:** Modify `README.md` (replace the Next.js template), `CLAUDE.md` (Architecture section only).

- [ ] `README.md` (≤ 50 lines): what UbuntuMed web is, quick start (`pnpm install`, `.env.local` with `NEXT_PUBLIC_API_URL`, `pnpm dev`, needs the API running), test/lint commands, where the user manual is (`user-manual/`, published via GitBook) and that developer docs live in the private API repo (`pnpm docs` there). No credentials, no thresholds.
- [ ] `CLAUDE.md`: replace the stale "fresh scaffold" Architecture section with an accurate ≤ 25-line summary (role dashboards under `src/app/dashboard/<role>`, `src/lib/*` API modules + React Query hooks, `src/components/*`, auth/roles, the no-engine-wording rule, `user-manual/` + its guard test). Keep everything else unchanged.
- [ ] Verify `pnpm test`, `pnpm lint`, `pnpm build` all pass. Commit: `git commit -m "docs: real README and project guide"`.
