# PRD v2: Pariksha Prep (Antigravity Build Spec)

**Repo:** `pariksha-prep`  |  **Version:** 2.0  |  **Date:** December 18, 2026  |  **Owner:** Product Owner (human)  |  **Builder:** Antigravity agents

## 0. How Antigravity must use this document

1. This PRD is the single source of truth. If code and PRD disagree, stop and ask the Product Owner (PO).
2. Work **one phase at a time** (Section 13). Do not start Phase N+1 until the Phase N exit gate is signed off by the PO.
3. Every task must end with: working code, tests, short docs update, and a checklist tick in `docs/PROGRESS.md`.
4. Never invent exam data, syllabus, questions or cut-offs. Use only content in `/content` or placeholders marked `TODO-CONTENT`.
5. Never commit secrets. Only the Supabase **anon** key may be in frontend config; service keys live in GitHub Actions secrets or Edge Functions.
6. When something is ambiguous, write the assumption in `docs/DECISIONS.md` and continue; do not block on small choices.
7. Keep everything free-tier friendly (Section 6).

## 1. Product summary

**Problem:** An aspirant preparing for a government or competitive exam jumps between job-alert sites, YouTube, PDF groups, test-series apps and current-affairs sites.

**Solution:** One platform where a user picks an exam and gets the full journey: **Discover → Syllabus → Learn → Practice → Mock Test → Analyse → Revise → Apply**. The user should never need to leave the site.

**Launch categories:** Bank, SSC, Railway, Teaching, Police/Defence, Engineering. MVP content depth is limited to **2 exams** (suggested: IBPS PO Prelims and SSC CGL Tier 1); the platform itself must support all categories via configuration.

**Languages:** Hindi and English from day one (UI and content).

**Business model (v1):** Fully free. Monetisation is deferred (Phase 8) because GitHub Pages terms discourage commercial/paid services; paid features will need a migration to Cloudflare Pages or Vercel.

## 2. Goals and non-goals

**Goals**

- Exam-like CBT experience (same sections, timer, palette, marking scheme).
- Topic-wise practice with explanations and progress tracking.
- Personalised weak-area insight and revision.
- Zero infrastructure cost until real traction.
- Adding a new exam = adding content files, not changing code.

**Non-goals (v1)**

- Live classes, video hosting, payments, native mobile apps, descriptive answer evaluation, All-India live mocks with thousands of simultaneous users.

## 3. Users and human roles

| Role | Who | Responsibility |
| --- | --- | --- |
| **Product Owner (PO)** | You | Final decisions, phase sign-off, picks exams, reviews UX |
| **Content Author** | Subject expert / PO | Writes questions, notes, syllabus JSON from official sources |
| **Content Reviewer** | Second expert | Verifies answers and explanations before publishing |
| **Learner (end user)** | Aspirant | Uses the platform |
| **Admin (later)** | PO / editors | Moderates reports, job alerts |

**Learner personas:** Bank/SSC aspirant (mobile-first, small town, low data), Teaching aspirant (Hindi medium), Railway/Defence aspirant (free content, quick revision), Engineering aspirant (formulas, numerical practice).

## 4. Antigravity agent roles and responsibilities

Spawn these as separate agents/workspaces. Each agent owns specific folders to avoid conflicts.

| Agent | Owns | Responsibilities | Must NOT |
| --- | --- | --- | --- |
| **A1 Architect/Planner** | `docs/`, `AGENTS.md`, `.github/` | Break phase into tasks, maintain `PROGRESS.md` and `DECISIONS.md`, review PRs, enforce conventions | Write feature code |
| **A2 Frontend (UI)** | `src/components`, `src/pages`, `src/styles` | Pages, layouts, responsive UI, accessibility, i18n wiring, PWA | Touch DB schema |
| **A3 CBT/Practice Engine** | `src/engine/` | Test runner, timer, palette, scoring, practice mode, auto-save, result calculation (pure TypeScript, unit tested) | Hardcode exam rules |
| **A4 Backend/Data** | `supabase/` | Schema, migrations, RLS policies, auth, Edge Functions, leaderboard, sync | Store questions in DB |
| **A5 Content Pipeline** | `content/`, `scripts/` | JSON schemas, validators, Excel/CSV-to-JSON converters, sample content, search index build | Invent facts |
| **A6 Automation/DevOps** | `.github/workflows` | CI, deploy to Pages, scheduled jobs (job alerts, keep-alive ping), lint/test gates | Change app logic |
| **A7 QA/Test** | `tests/`, `e2e/` | Unit, e2e (Playwright), accessibility and performance checks, bug reports | Fix features silently |
| **A8 Docs/Security** | `docs/`, `SECURITY.md` | README, contributor guide, content guide, privacy policy draft, security review | Weaken RLS |

