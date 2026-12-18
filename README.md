# Pariksha Prep

A free, open-source, bilingual (**English** and **Hindi**) competitive exam preparation platform for Indian aspirants.

Pariksha Prep brings the complete preparation journey into one fast, static-first web app: **Discover → Syllabus → Learn → Practice → Mock Test → Analyse → Revise → Apply**.

- **Live Site (GitHub Pages):** https://satwinder777.github.io/pariksha-prep/
- **Repository:** https://github.com/Satwinder777/pariksha-prep
- **Launch Exam Categories:** Bank, SSC, Railway, Teaching, Police/Defence, Engineering

---

## Core Principles

- **Free & open access:** Core exam info, notes, practice, and mock tests are never gated behind login or paywalls.
- **Bilingual from day one:** UI copy and content support both English (`en`) and Hindi (`hi`).
- **Local-first, cloud-optional:** Progress works offline in the browser; optional login (Google or Email Magic Link) syncs data and unlocks registered-user ranks.
- **Source-verified facts only:** All exam dates, eligibility, cut-offs, and job alerts require official sources and `last_verified` dates. No invented data or fake statistics.
- **Free-tier first:** Designed to run within GitHub Pages and Supabase Free Tier limits.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Framework | [Astro](https://astro.build/) (`output: 'static'`, `base: '/pariksha-prep'`) with [React](https://react.dev/) islands & strict TypeScript |
| Styling | [Tailwind CSS](https://tailwindcss.com/) v4 (mobile-first, light/dark theme) |
| Internationalization | JSON dictionaries (`src/i18n/en.json`, `src/i18n/hi.json`) + bilingual content fields |
| Content & Validation | Static Markdown & JSON under `content/`, validated at build time with Zod |
| Math & Search | KaTeX (math rendering, Phase 2+) & Pagefind (static search, Phase 5+) |
| Backend (Optional Sync) | [Supabase](https://supabase.com/) (Auth, Postgres with strict Row Level Security, Edge Functions; user data only — questions stay static) |
| Offline / PWA | Web App Manifest (`public/manifest.webmanifest`) & Service Worker (`public/sw.js`) |
| Testing & Quality | ESLint, Prettier, `tsc`, Vitest (unit & RLS checks), Playwright + `@axe-core/playwright` (E2E & WCAG AA accessibility) |
| Hosting & CI/CD | GitHub Pages deployed via GitHub Actions |

---

## Local Development Quickstart

### Prerequisites

- **Node.js 22 LTS** and **npm** (uses `package-lock.json`)
- Optional (for backend/auth testing): Docker + [Supabase CLI](https://supabase.com/docs/guides/cli)

### Setup

```bash
git clone https://github.com/Satwinder777/pariksha-prep.git
cd pariksha-prep
npm ci
npm run dev
```

The Astro dev server starts at `http://localhost:4321/pariksha-prep/` (matching `base: '/pariksha-prep'` in `astro.config.mjs`).

### Optional Supabase Environment Variables

If connecting to a Supabase project locally, create a git-ignored `.env` file at the repository root with **only** the public client variables:

```bash
PUBLIC_SUPABASE_URL=https://<your-project-ref>.supabase.co
PUBLIC_SUPABASE_ANON_KEY=<your-anon-public-key>
```

> Never put `SUPABASE_SERVICE_ROLE_KEY`, database passwords, or OAuth secrets in `.env` or frontend code. See [SECURITY.md](SECURITY.md) and [supabase/README.md](supabase/README.md).

---

## NPM Scripts

### Active Scripts (`package.json`)

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Astro local development server |
| `npm run build` | Build the static production site into `dist/` |
| `npm run preview` | Preview the built `dist/` site locally |
| `npm run lint` | Run ESLint across the repository |
| `npm run format` | Format files with Prettier |
| `npm run format:check` | Check formatting without modifying files |
| `npm run typecheck` | Run strict TypeScript typechecking (`tsc --noEmit`) |
| `npm run content:validate` | Validate `content/` JSON/Markdown against Zod schemas (`scripts/content-validate.ts`, `P0-04`) |
| `npm run content:stats` | Print content coverage counts per exam and topic (`scripts/content-stats.ts`, `P0-04`) |

### Phase 0 Test Scripts (Added by Sibling Task `P0-07`)

| Command | Description |
| --- | --- |
| `npm test` | Run Vitest unit tests and SQL RLS migration checks (`P0-07`) |
| `npm run test:e2e` | Run Playwright E2E and `@axe-core/playwright` accessibility checks (`P0-07`) |

---

## Repository Layout

Aligned with [`docs/PRD.md`](docs/PRD.md) Section 6:

```text
pariksha-prep/
├── AGENTS.md                 # Engineering & multi-agent ownership rules
├── README.md                 # Project overview, setup, and scripts
├── SECURITY.md               # Secret handling, RLS mandate, DPDP privacy baseline
├── astro.config.mjs          # Astro static config (site + /pariksha-prep base)
├── package.json              # Workspace scripts and dependencies
├── tsconfig.json             # Strict TypeScript configuration
├── docs/
│   ├── PRD.md                # Product Requirements Document (single source of truth)
│   ├── PROGRESS.md           # Phase & task checklist
│   ├── DECISIONS.md          # Architectural decisions and open PO items
│   ├── CONTRIBUTING.md       # Contributor, branching, and PR workflow
│   └── CONTENT_GUIDE.md      # Bilingual content schemas & authoring rules
├── content/                  # Static exam, syllabus, question, test, note, CA & job files (P0-04+)
│   ├── exams/<exam-id>/      # exam.json, syllabus.json
│   ├── questions/<exam-id>/  # <topic-id>.json
│   ├── tests/<exam-id>/      # <test-id>.json
│   ├── notes/<exam-id>/      # <topic-id>.<lang>.md
│   ├── current-affairs/      # YYYY/MM/DD.json
│   └── jobs/                 # jobs.json
├── scripts/                  # Content validators, importers, stats, search & feed scripts (P0-04+)
├── public/                   # Static PWA assets (manifest.webmanifest, sw.js, icons/)
├── src/
│   ├── components/           # Astro layouts/partials and interactive React islands
│   ├── engine/               # Pure TypeScript CBT & practice engine
│   ├── i18n/                 # UI translation dictionaries (en.json, hi.json)
│   ├── lib/                  # Client helpers (i18n, theme)
│   ├── pages/                # Astro static routes
│   ├── styles/               # Tailwind CSS global styles
│   └── types/                # Shared domain TypeScript interfaces
├── supabase/
│   ├── README.md             # Free-tier setup & auth configuration
│   ├── config.toml           # Local Supabase CLI config
│   └── migrations/           # Postgres migrations with mandatory RLS
├── tests/                    # Vitest unit tests & broken content fixtures (P0-07+)
├── e2e/                      # Playwright E2E & accessibility suites (P0-07+)
└── .github/
    ├── ISSUE_TEMPLATE/       # Task, Bug, Content, and Interface-Change templates
    ├── PULL_REQUEST_TEMPLATE.md
    └── workflows/            # CI checks & GitHub Pages deployment (P0-06+)
```

---

## Documentation Index

- [`docs/PRD.md`](docs/PRD.md) — Product specification and phased roadmap (single source of truth)
- [`AGENTS.md`](AGENTS.md) — Agent roles, folder ownership, and engineering standards
- [`docs/CONTRIBUTING.md`](docs/CONTRIBUTING.md) — Branching, PR checklist, and verification steps
- [`docs/CONTENT_GUIDE.md`](docs/CONTENT_GUIDE.md) — Content authoring rules, bilingual requirements, and validation
- [`SECURITY.md`](SECURITY.md) — Security policy, RLS requirements, and vulnerability reporting
- [`supabase/README.md`](supabase/README.md) — Supabase free-tier setup and migration guide
