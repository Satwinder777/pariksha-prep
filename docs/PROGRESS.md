# Project Progress (`PROGRESS.md`)

> Single source of truth: [`docs/PRD.md`](PRD.md).  
> Rule: Work **one phase at a time**. Do not start Phase N+1 until Phase N exit gate is signed off by the Product Owner (PO).

---

## Phase Overview

| Phase | Name | Status | Exit Gate | PO Sign-off |
| --- | --- | --- | --- | --- |
| **Phase 0** | Foundation | Completed (Live & verified) | PO opens live Pages URL and approves | Approved (2026-12-18) |
| **Phase 1** | Exam hub and syllabus | Exit Gate (Awaiting PO sign-off) | PO verifies exam facts against official notices | Pending |
| **Phase 2** | Notes and practice | Not started | PO reviews sample content quality | Pending |
| **Phase 3** | CBT mock engine | Not started | PO takes a full mock end to end on phone and desktop | Pending |
| **Phase 4** | Accounts, sync and rank | Not started | PO and A8 sign off security checklist | Pending |
| **Phase 5** | Current affairs, job alerts and search | Not started | PO approves job-data moderation workflow | Pending |
| **Phase 6** | Personalisation and revision | Not started | PO tests a 7-day simulated plan | Pending |
| **Phase 7** | Hardening and public launch | Not started | PO go-live approval | Pending |
| **Phase 8** | Post-launch (backlog) | Backlog | — | — |

---

## Phase 0: Foundation — Task & Issue Breakdown

**Goal:** Empty but production-grade skeleton deployed to GitHub Pages (`https://satwinder777.github.io/pariksha-prep/`).  
**Acceptance (PRD Section 13):** Site live on Pages URL; CI green; Hindi/English toggle works; validator catches a deliberately broken sample.  
**Exit Gate:** PO opens the live URL and approves.

### Issue Checklist

- [x] **P0-01 (A1 — Architect/Planner): Repo governance, templates & branch protection**
  - **Branch:** `feat/phase0-governance`
  - **Scope / Owned paths:** `AGENTS.md`, `docs/PROGRESS.md`, `docs/DECISIONS.md`, `.github/ISSUE_TEMPLATE/`, `.github/PULL_REQUEST_TEMPLATE.md`
  - **Deliverables:**
    - `AGENTS.md`, `docs/PROGRESS.md`, `docs/DECISIONS.md` (Kickoff)
    - Issue templates (Task, Bug, `interface-change`, Content) & PR template (with test evidence + screenshot checklist)
    - `main` branch protection specification & setup (PO will enable GitHub Pages and branch protection after first CI run)
  - **Acceptance Criteria:**
    - Templates render properly under `.github/`.
    - Folder ownership and handoff rules leave zero ambiguity across A1–A8.
    - Branch rules documented/applied for `main` and `feat/phase0-<task>` workflow.

- [x] **P0-02 (A3 — CBT/Practice Engine): Strict TypeScript config & shared domain types**
  - **Branch:** `feat/phase0-types-engine`
  - **Scope / Owned paths:** `src/types/`, `src/engine/`, `tsconfig.json`
  - **Deliverables:**
    - Strict TypeScript configuration (`strict: true`, `noUncheckedIndexedAccess: true`)
    - Canonical interfaces in `src/types/` (`exam.ts`, `syllabus.ts`, `question.ts`, `test.ts`, `result.ts`, `user.ts`) matching PRD Sections 7 & 10
    - Minimal `src/engine/index.ts` placeholder export (no hardcoded exam rules)
  - **Acceptance Criteria:**
    - `npx tsc --noEmit` passes with 0 errors.
    - Zero `any` usage without explanatory comment.
    - Types match A5 Zod schema fields 1:1.

