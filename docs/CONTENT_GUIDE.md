# Content Authoring Guide (v0)

This guide defines the structure, editorial rules, and validation workflow for all static exam content in **Pariksha Prep** (per [`docs/PRD.md`](PRD.md) Sections 0.4, 6, 7, and 9.12).

> **Core Architecture Rule:** All exams, syllabi, questions, mock tests, notes, current affairs, and job alerts live as static JSON/Markdown files in `content/` — **never** in Postgres.

---

## 1. Content Directory Layout

Per [`docs/PRD.md`](PRD.md) Section 6:

```text
content/
├── exams/
│   └── <exam-id>/
│       ├── exam.json                 # Exam stages, sections, marking, eligibility, important_links
│       └── syllabus.json             # Subject -> Chapter -> Topic tree with stable topic_id
├── questions/
│   └── <exam-id>/
│       └── <topic-id>.json           # Array of Question items for the topic
├── tests/
│   └── <exam-id>/
│       └── <test-id>.json            # Full, sectional, topic, PYP, or custom test definitions
├── notes/
│   └── <exam-id>/
│       └── <topic-id>.<lang>.md      # Bilingual Markdown notes (en / hi) with KaTeX math
├── current-affairs/
│   └── YYYY/MM/DD.json               # Daily bilingual current affairs items
└── jobs/
    └── jobs.json                     # Verified job alerts linked to exam hubs
```

> **Phase 0 Note (`DEC-004`):** During Phase 0, `content/` contains only a clearly marked synthetic fixture (`sample-exam`) for validator testing, while deliberately broken fixtures for negative unit tests live in `tests/fixtures/`. Real exam configurations begin in Phase 1 using official PO-supplied notifications.

---

## 2. Authoring Rules

### 2.1 Identifier Convention (`kebab-case`)

- **All IDs must be lowercase `kebab-case`** (`^[a-z0-9]+(?:-[a-z0-9]+)*$`), including:
  - `exam.id` (e.g., `ibps-po`, `ssc-cgl`)
  - `stage.id`, `section.id` (e.g., `prelims`, `quantitative-aptitude`)
  - `topic_id` (e.g., `quant-percentage`)
  - `question.id` (e.g., `q-ibps-po-qa-0001`), option `id` (e.g., `a`, `b`, `c`, `d`)
  - `test.id` (e.g., `ibps-po-prelims-mock-01`)
  - `author` and `reviewer` IDs
- All IDs must be globally unique within their scope (`exam`, `topic`, `question`, `test`).

### 2.2 Bilingual Requirement (`en` & `hi`)

- Pariksha Prep is **bilingual from day one**.
- Every user-facing text field (`name`, `title`, `text`, `options[].text`, `explanation`, `eligibility`, `important_links[].label`, `notes`) must provide **both** `en` and `hi` translations.
- **Exception (`lang_only`):** A question may omit one language **only** when `lang_only: "en"` or `lang_only: "hi"` is explicitly set (for example, an English Reading Comprehension passage or Hindi grammar question that cannot meaningfully be translated).
- Production builds fail if a required `en` or `hi` string is missing or empty.

### 2.3 Official Sources & `last_verified` Dates

- Every factual exam claim — eligibility (age, qualification, fee, vacancies), important dates, syllabus updates, official links, and job alerts — **must** include:
  - `source_url`: canonical URL to the official notification, board website, or gazette
  - `last_verified`: ISO 8601 date (`YYYY-MM-DD`) when the claim was verified against that official source
- See `SourceReference` in [`src/types/common.ts`](../src/types/common.ts).

### 2.4 Never Invent Data — `TODO-CONTENT` Convention

Per [`docs/PRD.md`](PRD.md) Section 0.4:

- **Never invent** exam dates, age limits, fees, vacancies, cut-offs, syllabus topics, or PYP details.
- When an official figure or date has not yet been announced or confirmed from an official notification, mark the field with **`TODO-CONTENT`** and note the exact official source needed (e.g., `"TODO-CONTENT: Awaiting IBPS PO 2026 official notification PDF"`).
- When proposing content via GitHub issues, use [`.github/ISSUE_TEMPLATE/content.md`](../.github/ISSUE_TEMPLATE/content.md).

### 2.5 Copyright & Question Provenance (`original` vs `pyp`)

- Every question must specify `source`:
  - `original`: Newly authored original question and original explanation.
  - `pyp`: Previous Year Paper question, accompanied by `year` (e.g., `2023`) and `shift` where applicable.
- **Strictly prohibited:** Never copy, scrape, or paraphrase questions, options, explanations, or notes from third-party test series, coaching platforms, or copyrighted books.

### 2.6 Editorial Status Lifecycle

All questions (and optional exam/syllabus/test configs) track `status`:

1. `draft` — Work in progress by `author`. **Rejected by production builds.**
2. `reviewed` — Verified for factual accuracy, answer correctness, explanation clarity, and bilingual quality by a second expert (`reviewer` ID populated).
3. `published` — Approved and ready for live production builds.

### 2.7 Markdown & KaTeX Formatting

- Question stems (`text`), `options[].text`, `explanation`, and `notes/` support Markdown and **KaTeX** math syntax (`$...$` inline, `$$...$$` block).
- Do not embed raw `<script>` tags, inline event handlers, or untrusted HTML in Markdown; all rendered Markdown passes through HTML sanitization (see [`SECURITY.md`](../SECURITY.md)).

---

## 3. Schema Highlights (`src/types/` & Zod Validators)

Domain TypeScript types live in [`src/types/`](../src/types/index.ts) and must match the Zod schemas in `scripts/` (added in `P0-04`):

- **`exam.json`** ([`src/types/exam.ts`](../src/types/exam.ts)): `id`, `category` (`bank | ssc | railway | teaching | police-defence | engineering`), `name: {en, hi}`, `stages[]` (duration, `sectional_timing`, `sections[]` with `questions`, `marks_per_q`, `negative`), `eligibility` (`SourceReference`), `important_links[]` (`SourceReference`).
- **`syllabus.json`** ([`src/types/syllabus.ts`](../src/types/syllabus.ts)): `exam_id`, `subjects[]` → `chapters[]` → `topics[]` with stable `id` (`topic_id`), `exam_ids[]`, and optional `weightage`.
- **`questions/<exam-id>/<topic-id>.json`** ([`src/types/question.ts`](../src/types/question.ts)): `id`, `exam_ids`, `topic_id`, `type` (`single | multi | numerical | passage`), `difficulty` (`easy | medium | hard`), `expected_time_sec`, `text`, `options` (for MCQ/passage), `answer` (array of option IDs or `{value, tolerance}` for numerical), `explanation`, `source`, `year`/`shift` (for `pyp`), `lang_only` (optional), `status`, `author`, `reviewer`.
- **`tests/<exam-id>/<test-id>.json`** ([`src/types/test.ts`](../src/types/test.ts)): `id`, `exam_id`, `stage_id`, `type` (`full | sectional | topic | pyp | custom`), `sections[]` (`section_id`, `question_ids[]`), `marking` (optional override), `access` (`free` in v1), `publish_date`, `status`.

---

## 4. Validation & Coverage Commands

Implemented in `scripts/` (Phase 0 task `P0-04`):

```bash
# Validate all content schemas, ID uniqueness, topic_id references,
# answer option IDs, bilingual completeness, test counts, and draft rules
npm run content:validate

# Print question, note, and test coverage per exam and topic
npm run content:stats
```

`npm run content:validate` runs automatically in CI. Builds fail on schema errors, broken references, missing translations (without `lang_only`), or `status: "draft"` items in production mode.
