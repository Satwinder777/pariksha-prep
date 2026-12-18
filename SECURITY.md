# Security & Privacy Policy

This document defines the mandatory security, database isolation, secret management, and privacy standards for **Pariksha Prep** (per [`docs/PRD.md`](docs/PRD.md) Sections 0.5, 8, and 11, and [`AGENTS.md`](AGENTS.md)).

---

## 1. Secret Handling Policy

- **Never commit secrets:** API tokens, database passwords, OAuth client secrets, signing keys, and `SUPABASE_SERVICE_ROLE_KEY` must **never** be committed to Git, hardcoded in source files, or placed in `supabase/config.toml`.
- **Frontend public variables only:** Only the following public variables may be exposed to the Astro static build or browser client:
  - `PUBLIC_SUPABASE_URL`
  - `PUBLIC_SUPABASE_ANON_KEY`
- **Service-role keys are privileged:** `SUPABASE_SERVICE_ROLE_KEY` bypasses Postgres Row Level Security (RLS) completely. It is permitted **exclusively** in GitHub Actions Secrets or Supabase Edge Function secrets — never in client bundles, `PUBLIC_*` variables, or tracked `.env` files.
- **Local `.env` files:** Keep local `.env` files git-ignored (`.gitignore`). Use environment variable substitution (`env(...)`) in `supabase/config.toml` for local OAuth secrets (such as `SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID` and `SUPABASE_AUTH_EXTERNAL_GOOGLE_SECRET`).

---

## 2. Database & Authentication Security (Supabase)

- **Static content separation:** Exam configurations, syllabi, notes, tests, and questions are **never stored in Postgres**. They ship as static JSON/Markdown under `content/`. Postgres stores user-specific state only.
- **Mandatory Row Level Security (RLS):**
  - Every table created in `supabase/migrations/` **must** explicitly execute:
    ```sql
    ALTER TABLE public.<table_name> ENABLE ROW LEVEL SECURITY;
    ```
  - No table may allow unauthenticated or cross-user writes (`public-write` is prohibited).
  - User-owned tables must restrict `SELECT`, `INSERT`, `UPDATE` (and `DELETE` where applicable) to the `authenticated` role scoped via `auth.uid() = id` or `auth.uid() = user_id` (see [`supabase/migrations/0001_init_profiles.sql`](supabase/migrations/0001_init_profiles.sql)).
  - `reports` (error reports) must be insert-only for learners; `leaderboard_view` (Phase 4) exposes only opt-in display name and score.
  - `SECURITY DEFINER` trigger functions (such as `public.handle_new_user()`) must pin `SET search_path = ''` and use schema-qualified references.
- **Authentication scope (v1):**
  - Enabled: Google OAuth and Email Magic Link.
  - Disabled: Anonymous sign-ins (`enable_anonymous_sign_ins = false` in [`supabase/config.toml`](supabase/config.toml)) and Phone OTP (excluded in v1).
- **Automated RLS enforcement:**
  - Every PR must pass the static SQL migration check verifying that every table in `supabase/migrations/` enables RLS.
  - Phase 4 adds runtime RLS isolation tests confirming User A cannot read or mutate User B's rows.
  - Weakening RLS policies or bypassing security gates is strictly prohibited.

---

## 3. Application Security Controls

- **Markdown & HTML sanitization:** Any Markdown content (such as `notes/` or question/explanation text) or user-supplied text rendered into the DOM **must** be sanitized with a strict HTML sanitizer before injection (disallowing raw `<script>`, event-handler attributes, and unsafe URL schemes such as `javascript:`). KaTeX output must also use safe rendering options without trusting arbitrary HTML.
- **Edge Function rate limiting:** Server-side Supabase Edge Functions (introduced in Phase 4+ for attempt validation, sync, and future endpoints) must enforce authentication checks, strict input validation, and rate limiting.
- **Static hosting & HTTPS:** Production deploys exclusively over HTTPS via GitHub Pages (`https://satwinder777.github.io/pariksha-prep/`).
- **Automated CI checks:**
  - `npm audit --audit-level=high` monitors dependency vulnerabilities.
  - Secret-pattern scanning checks PRs and commits for accidental key/token leaks.
  - Strict TypeScript (`strict: true`), ESLint (`eslint-plugin-jsx-a11y`), and content Zod validation run in CI.

---

## 4. Privacy Baseline (India DPDP Act)

Pariksha Prep follows the data minimization and user-rights baseline aligned with India's **Digital Personal Data Protection (DPDP) Act** (`docs/PRD.md` Section 11):

- **Minimal data collection:** Learners can browse exams, read notes, practice MCQs, and take full CBT mock tests **without creating an account**. When signed in, only essential profile and study-sync records are stored.
- **No fake metrics or dark patterns:** Never fabricate user counts, ranks, or scores; leaderboards and percentiles are computed only from real registered attempts and opt-in display names.
- **Explicit notification consent:** Web Push / Firebase Cloud Messaging notifications require explicit user opt-in and can be disabled at any time.
- **Right to erasure (Delete-Account Flow):**
  - `public.profiles` uses `REFERENCES auth.users(id) ON DELETE CASCADE` so deleting an auth user cascades across user-owned data.
  - A user-facing **"Delete my data / account"** flow is required in the Profile UI (Phase 4) along with the dedicated privacy policy page (`docs/PRIVACY.md`).
- **Under-18 parental-consent notice:** The privacy policy and sign-up flow must include an explicit parental/guardian consent notice for learners under 18 years of age.

---

## 5. Reporting a Security Vulnerability

**Please do not open a public GitHub issue for security vulnerabilities.**

If you discover a security issue, RLS bypass, XSS vector, or exposed credential:

1. Report it privately using **GitHub Security Advisories** on the repository:
   `https://github.com/Satwinder777/pariksha-prep/security/advisories/new`
2. Include:
   - Affected file, route, or SQL migration
   - Steps to reproduce or proof of concept
   - Potential impact (e.g., cross-user data access, XSS, secret exposure)
3. Allow reasonable time for triage and a fix before any public disclosure.
