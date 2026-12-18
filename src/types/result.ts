import type { KebabCaseId, LanguageCode } from './common';
import type { NumericalAnswer } from './question';

/**
 * Five standard CBT question palette states (PRD Section 9.5).
 */
export type QuestionPaletteState =
  'not-visited' | 'not-answered' | 'answered' | 'marked' | 'answered-and-marked';

/**
 * User answer payload for a question during a CBT or practice session.
 * Option IDs for MCQ types, numeric value for numerical questions, or null when unanswered.
 */
export type QuestionAnswerValue = KebabCaseId[] | number | null;

/**
 * Per-question runtime state tracked by the CBT engine (PRD Section 10).
 */
export interface QuestionResponseState {
  /** Lowercase kebab-case question ID. */
  question_id: KebabCaseId;
  /** Whether the learner has visited this question. */
  visited: boolean;
  /** Current answer value, or null when unattempted/cleared. */
  answer: QuestionAnswerValue;
  /** Whether the question is marked for review. */
  marked: boolean;
  /** Cumulative time spent on this question in seconds. */
  time_spent: number;
}

/**
 * Per-section runtime state within an active test session (PRD Section 10).
 */
export interface SectionState {
  /** Lowercase kebab-case section ID. */
  section_id: KebabCaseId;
  /** Whether the section is locked against further navigation/edits. */
  locked: boolean;
  /** Remaining section time in seconds when sectional timing applies, or null otherwise. */
  remaining_time_sec: number | null;
  /** Cumulative time spent in this section in seconds. */
  time_spent_sec: number;
  /** Active ordered list of question IDs in this section for the session. */
  question_order: KebabCaseId[];
}

/**
 * Lifecycle state of a CBT test session.
 */
export type TestSessionStatus = 'not-started' | 'in-progress' | 'paused' | 'submitted';

/**
 * Serializable CBT test session state persisted to IndexedDB/localStorage (PRD Section 10).
 */
export interface TestSessionState {
  /** Client-generated unique session/attempt ID. */
  session_id: string;
  /** Lowercase kebab-case test ID. */
  test_id: KebabCaseId;
  /** Lowercase kebab-case exam ID. */
  exam_id: KebabCaseId;
  /** Lowercase kebab-case stage ID. */
  stage_id: KebabCaseId;
  /** Current lifecycle status of the test session. */
  status: TestSessionStatus;
  /** ISO 8601 UTC timestamp when the session started. */
  started_at: string;
  /** ISO 8601 UTC timestamp when the session was last auto-saved. */
  last_saved_at: string;
  /** ISO 8601 UTC timestamp when submitted, or null while active. */
  submitted_at: string | null;
  /** Active language selection during the session. */
  language: LanguageCode;
  /** Active section index within `sections`. */
  current_section_index: number;
  /** Active question index within the active section's `question_order`. */
  current_question_index: number;
  /** Remaining test-wide time in seconds when sectional timing is off, or null otherwise. */
  remaining_time_sec: number | null;
  /** Total elapsed time across the test in seconds. */
  elapsed_time_sec: number;
  /** Ordered per-section states. */
  sections: SectionState[];
  /** Per-question response states keyed by question ID. */
  responses: Record<KebabCaseId, QuestionResponseState>;
  /** Number of tab/window visibility switches detected during the test (warning only). */
  tab_switch_count: number;
  /** Optional shuffled option ID order per question when randomization is enabled. */
  option_order?: Record<KebabCaseId, KebabCaseId[]>;
}

/**
 * Section-level score summary stored in `TestResult` and Supabase `attempts.section_scores` (PRD Sections 8 & 10).
 */
export interface SectionScore {
  /** Lowercase kebab-case section ID. */
  section_id: KebabCaseId;
  /** Marks scored in this section. */
  score: number;
  /** Maximum achievable marks in this section. */
  max_score: number;
  /** Total number of questions in this section. */
  total_questions: number;
  /** Attempted questions (`correct + wrong`). */
  attempted: number;
  /** Correctly answered questions. */
  correct: number;
  /** Incorrectly answered questions. */
  wrong: number;
  /** Skipped/unattempted questions. */
  skipped: number;
  /** Accuracy percentage in [0, 100]; 0 when `attempted` is 0. */
  accuracy: number;
  /** Time spent in this section in seconds. */
  time_spent_sec: number;
}

/**
 * Evaluation outcome for a single question.
 */
export type QuestionOutcome = 'correct' | 'wrong' | 'skipped';

/**
 * Deterministic per-question evaluation breakdown for post-test review (PRD Sections 9.6 & 10).
 */
export interface QuestionResultDetail {
  /** Lowercase kebab-case question ID. */
  question_id: KebabCaseId;
  /** Lowercase kebab-case section ID. */
  section_id: KebabCaseId;
  /** Lowercase kebab-case topic ID. */
  topic_id: KebabCaseId;
  /** Answer submitted by the learner. */
  user_answer: QuestionAnswerValue;
  /** Canonical correct answer from the question definition. */
  correct_answer: KebabCaseId[] | NumericalAnswer;
  /** Evaluation outcome. */
  outcome: QuestionOutcome;
  /** Net marks awarded (+marks, -negative, or 0). */
  marks_awarded: number;
  /** Time spent on this question in seconds. */
  time_spent_sec: number;
  /** Whether the question was marked for review at submission. */
  marked: boolean;
}

/**
 * Deterministic test result computed from saved responses (PRD Section 10).
 */
export interface TestResult {
  /** Session/attempt ID. */
  session_id: string;
  /** Lowercase kebab-case test ID. */
  test_id: KebabCaseId;
  /** Lowercase kebab-case exam ID. */
  exam_id: KebabCaseId;
  /** Lowercase kebab-case stage ID. */
  stage_id: KebabCaseId;
  /** ISO 8601 UTC timestamp when started. */
  started_at: string;
  /** ISO 8601 UTC timestamp when submitted. */
  submitted_at: string;
  /** Total marks scored across all sections. */
  score: number;
  /** Maximum possible marks across all sections. */
  max_score: number;
  /** Total number of questions in the test. */
  total_questions: number;
  /** Total attempted questions (`correct + wrong`). */
  attempted: number;
  /** Total correct responses. */
  correct: number;
  /** Total wrong responses. */
  wrong: number;
  /** Total skipped questions. */
  skipped: number;
  /** Overall accuracy percentage in [0, 100]; 0 when `attempted` is 0. */
  accuracy: number;
  /** Total time taken in seconds. */
  time_taken_sec: number;
  /** Per-section score breakdown. */
  section_scores: SectionScore[];
  /** Per-question review details. */
  question_results: QuestionResultDetail[];
}