- [x] **P0-03 (A2 — Frontend UI): Astro + React + Tailwind + i18n + theme + PWA scaffold**
  - **Branch:** `feat/phase0-astro-scaffold`
  - **Scope / Owned paths:** `astro.config.mjs`, `src/pages/`, `src/components/`, `src/styles/`, `src/i18n/`, `src/lib/`, `public/`
  - **Deliverables:**
    - Astro (`output: 'static'`, `site: 'https://satwinder777.github.io'`, `base: '/pariksha-prep'`) + React islands + Tailwind CSS setup
    - ESLint + Prettier config
    - Base layout with responsive mobile-first header & footer
    - Light/dark theme toggle persisted in `localStorage`
    - `src/i18n/en.json` & `src/i18n/hi.json` scaffold + working Hindi/English language toggle persisted in `localStorage`
    - Minimal Home page skeleton (no fake data)
    - PWA `public/manifest.webmanifest` + app icons + minimal offline service worker scaffold
  - **Acceptance Criteria:**
    - Static build succeeds and all routes/assets resolve under `/pariksha-prep/`.
    - Home page renders cleanly at 360 px mobile width and desktop without horizontal overflow.
    - Hindi/English toggle updates UI copy immediately and persists across page reload.
    - Light/dark toggle switches theme and persists across page reload.
    - Interactive controls meet >= 44 px tap target guideline.

- [x] **P0-04 (A5 — Content Pipeline): Zod schemas, validator CLI & sample content**
  - **Branch:** `feat/phase0-content-pipeline`
  - **Scope / Owned paths:** `scripts/`, `content/`
  - **Deliverables:**
    - Zod schemas for `exam.json`, `syllabus.json`, `question` (`questions/<exam>/<topic>.json`), `test.json`, `current-affairs`, and `jobs.json` (PRD Section 7)
    - CLI validator (`npm run content:validate`) checking: unique IDs, valid `topic_id` references, valid answer option references, bilingual `en`/`hi` completeness (unless `lang_only`), test question counts vs exam pattern, and rejecting `status: draft` in production mode
    - 1 minimal valid sample exam under `content/` clearly marked as synthetic Phase 0 sample (`sample-exam`)
  - **Acceptance Criteria:**
    - `npm run content:validate` exits 0 on the valid sample content.
    - `npm run content:validate` exits non-zero with clear field-level errors on broken samples (missing `hi` translation, unknown `topic_id`, invalid answer option ID, duplicate ID, `draft` status in prod mode).

- [x] **P0-05 (A4 — Backend/Data): Supabase setup docs & initial `profiles` migration with RLS**
  - **Branch:** `feat/phase0-supabase-rls`
  - **Scope / Owned paths:** `supabase/`
  - **Deliverables:**
    - `supabase/README.md` documenting free-tier setup, required env vars (`PUBLIC_SUPABASE_URL`, `PUBLIC_SUPABASE_ANON_KEY` only), and Auth providers (Google + Email magic link, no phone OTP)
    - Initial migration `supabase/migrations/0001_init_profiles.sql` creating `profiles` table (PRD Section 8) with `ENABLE ROW LEVEL SECURITY` and user-scoped policies (`auth.uid() = id`)
  - **Acceptance Criteria:**
    - Migration SQL is valid Postgres SQL.
    - `profiles` table enables RLS and restricts `SELECT`/`INSERT`/`UPDATE` to `auth.uid() = id`.
    - No question tables in DB; no secrets or service keys in repository.

- [x] **P0-06 (A6 — Automation/DevOps): GitHub Actions CI & GitHub Pages deploy**
  - **Branch:** `feat/phase0-ci-cd`
  - **Scope / Owned paths:** `.github/workflows/`
  - **Deliverables:**
    - `.github/workflows/ci.yml`: lint, Prettier check, `tsc --noEmit`, `content:validate`, unit tests, Astro static build, Playwright e2e, `npm audit --audit-level=high`, secret-pattern check
    - `.github/workflows/deploy.yml`: build and deploy `dist/` to GitHub Pages on `main` using `actions/deploy-pages`
  - **Acceptance Criteria:**
    - CI runs automatically on PRs and pushes to `main` and passes green.
    - Deploy workflow publishes static site to `https://satwinder777.github.io/pariksha-prep/`.
    - All assets, styles, and scripts load with HTTP 200 on the live Pages URL.

- [x] **P0-07 (A7 — QA/Test): Test harnesses, validator negative tests, RLS check & E2E smoke suite**
  - **Branch:** `feat/phase0-qa-tests`
  - **Scope / Owned paths:** `tests/`, `e2e/`, `vitest.config.*`, `playwright.config.*`
  - **Deliverables:**
    - Vitest unit suite (`tests/`):
      - Content validator positive test (valid sample) and negative tests against deliberately broken fixtures in `tests/fixtures/`
      - Static SQL migration check verifying every table in `supabase/migrations/` enables RLS
      - Sanity unit tests for `src/engine/` and `src/i18n/`
    - Playwright E2E suite (`e2e/`):
      - Home page renders under `/pariksha-prep/` on desktop & 360 px mobile
      - Hindi/English toggle updates text and persists on reload
      - Light/dark theme toggle works and persists on reload
      - `@axe-core/playwright` check passes with 0 critical/serious WCAG AA violations
  - **Acceptance Criteria:**
    - `npm test` and `npm run test:e2e` pass locally and in CI.
    - Validator negative test reliably fails on deliberately broken sample fixtures.
    - RLS check fails if a test migration omits `ENABLE ROW LEVEL SECURITY`.