**Handoff rules**

- Agents communicate through GitHub issues/PRs and `docs/PROGRESS.md`.
- Interfaces between agents are the JSON schemas (A5), TypeScript types in `src/types` (A3), and SQL migrations (A4). Change an interface only through an issue tagged `interface-change` approved by A1.
- Every PR needs: description, linked task, test evidence, screenshots for UI. A7 must pass it before merge.

**RACI (summary)**

| Activity | PO | A1 | A2 | A3 | A4 | A5 | A6 | A7 | A8 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Phase sign-off | A | R | C | C | C | C | C | R | C |
| UI pages | C | C | R | I | I | I | I | C | I |
| CBT/practice logic | C | C | C | R | I | C | I | C | I |
| DB and auth | C | C | I | C | R | I | I | C | C |
| Content schema/tools | C | C | I | C | I | R | I | C | I |
| CI/CD | I | C | I | I | I | I | R | C | I |
| Testing | I | C | C | C | C | C | C | R | I |
| Docs/security | C | C | I | I | C | I | I | I | R |

(R = Responsible, A = Accountable, C = Consulted, I = Informed)

## 5. Technology stack (free-tier first)

| Layer | Choice |
| --- | --- |
| Framework | **Astro** (static output) with **React islands** for interactive parts, **TypeScript** strict |
| Styling | Tailwind CSS, mobile-first, light/dark theme |
| i18n | Simple JSON dictionaries (`hi`, `en`), language stored in user profile and localStorage |
| Content | Markdown/JSON in `/content`, validated by Zod schemas at build time |
| Math | KaTeX |
| Search | Pagefind (static) |
| Backend | **Supabase** (Auth, Postgres, RLS, Edge Functions) |
| Hosting | **GitHub Pages** via GitHub Actions (`base` path = `/pariksha-prep`) |
| Notifications | Web Push + optional Firebase Cloud Messaging (free); Telegram channel for alerts |
| Testing | Vitest (unit), Playwright (e2e), axe (a11y), Lighthouse CI |
| Offline | Service worker (PWA) caching notes and downloaded tests |

**Free-tier constraints that shape design**

- Supabase free: 500 MB DB, 5 GB egress, 50,000 MAU, project pauses after 1 week inactivity, so add a keep-alive cron.
- GitHub Pages: static only, no server code, no SPA rewrite, so generate real pages for every route and avoid client-only deep links.
- **Questions are NOT stored in the database.** They ship as static JSON. The DB stores only user data (profiles, attempts, responses, bookmarks, reports).
- Phone OTP is excluded in v1 (SMS costs). Use Google login and email magic link.

## 6. Repository structure

```
pariksha-prep/
  AGENTS.md                # rules for all agents (copy of Section 0 + conventions)
  README.md
  docs/ (PRD.md, PROGRESS.md, DECISIONS.md, CONTENT_GUIDE.md, ARCHITECTURE.md)
  content/
    exams/<exam-id>/exam.json, syllabus.json
    questions/<exam-id>/<topic-id>.json
    tests/<exam-id>/<test-id>.json
    notes/<exam-id>/<topic-id>.<lang>.md
    current-affairs/YYYY/MM/DD.json
    jobs/jobs.json
  scripts/                 # validators, converters, search index, job-alert fetcher
  src/
    pages/ components/ engine/ lib/ i18n/ types/ styles/
  supabase/ migrations/ functions/ seed/
  tests/ e2e/
  .github/workflows/
```

## 7. Content model (authoritative schemas)

All IDs are lowercase kebab-case. Every content file has `lang` versions (`en`, `hi`) where applicable.

**exam.json**

```yaml
id: ibps-po
category: bank            # bank|ssc|railway|teaching|police-defence|engineering
name: {en, hi}
stages:
  - id: prelims
    duration_min: 60
    sectional_timing: true
    sections:
      - id: english
        name: {en, hi}
        questions: 30
        marks_per_q: 1
        negative: 0.25
        duration_min: 20
eligibility: {...}   # age, qualification, fee, vacancies (marked source_url + last_verified)
important_links: [...]
```

