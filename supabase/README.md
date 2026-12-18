# Pariksha Prep — Supabase Backend Setup

This directory contains the Supabase configuration, SQL migrations, and (in later phases) Edge Functions for **Pariksha Prep**.

> **Important Architecture Rule (`docs/PRD.md` Section 5):**  
> **Questions are NOT stored in the database.** All exam configs, syllabi, notes, tests, and questions ship as static JSON/Markdown under `content/`. Postgres stores **only user-specific data** (`profiles`, and in later phases `attempts`, `attempt_responses`, `practice_stats`, `bookmarks`, `mistakes`, `progress`, `reports`, `push_subscriptions`, `streaks`).

---

## 1. Free-Tier Project Setup & Constraints

Pariksha Prep is designed to run within the **Supabase Free Tier**:

- **Database storage:** 500 MB
- **Bandwidth / Egress:** 5 GB / month
- **Monthly Active Users (MAU):** 50,000
- **Auto-pause policy:** Free-tier Supabase projects pause after **1 week of inactivity**. A scheduled keep-alive ping (configured via GitHub Actions in Phase 4) is required in production to prevent unexpected pauses.

### Create the Remote Project

1. Sign in to [Supabase](https://supabase.com/) and create a new project named `pariksha-prep` (recommended region: **Mumbai (`ap-south-1`)** or closest to learners).
2. Store your database password securely in a password manager (never commit it to Git).
3. From **Project Settings → API**, copy only the Project URL and the **`anon` (public)** key.

---

## 2. Environment Variables & Secrets Policy

Only the following **public** environment variables may be exposed to the frontend build (Astro):

| Variable | Visibility | Where Used |
| --- | --- | --- |
| `PUBLIC_SUPABASE_URL` | Public (safe in frontend) | Astro client / browser Supabase client |
| `PUBLIC_SUPABASE_ANON_KEY` | Public (safe in frontend with RLS) | Astro client / browser Supabase client |

> **WARNING — NEVER expose `service_role` keys:**  
> - Never place `SUPABASE_SERVICE_ROLE_KEY`, database passwords, or OAuth client secrets in `.env` files committed to Git, frontend code, `PUBLIC_*` variables, or `supabase/config.toml`.  
> - Service-role keys bypass Row Level Security (RLS) completely and belong **exclusively** in GitHub Actions Secrets or Supabase Edge Function secrets.

For local frontend development, place `PUBLIC_SUPABASE_URL` and `PUBLIC_SUPABASE_ANON_KEY` in a git-ignored `.env` file at the repository root.

---

## 3. Authentication Configuration (v1)

Per `docs/PRD.md` Section 5 & Section 9.10:

- **Enabled in v1:**
  - **Email Magic Link** (Supabase Auth → Providers → Email: enable Email provider and Email OTP / Magic Link).
  - **Google OAuth** (Supabase Auth → Providers → Google: configure Client ID & Client Secret from Google Cloud Console; for local CLI use `SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID` and `SUPABASE_AUTH_EXTERNAL_GOOGLE_SECRET` in your local shell/env).
- **Explicitly Excluded in v1:**
  - **Phone OTP is disabled** in v1 to avoid SMS provider costs and stay strictly within the free tier.

### Allowed Redirect URLs

In **Authentication → URL Configuration**, set:

- **Site URL:** `https://satwinder777.github.io/pariksha-prep/`
- **Redirect URLs:**
  - `https://satwinder777.github.io/pariksha-prep/**`
  - `http://localhost:4321/pariksha-prep/**`

---

## 4. Database Migrations & Row Level Security (RLS)

Every table in `supabase/migrations/` **must** explicitly execute `ALTER TABLE ... ENABLE ROW LEVEL SECURITY;` and define strict user-scoped policies.

### Current Migrations

- `supabase/migrations/0001_init_profiles.sql`:
  - Creates `public.profiles` (`id` referencing `auth.users(id) ON DELETE CASCADE`, `name`, `state`, `category`, `qualification`, `language` restricted to `'en'` | `'hi'`, `target_exam_ids`, `target_date`, `created_at`, `updated_at`).
  - Adds `public.set_updated_at()` trigger to maintain `updated_at`.
  - Adds `public.handle_new_user()` trigger on `auth.users` (`ON CONFLICT (id) DO NOTHING`) while keeping client-side upserts supported.
  - Enables RLS and restricts `SELECT`, `INSERT`, and `UPDATE` to `authenticated` users where `auth.uid() = id`.

---

## 5. Applying Migrations with Supabase CLI

Install the [Supabase CLI](https://supabase.com/docs/guides/cli) (`brew install supabase/tap/supabase` on macOS, or via `npx supabase`).

### Local Development

```bash
# Start local Supabase stack (requires Docker)
supabase start

# Apply all migrations from scratch (clean reset)
supabase db reset

# Stop local stack when done
supabase stop
```

### Remote Project

```bash
# Authenticate CLI (interactive)
supabase login

# Link to your remote project (find <project-ref> in Project Settings -> General)
supabase link --project-ref <project-ref>

# Push local migrations to the remote Postgres database
supabase db push
```

### Creating Future Migrations (Phase 4+)

```bash
supabase migration new <migration_name>
```