- [x] **P0-08 (A8 — Docs/Security): README, Contributor Guide, Content Guide v0 & SECURITY.md**
  - **Branch:** `feat/phase0-docs-security`
  - **Scope / Owned paths:** `README.md`, `SECURITY.md`, `docs/CONTRIBUTING.md`, `docs/CONTENT_GUIDE.md`
  - **Deliverables:**
    - `README.md` (product summary, live URL, stack, local setup, npm scripts, folder map)
    - `docs/CONTRIBUTING.md` (agent roles, branching, PR rules, testing requirements)
    - `docs/CONTENT_GUIDE.md` v0 (schema overview, bilingual rules, `TODO-CONTENT` convention, `source_url` & `last_verified`, `draft`/`reviewed`/`published` lifecycle)
    - `SECURITY.md` (no-secrets policy, Supabase anon vs service key rules, RLS enforcement, Markdown sanitization requirement, India DPDP privacy baseline, vulnerability reporting)
  - **Acceptance Criteria:**
    - All referenced file paths and npm commands match actual Phase 0 files.
    - Security policy covers all PRD Section 0.5, 8, and 11 requirements.

---

## Phase 1: Exam Hub and Syllabus — Task & Issue Breakdown

**Goal:** Users can browse categories, exams, and interactive syllabi backed by official notifications.  
**Acceptance (PRD Section 13):** Every exam page statically generated; syllabus ticks persist after refresh; all facts show source and `last_verified` date.  
**Exit Gate:** PO verifies exam facts against official notices.

### Issue Checklist

- [x] **P1-01 (A1 — Architect/Planner): Phase 1 kickoff, DEC-006..008 & task breakdown**
  - **Branch:** `feat/phase1-exam-hub` (kickoff commit)
  - **Scope / Owned paths:** `docs/DECISIONS.md`, `docs/PROGRESS.md`
  - **Acceptance Criteria:**
    - `OPEN-01` resolved with official source URLs recorded in `docs/DECISIONS.md`.
    - Phase 1 issues (`P1-01`..`P1-05`) assigned across `A1`, `A5`, `A3`, `A2`, `A7` with explicit acceptance criteria.

- [x] **P1-02 (A5 — Content Pipeline): Official `exam.json` and `syllabus.json` for 2 launch exams**
  - **Branch:** `feat/phase1-launch-exams-content`
  - **Scope / Owned paths:** `content/`, `scripts/`
  - **Deliverables:**
    - `content/exams/punjab-police-constable/exam.json` & `syllabus.json` extracted strictly from official Punjab Police Advt. PDF
    - `content/exams/chandigarh-police-constable-it/exam.json` & `syllabus.json` extracted strictly from official Chandigarh Police Recruitment Notice, Standing Order 57/2024, and Tier-II Syllabus PDFs
    - Move synthetic `sample-exam` out of `content/` so production site renders only verified exams (coordinated with A7 fixture move)
    - Update `scripts/content-stats.ts` / validator if needed for exams with empty Phase 1 question sets
  - **Acceptance Criteria:**
    - Zero invented dates, vacancies, marks, or syllabus topics; uncertain items explicitly marked `TODO-CONTENT` with source needed.
    - Every factual block includes official `source_url` and `last_verified` (`2026-12-18`).
    - `npm run content:validate` exits 0 with zero errors.

- [x] **P1-03 (A3 — CBT/Practice Engine): Pure TypeScript syllabus progress engine**
  - **Branch:** `feat/phase1-syllabus-progress`
  - **Scope / Owned paths:** `src/engine/`, `src/types/`
  - **Deliverables:**
    - `src/engine/syllabus-progress.ts` (and re-export in `src/engine/index.ts`): pure functions to toggle/set topic status (`not_started` | `in_progress` | `completed`), flatten/count syllabus topics, and compute topic/chapter/subject/exam completion percentages with zero UI or `localStorage` coupling
  - **Acceptance Criteria:**
    - `tsc --noEmit` passes with zero `any`.
    - Pure functions work deterministically for any valid `Syllabus` and `Record<string, TopicProgressState>`.