**syllabus.json:** tree of Subject → Chapter → Topic with stable `topic_id`; each node lists `exam_ids` and `weightage` (optional).

**question (one item in questions/\<exam>/\<topic>.json)**

```yaml
id: q-ibps-po-qa-0001
exam_ids: [ibps-po]
topic_id: quant-percentage
type: single | multi | numerical | passage
difficulty: easy | medium | hard
expected_time_sec: 60
text: {en, hi}          # supports Markdown + KaTeX
options: [{id, text:{en,hi}}]
answer: [option ids] or numeric value with tolerance
explanation: {en, hi}
source: original | pyp
year: 2023              # if pyp, with shift
status: draft | reviewed | published
author: id   reviewer: id
```

**test.json**

```yaml
id: ibps-po-prelims-mock-01
exam_id: ibps-po
stage_id: prelims
type: full | sectional | topic | pyp | custom
sections: [{section_id, question_ids: [...]}]
marking: inherits from exam unless overridden
access: free | locked   # locked is unused in v1
publish_date: 2026-01-01
```

**Rules enforced by validator (A5):** unique IDs, every `topic_id` exists, every question has both languages (or explicit `lang_only`), answers reference existing options, test question counts match the exam pattern, no `draft` content in production build.

## 8. Database design (Supabase Postgres)

| Table | Key fields | Notes |
| --- | --- | --- |
| `profiles` | id (= auth uid), name, state, category, qualification, language, target\_exam\_ids\[\], target\_date | one row per user |
| `attempts` | id, user\_id, test\_id, exam\_id, started\_at, submitted\_at, score, correct, wrong, skipped, time\_taken\_sec, section\_scores jsonb | one row per test attempt |
| `attempt_responses` | attempt\_id, data jsonb (compact map: question\_id → {opt, time, flag}) | one row per attempt, not per question (saves space) |
| `practice_stats` | user\_id, topic\_id, attempted, correct, last\_practiced | aggregated per topic |
| `bookmarks` | user\_id, item\_type, item\_id | questions and notes |
| `mistakes` | user\_id, question\_id, wrong\_count, next\_review\_at | spaced repetition |
| `progress` | user\_id, topic\_id, status | syllabus tracker |
| `reports` | id, user\_id, question\_id, reason, status | error reports from users |
| `leaderboard_view` | view: test\_id, user display name, score, rank | opt-in display name only |
| `push_subscriptions` | user\_id, endpoint, keys | web push |
| `streaks` | user\_id, current, best, last\_active |  |

**RLS (mandatory, A4 + A8 review):** every table has RLS enabled; users can read/write only their own rows; `reports` insert-only for users; leaderboard exposes only display name and score; no table is public-write. Add a migration test that fails if any table lacks RLS.

## 9. Functional requirements

Priority: **P0** = MVP, **P1** = after MVP, **P2** = later.

### 9.1 Navigation and discovery

- P0 Home page: category tiles (Bank, SSC, Railway, Teaching, Police/Defence, Engineering), latest job alerts, daily quiz, continue where you left off.
- P0 Category page lists exams with latest updates.
- P0 Global search (exams, topics, notes, jobs) with Pagefind.
- P0 Language toggle (Hindi/English) on every page.

### 9.2 Exam hub

- P0 Overview, eligibility, pattern table, important dates, official links (each fact shows `last_verified` date).
- P0 Interactive syllabus tree with per-topic progress (local first, synced when logged in).
- P0 Tabs: Syllabus, Notes, Practice, Mock Tests, PYPs, Updates.
- P1 Cut-off history, books and strategy pages.

### 9.3 Notes

- P0 Markdown notes per topic with KaTeX, bilingual.
- P0 Print-friendly view and PDF download (generated at build time).
- P1 Bookmark/highlight; formula sheets; flashcards.

### 9.4 Practice (MCQ)

- P0 Topic-wise practice with filters (difficulty, year, attempted/unattempted/wrong).
- P0 Learning mode (instant answer + explanation) and Exam mode.
- P0 Daily quiz (10 to 20 questions) with streak.
- P0 Bookmark question; report an error (creates `reports` row).
- P1 Passage-based, numerical, multi-correct types fully supported.

### 9.5 CBT mock tests (core)

