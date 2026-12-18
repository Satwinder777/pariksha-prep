# Architectural & Product Decisions (`DECISIONS.md`)

This log records all assumptions, architectural choices, and open questions per [`docs/PRD.md`](PRD.md) Section 0.6 and Section 16.

---

## Decisions Log

### DEC-001 — Repository & GitHub Pages Deployment Path
- **Date:** 2026-12-18
- **Status:** Accepted (from PO kickoff)
- **Context:** PRD Section 16 #1 left the final repo name and GitHub username open; PRD Section 5 & 13 reference `/pariksha-prep`.
- **Decision:**
  - GitHub repository: `https://github.com/Satwinder777/pariksha-prep.git` (`Satwinder777/pariksha-prep`)
  - Astro `site`: `https://satwinder777.github.io`
  - Astro `base`: `/pariksha-prep`
- **Consequences:** All internal links, PWA manifest paths, service worker scope, Playwright tests, and Pagefind index paths must respect the `/pariksha-prep` base path.

### DEC-002 — Folder Ownership Clarification for Unlisted PRD Paths
- **Date:** 2026-12-18
- **Status:** Proposed (A1 assumption for PO confirmation)
- **Context:** PRD Section 4 assigns primary folders (`docs/`, `src/components`, `src/pages`, `src/styles`, `src/engine/`, `supabase/`, `content/`, `scripts/`, `.github/workflows`, `tests/`, `e2e/`), while Section 6 also includes `src/lib/`, `src/i18n/`, `src/types/`, `README.md`, `.github/` templates, and `public/`.
- **Decision:**
  - **A1:** `AGENTS.md`, `docs/PROGRESS.md`, `docs/DECISIONS.md`, `.github/ISSUE_TEMPLATE/`, `.github/PULL_REQUEST_TEMPLATE.md`
  - **A2:** `src/components/`, `src/pages/`, `src/styles/`, `src/i18n/`, `src/lib/`, `public/`, `astro.config.*`
  - **A3:** `src/engine/`, `src/types/`
  - **A4:** `supabase/`
  - **A5:** `content/`, `scripts/`
  - **A6:** `.github/workflows/`
  - **A7:** `tests/`, `e2e/`, `vitest.config.*`, `playwright.config.*`
  - **A8:** `README.md`, `SECURITY.md`, `docs/CONTRIBUTING.md`, `docs/CONTENT_GUIDE.md`, `docs/ARCHITECTURE.md`, `docs/PRIVACY.md`
- **Consequences:** Zero overlapping folder ownership across A1–A8.

### DEC-003 — Runtime & Package Manager Standard
- **Date:** 2026-12-18
- **Status:** Proposed (A1 assumption)
- **Context:** PRD Section 9.12 specifies `npm run content:validate` and Section 12 specifies `npm audit`.
- **Decision:** Standardize on Node.js 22 LTS and `npm` (with committed `package-lock.json`) for local dev and GitHub Actions CI.
- **Consequences:** All scripts in `package.json` and `.github/workflows/` use `npm ci` / `npm run ...`.

### DEC-004 — Phase 0 Sample Content Isolation
- **Date:** 2026-12-18
- **Status:** Proposed (A1 assumption)
- **Context:** PRD Section 0.4 forbids inventing exam data, while Phase 0 requires A5 to create "1 tiny sample exam" and A7/validator to verify catching a "deliberately broken sample".
- **Decision:** Use a clearly labeled synthetic fixture ID (`sample-exam`) in `content/` marked as non-production sample data, never claiming real exam facts. Broken test fixtures live in `tests/fixtures/` (not production `content/`) so production builds stay clean while CI explicitly runs the validator against broken fixtures.
- **Consequences:** Satisfies both Phase 0 validator testing and PRD Section 0.4 ("never invent exam data").

### DEC-005 — Shared Root Config Ownership & Phase 0 Branch Naming
- **Date:** 2026-12-18
- **Status:** Accepted (per PO Phase 0 approval)
- **Context:** Root project files (`package.json`, `package-lock.json`, `.gitignore`, `tsconfig.json`, ESLint/Prettier configs) are shared by A2, A3, A5, A6, and A7. PO also specified `feat/phase0-<task>` branch naming.
- **Decision:**
  - Feature branch naming for Phase 0 uses `feat/phase0-<task>`. Never push directly to `main`.
  - `.gitignore` is initialized by A1 (`feat/phase0-governance`).
  - `tsconfig.json` strict baseline is owned by A3 (`src/types/`, `src/engine/`).
  - `package.json`, `package-lock.json`, ESLint, and Prettier configs are scaffolded by A2 and extended minimally by A5 (`content:*` scripts, `zod`, `tsx`) and A7 (`test*` scripts, `vitest`, `playwright`, `@axe-core/playwright`).
- **Consequences:** Prevents merge conflicts and keeps all checks runnable from root npm scripts.

---

## Open Decisions Pending PO Input (PRD Section 16)

| ID | Topic | Needed By | Notes / Current Status |
| --- | --- | --- | --- |
| **OPEN-01** | Two launch exams for deep content + official notification PDFs/URLs | Before Phase 1 | PRD suggests IBPS PO Prelims & SSC CGL Tier 1; awaiting PO confirmation & official notifications for A5. |
| **OPEN-02** | Content authors & reviewers | Before Phase 2 | Who writes and reviews questions/notes (`author` / `reviewer` IDs). |
| **OPEN-03** | Site brand name, logo & color palette | Phase 0 / Phase 1 | Phase 0 can use clean default Tailwind palette + "Pariksha Prep" placeholder if not finalized yet. |
| **OPEN-04** | Telegram / WhatsApp alerts channel | Before Phase 5 | Whether Telegram/WhatsApp will be used for job/CA alerts. |
| **OPEN-05** | Target launch date | Planning | Needed for milestone dates in `PROGRESS.md`. |
| **OPEN-06** | GitHub CLI / remote push & branch protection setup | Phase 0 (`P0-01` / `P0-06`) | Local `git` repo is not yet initialized and `gh` CLI is currently unauthenticated; PO confirmation needed on how PRs/branch protection should be applied on `Satwinder777/pariksha-prep`. |