- [x] **P1-04 (A2 — Frontend UI): Home links, Category pages, Exam Hub, Syllabus Tree, SEO & Sitemap**
  - **Branch:** `feat/phase1-exam-hub-ui`
  - **Scope / Owned paths:** `src/pages/`, `src/components/`, `src/i18n/`, `src/lib/`, `src/styles/`
  - **Deliverables:**
    - Content loader helper in `src/lib/content.ts` reading `content/exams/*/exam.json` and `syllabus.json` at build time
    - Home page updated: category cards link to `/pariksha-prep/categories/<category>/`, honest exam counts per category, quick links to launch exams (zero fake stats)
    - Category pages (`src/pages/categories/[category].astro`): list exams in category with official short summary, vacancies, last-verified badge, and link to Exam Hub (empty categories show honest Phase 1+ status)
    - Exam Hub pages (`src/pages/exams/[examId].astro`): Breadcrumbs, Overview, Eligibility/Fee/Vacancies, Stage & Pattern table, Important Dates, Official Links (every fact section displays `source_url` + `last_verified` date + `TODO-CONTENT` notice if applicable), Interactive Bilingual Syllabus Tree React island (`SyllabusTree.tsx`) with per-topic status/checkbox persisted in `localStorage`, and Tabs (`Overview`, `Syllabus`, `Notes`, `Practice`, `Mock Tests`, `PYPs`, `Updates`)
    - Bilingual dictionaries (`en.json`, `hi.json`) updated for all new UI labels; language toggle updates rendered exam/syllabus bilingual content dynamically
    - SEO `<title>`, `<meta description>`, `<link rel="canonical">`, JSON-LD structured data, and static `src/pages/sitemap.xml.ts`
  - **Acceptance Criteria:**
    - Static build generates Home, 6 category pages, 2 exam hub pages, and `sitemap.xml` under `/pariksha-prep/`.
    - Syllabus topic ticks persist across `page.reload()`.
    - Language toggle switches UI and exam/syllabus copy between English & Hindi.
    - All interactive targets >= 44px; clean on 360px mobile & desktop.

- [x] **P1-05 (A7 — QA/Test): Syllabus progress unit tests, fixture migration & Phase 1 E2E suite**
  - **Branch:** `feat/phase1-qa-tests`
  - **Scope / Owned paths:** `tests/`, `e2e/`
  - **Deliverables:**
    - Move `sample-exam` positive fixture into `tests/fixtures/valid-sample/` and test both `tests/fixtures/valid-sample/` and `content/` in `tests/content-validator.test.ts`
    - `tests/syllabus-progress.test.ts` achieving 90%+ (target 100%) coverage on `src/engine/syllabus-progress.ts`
    - `e2e/exam-hub.spec.ts` verifying Home → Category → Exam Hub navigation, all facts showing official source link & `last_verified`, interactive Syllabus Tree tick persistence across `page.reload()`, Hindi/English toggle on Exam Hub, 360px mobile & desktop layouts, zero console errors, `@axe-core/playwright` WCAG AA pass, and desktop + 360px mobile screenshots
  - **Acceptance Criteria:**
    - `npm run lint`, `npm run format:check`, `npm run typecheck`, `npm run content:validate`, `npm run test:coverage` (90%+ on `src/engine/`), `npm run build`, and `npm run test:e2e` all pass.

---

## Upcoming Phases (Summary Only — Do Not Start Until Phase 1 Sign-Off)

- **Phase 1:** Exam hub and syllabus (A5, A2, A3, A7) — *Blocked on Phase 0 exit gate + PO providing official notifications for 2 launch exams.*
- **Phase 2:** Notes and practice (A5, A2, A3, A7)
- **Phase 3:** CBT mock engine (A3, A2, A5, A7)
- **Phase 4:** Accounts, sync and rank (A4, A2, A8, A7)
- **Phase 5:** Current affairs, job alerts and search (A5, A6, A2)
- **Phase 6:** Personalisation and revision (A3, A2, A4)
- **Phase 7:** Hardening and public launch (A7, A8, A6, A1)