- P0 Test types: full, sectional, topic, PYP, custom (user picks topics/count/difficulty).
- P0 Interface mirrors real exam: question palette with 5 states (not visited, not answered, answered, marked, answered and marked), section tabs, per-section timer where applicable, language toggle, next/previous/clear/mark, submit with confirmation.
- P0 Marking from exam config (positive, negative, sectional timing).
- P0 Auto-save every 5 seconds to localStorage/IndexedDB; resume after refresh or crash.
- P0 Full-screen prompt and tab-switch counter (warning only).
- P0 Randomise question and option order only when the test config allows.
- P1 Typing test module (WPM and accuracy).
- P2 Descriptive answer upload.

### 9.6 Result and analytics

- P0 Result page: score, accuracy, attempted/correct/wrong/skipped, section-wise table, time per section.
- P0 Question-wise review with your answer, correct answer, explanation, time taken.
- P0 Topic-wise strength/weakness chart aggregated across attempts.
- P0 Percentile and rank among registered attempts of that test (from Supabase, no fake numbers).
- P0 Mistake notebook (auto-collected wrong and skipped questions).
- P1 Time-vs-average analysis, cut-off comparison, readiness indicator.

### 9.7 Study plan and revision

- P1 Diagnostic test (20 questions) and day-wise plan from exam date and daily hours.
- P1 Spaced-repetition schedule for mistakes and flashcards.
- P1 Streaks, badges, reminders (web push).

### 9.8 Current affairs and GK

- P0 Daily/weekly/monthly current affairs from `content/current-affairs`, bilingual, with daily quiz.
- P0 Static GK topics through the normal syllabus/notes/practice flow.
- P1 Monthly PDF compilation generated by a script.

### 9.9 Job alerts

- P0 Job feed by category with filters (qualification, state, last date); each job links to the related exam hub.
- P0 Data in `content/jobs/jobs.json`, updated by a scheduled GitHub Action that fetches approved official-source feeds and opens a PR for human moderation. Always show the official link and last-verified date.
- P1 Eligibility checker, deadline reminders via web push.

### 9.10 Accounts and sync

- P0 Works fully without login (local data). Login (Google, email magic link) syncs progress, attempts, bookmarks and enables rank.
- P0 On first login, merge local data into the account (no data loss).
- P0 Profile page, language and notification preferences, delete-my-data button.

### 9.11 Community (P2)

Doubt threads, leaderboards beyond tests, AI doubt solver (needs Edge Function and API key; deferred).

### 9.12 Admin and content tooling

- P0 CLI scripts: `npm run content:validate`, `content:import` (Excel/CSV → JSON), `content:stats` (coverage per exam/topic).
- P0 Content review workflow using `status` field and a PR template for content.
- P1 Simple report-triage page (admin only) reading `reports`.

## 10. CBT engine specification (A3)

- Pure TypeScript module with no UI dependency; fully unit tested.
- Inputs: exam config, test definition, question set. Output: session state machine and final result object.
- State per question: `visited`, `answer`, `marked`, `time_spent`.
- Scoring: correct = +marks; wrong = -negative (only for single/multi types as configured); unattempted = 0; numerical answers use tolerance.
- Sectional timing: moving to the next section locks the previous one when the exam config says so.
- Persistence: session saved to IndexedDB every 5 seconds and on every answer change; on load, offer Resume.
- Time source: use monotonic client time; store `started_at` and server time check at submission for logged-in users.
- Result object must be deterministic and reproducible from the saved responses.
- Edge cases to test: refresh mid-test, timer expiry, section lock, language switch mid-test, empty submission, duplicate submit, offline submit (queue and sync later).

## 11. Non-functional requirements

| Area | Requirement |
| --- | --- |
| Performance | LCP under 2.5 s on 4G mid-range Android; JS per page under 200 KB gzip except test page; Lighthouse Performance 90+ on content pages |
| Reliability | No answer loss on refresh/crash; graceful offline behaviour |
| Accessibility | WCAG AA, keyboard-operable test interface, adjustable font size |
| SEO | Every exam, syllabus, topic, PYP and job page statically rendered with title, meta, canonical, sitemap, structured data |
| Security | HTTPS, strict RLS, no secrets in repo, input sanitisation for Markdown, rate-limited Edge Functions, dependency audit in CI |
| Privacy | Minimal data, clear consent for notifications, delete-account flow, privacy policy page, parental-consent notice for under-18 users (India DPDP Act) |
| Browser support | Last 2 versions of Chrome, Edge, Firefox, Safari; Android Chrome 3 years back |
| Observability | Client error logging to Supabase table (sampled), simple usage events (privacy-friendly) |

