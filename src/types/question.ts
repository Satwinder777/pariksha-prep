import type { ContentStatus, KebabCaseId, LanguageCode, OptionalBilingualText } from './common';

/**
 * Supported question evaluation formats (PRD Section 7).
 */
export type QuestionType = 'single' | 'multi' | 'numerical' | 'passage';

/**
 * Question difficulty levels (PRD Section 7).
 */
export type Difficulty = 'easy' | 'medium' | 'hard';

/**
 * Question origin classification (PRD Section 7).
 */
export type SourceType = 'original' | 'pyp';

/**
 * Multiple-choice option inside a question (PRD Section 7).
 */
export interface QuestionOption {
  /** Lowercase kebab-case option identifier (e.g., "a", "b", "c", "d"). */
  id: KebabCaseId;
  /** Option text supporting Markdown and KaTeX. */
  text: OptionalBilingualText;
}

/**
 * Expected numeric answer and acceptable tolerance for numerical questions (PRD Sections 7 & 10).
 */
export interface NumericalAnswer {
  /** Canonical numeric answer value. */
  value: number;
  /** Acceptable absolute tolerance (defaults to 0 if omitted). */
  tolerance?: number;
}

/**
 * Canonical question schema matching `content/questions/<exam>/<topic>.json` (PRD Section 7).
 */
export interface Question {
  /** Unique lowercase kebab-case question ID (e.g., "q-ibps-po-qa-0001"). */
  id: KebabCaseId;
  /** Lowercase kebab-case exam IDs where this question is relevant. */
  exam_ids: KebabCaseId[];
  /** Stable lowercase kebab-case `topic_id` matching `syllabus.json`. */
  topic_id: KebabCaseId;
  /** Question format. */
  type: QuestionType;
  /** Difficulty classification. */
  difficulty: Difficulty;
  /** Expected solve time in seconds. */
  expected_time_sec: number;
  /** Question stem supporting Markdown and KaTeX. */
  text: OptionalBilingualText;
  /** Optional shared passage ID (lowercase kebab-case) for passage-based questions. */
  passage_id?: KebabCaseId;
  /** Optional inline passage text supporting Markdown and KaTeX. */
  passage?: OptionalBilingualText;
  /** Answer options (present for single, multi, and passage MCQ questions). */
  options?: QuestionOption[];
  /** Correct option IDs or numerical answer with tolerance. */
  answer: KebabCaseId[] | NumericalAnswer;
  /** Solution explanation supporting Markdown and KaTeX. */
  explanation: OptionalBilingualText;
  /** Question provenance ("original" or "pyp"). */
  source: SourceType;
  /** Exam year when `source` is "pyp". */
  year?: number;
  /** Exam shift/slot label when `source` is "pyp". */
  shift?: string;
  /** Optional language-only restriction when bilingual translation does not apply. */
  lang_only?: LanguageCode;
  /** Editorial review state; production builds reject "draft". */
  status: ContentStatus;
  /** Lowercase kebab-case ID of the author. */
  author: KebabCaseId;
  /** Lowercase kebab-case ID of the reviewer (required before publishing). */
  reviewer?: KebabCaseId;
}
