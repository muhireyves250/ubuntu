# System Documentation — Design

**Date:** 2026-12-07
**Repos touched:** `ubuntumed` (public — user manual source, README, CLAUDE.md), `Antenatal-api` (private — developer docs site, README)

## Intent

UbuntuMed has no real documentation. Both READMEs are the stock Next.js/NestJS templates, `ubuntumed/CLAUDE.md` still calls the app a fresh scaffold, and the useful knowledge is scattered across ~20 numbered backend docs, ~40 design specs/plans, the in-app help topics and the code itself. We want two separate bodies of documentation, both anchored in the codebase (written from the real screens, endpoints, files and rules — not from memory or old specs):

1. **User manual** — a public, no-login guide for anyone interested in UbuntuMed (prospective facilities, partners, new staff). Readers cannot use the platform without credentials issued by an administrator, so describing every feature openly is fine.
2. **Developer docs** — for future developers and technical contributors, explaining how the system is built and why. Visible only on a developer's machine, never deployed.

## Goals

- A public GitBook user manual covering what UbuntuMed is, getting started, one chapter per role, the end-to-end patient journey, and an FAQ/glossary.
- A Docusaurus developer site that runs locally only and covers both repos: setup, architecture, risk/AI, one page per domain, conventions, and the existing backend docs as an archive.
- Every page traceable to the code: manual pages to real routes/buttons; dev pages to real files (linked by path), endpoints, enums and thresholds.
- Docs live in the repo, change in the same PR as the code they describe.

## Non-goals

- No translations (English only, matching the app UI).
- No changes to app behaviour. The in-app "Need help?" assistant (`src/lib/help/help-topics.ts`) stays as is; linking it to the manual is a possible follow-up, not part of this work.
- No rewriting of the archived backend docs and specs — they are included as history, unedited.
- No hosting, CI deploy or search service for the dev docs.
- No API reference generator: Swagger at `/api/docs` remains the endpoint reference; dev docs link to it.

## Anti-goals (would be a failure even if it "works")

- Developer docs reachable in production or on any public URL.
- Docs that describe how things were planned rather than how the code works today (e.g. copying a spec whose behaviour has since changed).
- The public manual naming "the AI" or "the rules" as the source of the risk colour. The app deliberately never does (`src/lib/no-engine-wording.test.ts`); the manual follows the same wording rule. The dev docs may name them freely.
- Real or realistic personal data in screenshots or examples.

## Constraints

- `ubuntumed` uses pnpm; Next.js 16, Tailwind v4, strict TS with `include: ["**/*.ts", "**/*.tsx"]` — the new folders must not be picked up by the app's `tsc`, ESLint, Vitest or `next build`.
- The two repos are separate git repositories, checked out side by side. **`ubuntumed` (`muhireyves250/ubuntu`) is public on GitHub; `Antenatal-api` (`ubuntu-med/Antenatal-api`) is private.** Anything in `ubuntumed` is world-readable, so developer docs (thresholds, security setup, demo passwords) must not live there.
- Commits: frontend to `main` (owner's normal flow); backend on a branch with a PR (owner's normal flow). Ask before any push. No Claude co-author line on commits/PRs in these repos.
- GitBook account, space and Git Sync connection are created by the owner; we only produce the files GitBook reads.

## Approaches considered

| | Approach | Trade-off |
|---|---|---|
| A | Both doc sets rendered inside the Next.js app (`/help` in prod, `/dev-docs` only in dev mode) | One place, but we'd build a doc reader ourselves |
| B | GitBook for the manual, in-app `/dev-docs` | Polished manual, still a home-made dev reader |
| C | A separate docs tool that only runs locally | Dev-only by construction, but needs a home for the manual |