## 12. Testing and quality gates

- **Unit:** engine, scoring, validators (target 90%+ coverage on `src/engine`).
- **E2E (Playwright):** onboarding, practice session, complete a mock, resume after refresh, login merge, language toggle, job filter.
- **Content:** validator runs in CI; build fails on schema errors or missing translations.
- **A11y and performance:** axe and Lighthouse CI on key pages.
- **Security:** RLS test suite (user A cannot read user B), secret scanning, `npm audit`.
- **Merge rule:** CI green + A7 approval + PO approval for UX-visible changes.

## 13. Phased delivery plan

Each phase has: goal, tasks by agent, deliverables, acceptance criteria, exit gate.

### Phase 0: Foundation (week 1)

**Goal:** Empty but production-grade skeleton deployed.

- A1: Create `AGENTS.md`, `PROGRESS.md`, `DECISIONS.md`, issue and PR templates, branch rules (`main` protected, feature branches).
- A6: GitHub Actions for lint, typecheck, test, build, deploy to Pages; set Astro `base` for `/pariksha-prep`.
- A2: Astro + React + Tailwind setup, layout, header/footer, theme, i18n scaffold, PWA manifest.
- A5: Zod schemas for all content types, validator script, 1 tiny sample exam.
- A4: Supabase project setup instructions, first migration for `profiles` with RLS.
- A8: README, contributor guide, content guide v0.
- **Acceptance:** site live on Pages URL; CI green; Hindi/English toggle works; validator catches a deliberately broken sample.
- **Exit gate:** PO opens the live URL and approves.

### Phase 1: Exam hub and syllabus (weeks 2 to 3)

**Goal:** Users can browse categories, exams and syllabus.

- A5: Real `exam.json` and `syllabus.json` for 2 launch exams from official notifications, with source links.
- A2: Home, category, exam hub (overview, pattern, syllabus tree, tabs), breadcrumbs, SEO meta, sitemap.
- A2/A3: Syllabus progress tracking in local storage.
- A7: First e2e tests.
- **Acceptance:** every exam page statically generated; syllabus ticks persist after refresh; all facts show source and last-verified date.
- **Exit gate:** PO verifies exam facts against official notices.

### Phase 2: Notes and practice (weeks 4 to 6)

**Goal:** Learn and practise topic by topic.

- A5: Importers (Excel/CSV → JSON), sample of at least 300 reviewed questions and notes for 10 topics per exam.
- A2: Notes pages (KaTeX, print view, PDF build), practice UI (learning and exam mode), filters, bookmarks, report-error flow (stored locally until login).
- A3: Practice session logic and per-topic stats.
- A7: E2E for practice flow.
- **Acceptance:** a user can finish a 20-question topic practice with explanations; stats appear on dashboard; both languages render math correctly.
- **Exit gate:** PO reviews sample content quality.

### Phase 3: CBT mock engine (weeks 7 to 9)

**Goal:** Real exam-like mock test, fully working offline of the backend.

- A3: Engine per Section 10 with unit tests.
- A2: CBT interface, instructions page, palette, timers, submit flow, result and review pages, mistake notebook (local).
- A5: At least 2 full mocks, 4 sectional tests and 1 PYP per launch exam.
- A7: Crash/refresh/timer edge-case tests.
- **Acceptance:** scoring matches hand-calculated results for 10 fixture attempts; resume works; interface usable on a 360 px wide phone.
- **Exit gate:** PO takes a full mock end to end on phone and desktop.

### Phase 4: Accounts, sync and rank (weeks 10 to 12)

**Goal:** Optional login with cloud sync and leaderboard.

- A4: Full schema and RLS (Section 8), Google and magic-link auth, Edge Function to validate and store attempts, leaderboard view, keep-alive ping.
- A2: Login UI, profile, merge-local-to-cloud flow, rank/percentile on results, progress dashboard with topic-wise weakness charts.
- A8: Security review, privacy policy, delete-account flow.
- A7: RLS tests and login e2e.
- **Acceptance:** user A cannot access user B data; local data merges without loss; rank computed from real attempts only.
- **Exit gate:** PO and A8 sign off security checklist.

