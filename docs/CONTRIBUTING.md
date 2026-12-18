# Contributing to Pariksha Prep

Thank you for contributing to **Pariksha Prep**. Before making changes, read [`docs/PRD.md`](PRD.md) (the single source of truth) and [`AGENTS.md`](../AGENTS.md).

---

## 1. Non-Negotiable Ground Rules

1. **PRD is truth:** If code and [`docs/PRD.md`](PRD.md) disagree, stop and ask the Product Owner (PO).
2. **One phase at a time:** Do not start Phase `N+1` until the Phase `N` exit gate in [`docs/PROGRESS.md`](PROGRESS.md) is signed off by the PO.
3. **Never invent exam data:** Never fabricate exam dates, eligibility rules, cut-offs, vacancies, syllabus topics, or questions. Use official notifications or mark uncertain fields `TODO-CONTENT` with the required source (see [`docs/CONTENT_GUIDE.md`](CONTENT_GUIDE.md)).
4. **Never commit secrets:** Only `PUBLIC_SUPABASE_URL` and `PUBLIC_SUPABASE_ANON_KEY` may appear in frontend config. See [`SECURITY.md`](../SECURITY.md).
5. **Log assumptions & blockers:** Record minor implementation assumptions in [`docs/DECISIONS.md`](DECISIONS.md). If blocked for > 30 minutes or facing conflicting PRD rules, record the issue in [`docs/DECISIONS.md`](DECISIONS.md) and escalate to the PO.

---

## 2. Agent Roles & Folder Ownership

To avoid merge conflicts and keep architecture clean, contributors and Antigravity agents work **strictly inside their owned folders** (per [`AGENTS.md`](../AGENTS.md) Section 1 and [`DECISIONS.md`](DECISIONS.md) `DEC-002` / `DEC-005`):

| Agent | Role | Owned Paths | Must NOT |
| --- | --- | --- | --- |
| **A1** | Architect / Planner | `AGENTS.md`, `docs/PROGRESS.md`, `docs/DECISIONS.md`, `.github/ISSUE_TEMPLATE/`, `.github/PULL_REQUEST_TEMPLATE.md` | Write feature code |
| **A2** | Frontend (UI) | `src/components/`, `src/pages/`, `src/styles/`, `src/i18n/`, `src/lib/`, `public/`, `astro.config.*` | Touch DB schema or migrations |
| **A3** | CBT / Practice Engine | `src/engine/`, `src/types/` | Hardcode exam-specific rules |
| **A4** | Backend / Data | `supabase/` (`migrations/`, `functions/`, `seed/`, `config.toml`, `README.md`) | Store questions in the database |
| **A5** | Content Pipeline | `content/`, `scripts/` | Invent facts, dates, or exam data |
| **A6** | Automation / DevOps | `.github/workflows/` | Change application logic |
| **A7** | QA / Test | `tests/`, `e2e/`, `vitest.config.*`, `playwright.config.*` | Fix application features silently |
| **A8** | Docs / Security | `README.md`, `SECURITY.md`, `docs/CONTRIBUTING.md`, `docs/CONTENT_GUIDE.md`, `docs/ARCHITECTURE.md`, `docs/PRIVACY.md` | Weaken Supabase RLS or security gates |

> **Shared Root Configs (`DEC-005`):** `package.json`, `package-lock.json`, ESLint, and Prettier configs are scaffolded by **A2** and extended minimally by **A5** (`content:*` scripts, Zod/TS runner) and **A7** (`test*` scripts, Vitest/Playwright). `tsconfig.json` strict baseline is owned by **A3**.

---

## 3. Shared Contracts & `interface-change` Rule

Cross-agent contracts live in three places:

1. **Content Zod schemas:** `scripts/` (owned by **A5**)
2. **Domain TypeScript types:** `src/types/` (owned by **A3**)
3. **Database schema & RLS policies:** `supabase/migrations/` (owned by **A4**)

**Rule:** Never modify a shared contract ad hoc. Open an issue using [`.github/ISSUE_TEMPLATE/interface-change.md`](../.github/ISSUE_TEMPLATE/interface-change.md) (label: `interface-change`), list impacted agents, and obtain **A1** approval before changing the contract.

---

## 4. Branching, Commits & PR Workflow

### Branching

- `main` is protected — **no direct pushes to `main`**.
- Create a feature branch per task:
  - `feat/phase0-<task>` (Phase 0 convention per `DEC-005`) or `feat/phase<N>-<task>` / `feat/<phase>-<task>`
  - Use `fix/`, `docs/`, `chore/`, `ci/`, or `test/` prefixes where appropriate.
- Changes are integrated via **squash merge** to `main`.

### Conventional Commits

Follow [Conventional Commits](https://www.conventionalcommits.org/):

- `feat:` — new feature or capability
- `fix:` — bug fix
- `docs:` — documentation-only changes
- `chore:` — tooling, dependencies, governance
- `ci:` — GitHub Actions workflows and automation
- `test:` — unit, integration, RLS, or E2E tests

### PR Checklist (Required on Every PR)

Follow [`.github/PULL_REQUEST_TEMPLATE.md`](../.github/PULL_REQUEST_TEMPLATE.md):

- [ ] Clear description, linked issue/task ID (e.g., `P0-08`), and verified owned paths
- [ ] **Test evidence:** exact commands run and observed output
- [ ] **Screenshots (required for UI changes):** desktop and **360 px mobile** views
- [ ] [`docs/PROGRESS.md`](PROGRESS.md) checklist ticked
- [ ] CI green (lint, format, typecheck, content validation, unit/RLS tests, build, E2E, `npm audit`, secret scan)
- [ ] **A7** QA review passes; **PO** approves any UX-visible changes

### Definition of Done

A task is done only when all of the following are complete:

1. Working code (or docs/content) strictly within owned paths
2. Passing unit/E2E/validation tests (`src/engine/` targets 90%+ Vitest coverage)
3. Short documentation update where relevant
4. Checklist tick in [`docs/PROGRESS.md`](PROGRESS.md)
5. Desktop + 360 px mobile screenshots (for UI changes)
6. Green CI pipeline

---

## 5. Local Verification Before Opening a PR

Run these checks locally before pushing your branch:

```bash
# 1. Lint & formatting
npm run lint
npm run format:check

# 2. Strict TypeScript check
npm run typecheck

# 3. Static production build (verifies /pariksha-prep base path)
npm run build
```

Once Phase 0 sibling tasks `P0-04` and `P0-07` are merged, also run:

```bash
# 4. Content schema & bilingual completeness validation
npm run content:validate

# 5. Unit tests & SQL RLS migration check
npm test

# 6. Playwright E2E & WCAG AA accessibility checks
npm run test:e2e
```

---

## 6. Code, UI & Accessibility Standards

- **TypeScript:** `strict: true` and `noUncheckedIndexedAccess: true`. Never use `any` without an inline comment explaining why it is unavoidable.
- **Astro + React:** Keep pages static (`output: 'static'`, `base: '/pariksha-prep'`). Use React islands only where client interactivity is required.
- **Mobile-first & Accessible:** Minimum **44 px** tap targets, keyboard-operable flows, light/dark theme support, WCAG AA compliance (`@axe-core/playwright`), zero horizontal overflow at 360 px width.
- **Bilingual (`en` & `hi`):** Add all UI strings to both `src/i18n/en.json` and `src/i18n/hi.json`.
- **Honest UX:** Never gate content behind login and never display fake user counts, ranks, or statistics.
