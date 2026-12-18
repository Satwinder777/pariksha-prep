# AGENTS.md — Pariksha Prep Engineering & Agent Rules

> Single source of truth: [`docs/PRD.md`](docs/PRD.md).  
> If code and `docs/PRD.md` ever disagree, **stop and ask the Product Owner (PO)**.

---

## 0. Non-Negotiable Core Rules (PRD Section 0)

1. **PRD is truth:** `docs/PRD.md` is the single source of truth. Do not silently diverge from it.
2. **One phase at a time:** Work one phase at a time (PRD Section 13). **Do not start Phase N+1 until the Phase N exit gate is signed off by the PO.**
3. **Definition of Done per task:** Working code + tests + short docs update + checklist tick in `docs/PROGRESS.md` + screenshots (for UI changes) + CI green.
4. **Never invent exam data:** Never invent exam dates, eligibility, cut-offs, syllabus topics, or questions. Use only official notifications/sources provided by the PO in `content/`, or mark uncertain items as `TODO-CONTENT` with the exact source needed.
5. **Never commit secrets:** Only the Supabase **anon** key may appear in frontend config. Service-role keys and tokens belong exclusively in GitHub Actions secrets or Supabase Edge Functions.
6. **Resolve ambiguity transparently:** If a minor implementation detail is ambiguous, record the assumption in `docs/DECISIONS.md` and proceed. If blocked for > 30 minutes or facing conflicting PRD requirements, record it in `docs/DECISIONS.md` and escalate to the PO.
7. **Free-tier first:** Everything must remain within free-tier limits (GitHub Pages static output with `base: '/pariksha-prep'`, Supabase free tier, static JSON questions, no phone OTP in v1).

---

## 1. Agent Roles, Folder Ownership & Boundaries

Each agent works **only inside its owned folders** to prevent merge conflicts and preserve clean architecture.

| Agent | Role | Owned Paths | Must NOT |
| --- | --- | --- | --- |
| **A1** | Architect / Planner | `AGENTS.md`, `docs/PROGRESS.md`, `docs/DECISIONS.md`, `.github/ISSUE_TEMPLATE/`, `.github/PULL_REQUEST_TEMPLATE.md` | Write feature code |
| **A2** | Frontend (UI) | `src/components/`, `src/pages/`, `src/styles/`, `src/i18n/`, `src/lib/`, `public/`, `astro.config.*` | Touch DB schema or migrations |
| **A3** | CBT / Practice Engine | `src/engine/`, `src/types/` | Hardcode exam-specific rules |
| **A4** | Backend / Data | `supabase/` (`migrations/`, `functions/`, `seed/`, `config.toml`, `README.md`) | Store questions in the database |
| **A5** | Content Pipeline | `content/`, `scripts/` | Invent facts, dates, or exam data |
| **A6** | Automation / DevOps | `.github/workflows/` | Change application logic |
| **A7** | QA / Test | `tests/`, `e2e/`, `vitest.config.*`, `playwright.config.*` | Fix application features silently (report bugs or coordinate with owner) |
| **A8** | Docs / Security | `README.md`, `SECURITY.md`, `docs/CONTRIBUTING.md`, `docs/CONTENT_GUIDE.md`, `docs/ARCHITECTURE.md`, `docs/PRIVACY.md` | Weaken Supabase RLS or security gates |

---

## 2. Interfaces & Handoff Protocol

- **Cross-agent contracts:**
  - Content schemas: Zod schemas in `scripts/` (owned by **A5**)
  - Domain TypeScript types: `src/types/` (owned by **A3**)
  - Database schema & policies: SQL migrations in `supabase/migrations/` (owned by **A4**)
- **Changing an interface:** Open an issue tagged `interface-change` and obtain **A1** approval before modifying a shared contract.
- **Communication:** Coordinate via GitHub issues, PR descriptions, and `docs/PROGRESS.md`.

---

## 3. Git, Branching & PR Conventions

- **Default branch:** `main` (protected; no direct pushes).
- **Feature branches:** `feat/<phase>-<task>` (e.g., `feat/p0-astro-scaffold`, `feat/p1-exam-hub`). Use `fix/`, `docs/`, `chore/`, `ci/`, or `test/` prefixes when appropriate.
- **Commits:** Conventional Commits (`feat:`, `fix:`, `docs:`, `chore:`, `ci:`, `test:`).
- **Merging:** Squash merge to `main` after:
  1. CI is green (lint, typecheck, content validation, unit tests, e2e tests, build, security/audit checks).
  2. **A7** QA review passes.
  3. **PO** approves any UX-visible changes.
- **PR checklist (required on every PR):**
  - Clear description and linked issue/task ID
  - Test evidence (commands run + results)
  - Screenshots (desktop + 360 px mobile) for UI changes
  - `docs/PROGRESS.md` updated

---

## 4. Technical & Quality Standards

- **TypeScript:** Strict mode (`strict: true`). No `any` without an inline comment explaining why it is unavoidable.
- **Formatting & Linting:** ESLint + Prettier enforced in CI.
- **Architecture & UI:**
  - Astro static build (`output: 'static'`, `base: '/pariksha-prep'`) with React islands only where interactivity is required.
  - Tailwind CSS, mobile-first, light/dark theme support.
  - Bilingual (`en` and `hi`) from day one via JSON dictionaries in `src/i18n/` and bilingual content fields.
  - Minimum 44 px tap targets; WCAG AA accessibility (`axe` tested); KaTeX for math; Pagefind for static search.
  - No content gated behind login; never display fake statistics, ranks, or counts.
- **Testing targets:**
  - Unit tests (`Vitest`): 90%+ coverage on `src/engine/`.
  - E2E tests (`Playwright`): critical user journeys across mobile (360 px) and desktop.
  - Security tests: every Postgres table in `supabase/migrations/` must enable RLS; user A cannot read/write user B rows; zero secrets in repo.
- **Content standards:**
  - Lowercase `kebab-case` for all IDs.
  - Original questions or properly attributed PYPs only; never copy from third-party test series.
  - Every factual exam claim must include `source_url` / source and `last_verified` date.
  - Production builds must reject `status: draft` content and missing translations (unless explicitly `lang_only`).
  - Uncertain fields must be marked `TODO-CONTENT` with the required official source noted.

---

## 5. Per-Phase Execution Loop

For every phase `N`:
1. **Kickoff:** A1 breaks Phase `N` into issues with owners (`A1`–`A8`) and acceptance criteria.
2. **Execute:** Spawn only the agents needed for Phase `N`; each agent works strictly inside its owned folders on `feat/p<N>-<task>` branches.
3. **Verify:** Open PRs with tests and screenshots; A7 validates; update `docs/PROGRESS.md`.
4. **Exit Gate:** Stop at the Phase `N` exit gate and request PO sign-off before starting Phase `N+1`.