### Phase 5: Current affairs, job alerts and search (weeks 13 to 14)

**Goal:** Daily-return reasons and organic traffic.

- A5/A6: Current-affairs templates, daily quiz generation from content, scheduled job-alert fetcher that opens PRs for moderation.
- A2: Current affairs pages, daily quiz with streak, jobs feed with filters, Pagefind search, web push opt-in.
- A6: Telegram/FCM notification workflow.
- **Acceptance:** new job entry merged by PR appears on site and notifies subscribers; search returns relevant results in both languages.
- **Exit gate:** PO approves job-data moderation workflow.

### Phase 6: Personalisation and revision (weeks 15 to 17)

- A3: Diagnostic test, study-plan generator (rule-based), spaced-repetition scheduler, flashcards.
- A2: Planner UI, daily to-do, reminders, badges and streaks.
- A4: Tables `mistakes`, `streaks`, `progress` synced.
- **Acceptance:** plan adapts when user misses days; revision queue shows due items.
- **Exit gate:** PO tests a 7-day simulated plan.

### Phase 7: Hardening and public launch (weeks 18 to 19)

- A7: Full regression, load test of static pages, Lighthouse and axe fixes, cross-browser tests.
- A8: Final security and privacy review, terms page, content copyright checklist.
- A6: Monitoring, backup export script for Supabase data, uptime check.
- A1: Remaining bug triage and docs freeze.
- **Acceptance:** all P0 requirements met; zero critical/high bugs; Lighthouse targets reached.
- **Exit gate:** PO go-live approval.

### Phase 8: Post-launch (backlog)

Typing tests, more exams and languages, AI doubt solver (Edge Function), live scheduled mocks, educator contributions, payments/subscriptions with migration to Cloudflare Pages or Vercel, native apps.

## 14. Working agreement for agents

- **Branching:** `feat/<phase>-<task>`; squash merge to `main`; conventional commits.
- **Definition of Done:** code + tests + docs + PROGRESS tick + screenshots (UI) + CI green.
- **Code standards:** TypeScript strict, ESLint + Prettier, no `any` without a comment, components small and accessible, no inline secrets.
- **UX rules:** mobile-first, tap targets 44 px minimum, no content hidden behind login, never show fake statistics.
- **Content rules:** original questions or properly sourced PYPs; no copying from other test-series; every fact has a source and date.
- **Escalation:** blocked more than 30 minutes or conflicting PRD statements → write to `DECISIONS.md` and ask the PO.

## 15. Risks and mitigations

| Risk | Mitigation |
| --- | --- |
| Content is the bottleneck | Start with 2 exams; build importers early; reviewer workflow; AI may draft but a human must approve |
| Supabase free project pauses or hits limits | Keep-alive cron, compact response storage, static content, usage monitoring |
| Wrong answers/explanations hurt trust | Review status, user reports, fast-fix process, show last-updated on content |
| GitHub Pages terms for commercial use | Stay free in v1; plan migration before monetisation |
| Exam patterns change | Config-driven exams, `last_verified` dates, quarterly audit |
| Copyright issues | Original content, licence tracking per source, takedown process |
| Anti-cheat limits on static site | Treat mocks as practice; no high-stakes claims; ranks only among registered users |

## 16. Open decisions for the PO

1. Final repo name and GitHub username/organisation.
2. Two launch exams for deep content.
3. Who writes and reviews content (self, hired experts, volunteers).
4. Site brand name, logo and colours.
5. Whether Telegram/WhatsApp channel will be used for alerts.
6. Target launch date.

## 17. Starter prompts to paste into Antigravity

**Kickoff (A1):** Read `docs/PRD.md` fully. Create `AGENTS.md`, `docs/PROGRESS.md` and `docs/DECISIONS.md`. Break Phase 0 into issues with owners (A1 to A8) and acceptance criteria. Do not write feature code yet. Report back with the task list for my approval.

**Per phase:** Start Phase N from the PRD. Spawn the agents listed for that phase, assign tasks per the PRD, work only inside your owned folders, open PRs with tests and screenshots, update `PROGRESS.md`, and stop at the exit gate to request my sign-off.

**Content (A5):** Using only the official notification I provide, generate `exam.json` and `syllabus.json` matching the Zod schemas. Mark anything uncertain as `TODO-CONTENT` with the source needed. Do not invent data.
