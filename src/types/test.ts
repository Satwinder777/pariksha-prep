import type { BilingualText, ContentStatus, KebabCaseId } from './common';
import type { QuestionType } from './question';

/**
 * Supported test categories (PRD Sections 7 & 9.5).
 */
export type TestType = 'full' | 'sectional' | 'topic' | 'pyp' | 'custom';

/**
 * Access classification for a test ("locked" is unused in v1 per PRD Section 7).
 */
export type TestAccess = 'free' | 'locked';

/**
 * Optional marking or timing override over the parent exam configuration (PRD Section 7).
 */
export interface MarkingOverride {
  /** Override positive marks per correct question. */
  marks_per_q?: number;
  /** Override negative marks magnitude per wrong question. */
  negative?: number;
  /** Override duration in minutes. */
  duration_min?: number;
  /** Override question types eligible for negative marking. */
  negative_on_types?: QuestionType[];
}

/**
 * Section reference and ordered question IDs inside a test definition (PRD Section 7).
 */
export interface TestSectionRef {
  /** Lowercase kebab-case section ID matching `ExamStage.sections[].id`. */
  section_id: KebabCaseId;
  /** Ordered list of lowercase kebab-case question IDs in this section. */
  question_ids: KebabCaseId[];
  /** Optional section-level marking or duration override. */
  marking?: MarkingOverride;
}

/**
 * Optional randomization flags permitted by test config (PRD Section 9.5).
 */
export interface TestRandomizationConfig {
  /** Whether question order within sections may be shuffled. */
  shuffle_questions?: boolean;
  /** Whether option order within MCQ questions may be shuffled. */
  shuffle_options?: boolean;
}

/**
 * Test definition loaded from `content/tests/<exam-id>/<test-id>.json` (PRD Section 7).
 */
export interface TestDefinition {
  /** Unique lowercase kebab-case test ID (e.g., "ibps-po-prelims-mock-01"). */
  id: KebabCaseId;
  /** Parent lowercase kebab-case exam ID. */
  exam_id: KebabCaseId;
  /** Target lowercase kebab-case stage ID within the exam. */
  stage_id: KebabCaseId;
  /** Test type classification. */
  type: TestType;
  /** Optional bilingual test title. */
  title?: BilingualText;
  /** Ordered test sections and their question IDs. */
  sections: TestSectionRef[];
  /** Optional test-wide marking override; inherits from exam config when omitted. */
  marking?: MarkingOverride;
  /** Optional randomization config; defaults to disabled when omitted. */
  randomization?: TestRandomizationConfig;
  /** Access level ("locked" is unused in v1). */
  access: TestAccess;
  /** ISO 8601 publish date (YYYY-MM-DD). */
  publish_date: string;
  /** Optional editorial review status; production builds reject "draft". */
  status?: ContentStatus;
}