**Placement (owner's decision):** the Docusaurus site lives in the private `Antenatal-api` repo, because `ubuntumed` is public on GitHub. Alternatives were a new private repo (a third repo to keep in step) or the public repo with sensitive details stripped (weaker docs).

**Chosen (owner's decision):** a mix of B and C — **GitBook (public, Git Sync) for the user manual, Docusaurus (local only) for developer docs.** GitBook gives a public manual site with no login, kept in sync with Markdown in the repo so it can be updated alongside code. Docusaurus is dev-only by construction (it is never built or deployed) and is edited by hand as Markdown. "Dev environment only" means "only when a developer runs it locally", not access-controlled hosting.

## Design

### Layout

```
ubuntumed/                 # PUBLIC repo
  .gitbook.yaml            # root: ./user-manual/
  user-manual/             # GitBook source (Markdown + SUMMARY.md + images)
    README.md              # landing page
    SUMMARY.md             # GitBook table of contents
    ...chapters
    .gitbook/assets/       # screenshots

Antenatal-api/             # PRIVATE repo
  dev-docs/                # Docusaurus site (own package.json + own lockfile)
    docusaurus.config.ts
    sidebars.ts
    docs/                  # hand-written dev docs
    ...
```

`dev-docs` is its own package with its own install and lockfile, not part of the API's build or pnpm workspace: excluded from the API's `tsconfig`, ESLint, Jest and `nest build`, and its `node_modules`/`build`/`.docusaurus` ignored. A script `pnpm docs` in `Antenatal-api` starts it (`docusaurus start`). There is no build/deploy script for it; the README says it is local only. `user-manual/` in `ubuntumed` must likewise stay out of the app's tsc/ESLint/Vitest/`next build` (it is plain Markdown, so this is mostly automatic).

### User manual (GitBook)

GitBook Git Sync points at `ubuntumed` with `.gitbook.yaml` `root: ./user-manual/`. Contents:

1. **What UbuntuMed is** — the problem (catching high-risk pregnancies early in Rwanda's facilities), who uses it, the four risk colours in plain language.
2. **Getting started** — signing in (accounts come from a hospital administrator), the dashboard, menu, notifications, settings, the "Need help?" assistant.
3. **By role** — one chapter each: Nurse (ANC), Laboratory Nurse, Gynecologist, Pharmacist, Hospital Administrator, Community Health Worker. Role names and dashboards as in `src/lib/auth/role-routes.ts`.
4. **The patient journey** — CHW home visit → nurse assessment → lab → gynecologist → referral → follow-up.
5. **FAQ & glossary** — ANC, CHW, isibo, referral, risk colour, etc.

Rules:
- Start from `help-topics.ts` (existing step-by-step answers) and verify each step against the current components/pages.
- Screenshots taken from the local app running on the backend's seeded demo data, never real patients. Demo logins are not printed in the manual. If a screen can't be reached locally, leave a clearly marked placeholder and list it in the final report.
- Follow the app's wording rule: the risk colour is "the system's assessment" confirmed or changed by the clinician; never "AI" or "rules".

### Developer docs (Docusaurus)

Sidebar sections:

1. **Overview** — what the system does; the three runtime parts (Next.js web, NestJS API, Python FastAPI AI service) plus Postgres and Redis; running everything locally (Docker Compose services `postgres`, `redis`, `api`, `ai`; seed; demo accounts; env vars from `.env.example` / `NEXT_PUBLIC_API_URL`).
2. **Architecture** — backend modules (`Antenatal-api/src/modules/*`), BullMQ queues and Bull Board, Prisma data model (main models and relations), auth/JWT and roles (`UserRole` enum ↔ frontend `Role`, `role-mapping.ts`); frontend structure (App Router dashboards per role, `lib/api/client.ts`, React Query hooks, `RoleGuard`).
3. **Risk & AI** — how a visit's colour is decided: rule engine (`risk-classification/engines/rule.engine.ts`) with its exact thresholds, AI second check that can only raise it, clinician decision (`RiskReview`/`RiskDecision`), referral outcome, emergency triage; writers/readers (from `docs/risk-colour-readers.md`); the AI service, training, acceptance bars and retraining; open clinical-lead questions.
4. **Domains** — one page each: patients & pregnancies, visits & assessment wizard, lab requests, referrals, alerts & notifications, CHW (assignments, home visits, scheduling), pharmacy & billing, reports & dashboard. Each lists the key endpoints, models, business rules and the backend + frontend files that implement them.
5. **Conventions** — commands, testing (Jest/e2e backend; Vitest + MSW frontend), branching/PR flow per repo, the no-engine-wording rule, "backend owns logic" principle, how to update these docs and the manual.
6. **Known gaps** — current gaps and stale areas, derived from the code at time of writing (old docs and ledgers are leads to check, not sources).
7. **Archive** — all Markdown under `Antenatal-api/docs/` (numbered module docs, AI docs, clinical-lead questions, `superpowers/` specs and plans) and the frontend's `ubuntumed/docs/superpowers/` specs and plans, included unedited and marked as historical. `ci-workflows-archive/` (YAML) is excluded.

**Source of truth:** sections 1–6 are written from the current code. Where an old doc or spec disagrees with the code, the code wins; the archive is history only.

The backend archive is a docs-plugin instance on `../docs` (same repo). The frontend specs are a second instance on the sibling checkout `../../ubuntumed/docs/superpowers`; if that checkout is absent, the site must still start with that section skipped and a note saying so.

### Housekeeping

- Replace the stock READMEs of both repos with short real ones pointing to the manual and to `pnpm docs`.
- Fix `ubuntumed/CLAUDE.md`'s stale "fresh scaffold" architecture section.

## Left to the builder

- Docusaurus version and config details (pin an exact current v3 release); whether old docs need `format: 'md'` or similar to avoid MDX parse failures on their content.
- How to skip the frontend-specs instance when `../../ubuntumed` is missing.
- Screenshot tooling (Playwright is available locally) and image sizes.
- Exact page breakdown within each section, as long as the section list above is covered.
- How to keep the new folders out of the app's tsc/ESLint/Vitest (tsconfig `exclude`, eslint ignores, vitest config).
