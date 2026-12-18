import type {
  BilingualText,
  ContentStatus,
  ExamCategory,
  KebabCaseId,
  SourceReference,
} from './common';
import type { QuestionType } from './question';

/**
 * Configuration for a single section within an exam stage (PRD Section 7).
 */
export interface ExamSection {
  /** Lowercase kebab-case section identifier (e.g., "english", "quantitative-aptitude"). */
  id: KebabCaseId;
  /** Bilingual section display name. */
  name: BilingualText;
  /** Total number of questions in this section. */
  questions: number;
  /** Positive marks awarded for each correct answer. */
  marks_per_q: number;
  /** Positive magnitude of marks deducted per wrong answer (0 for no negative marking). */
  negative: number;
  /** Optional section duration in minutes (used when stage `sectional_timing` is true). */
  duration_min?: number;
  /** Optional list of question types subject to negative marking (defaults to ['single', 'multi']). */
  negative_on_types?: QuestionType[];
}

/**
 * Configuration for an exam stage such as Prelims or Mains (PRD Section 7).
 */
export interface ExamStage {
  /** Lowercase kebab-case stage identifier (e.g., "prelims", "mains"). */
  id: KebabCaseId;
  /** Optional bilingual stage name. */
  name?: BilingualText;
  /** Total stage duration in minutes. */
  duration_min: number;
  /** Whether each section has an individual countdown timer. */
  sectional_timing: boolean;
  /** Whether moving to the next section locks previous sections (PRD Section 10). */
  sectional_lock?: boolean;
  /** Ordered list of sections in this stage. */
  sections: ExamSection[];
}

/**
 * Official eligibility, fee, and vacancy summary with verification metadata (PRD Section 7).
 */
export interface Eligibility extends SourceReference {
  /** Age limits and relaxation summary. */
  age: BilingualText;
  /** Minimum educational qualification required. */
  qualification: BilingualText;
  /** Application fee details. */
  fee: BilingualText;
  /** Vacancy count or bilingual summary (or TODO-CONTENT marker when unannounced). */
  vacancies: BilingualText | number;
  /** Optional nationality or domicile requirements. */
  nationality?: BilingualText;
}

/**
 * Official external link shown on the Exam Hub (PRD Sections 7 & 9.2).
 */
export interface ImportantLink extends SourceReference {
  /** Optional lowercase kebab-case link identifier. */
  id?: KebabCaseId;
  /** Bilingual link label. */
  label: BilingualText;
  /** Destination URL. */
  url: string;
  /** Optional link type for UI grouping. */
  kind?:
    'notification' | 'apply' | 'admit-card' | 'result' | 'syllabus' | 'official-site' | 'other';
}

/**
 * Important exam milestone date with verification metadata (PRD Section 9.2).
 */
export interface ExamImportantDate extends SourceReference {
  /** Lowercase kebab-case milestone identifier. */
  id: KebabCaseId;
  /** Bilingual milestone label. */
  label: BilingualText;
  /** ISO 8601 date (YYYY-MM-DD) or TODO-CONTENT marker. */
  date: string;
}

/**
 * Authoritative exam configuration loaded from `content/exams/<exam-id>/exam.json` (PRD Section 7).
 */
export interface Exam {
  /** Unique lowercase kebab-case exam identifier (e.g., "ibps-po"). */
  id: KebabCaseId;
  /** Top-level exam category. */
  category: ExamCategory;
  /** Bilingual full exam title. */
  name: BilingualText;
  /** Optional short bilingual exam title. */
  short_name?: BilingualText;
  /** Optional bilingual conducting authority name. */
  conducting_body?: BilingualText;
  /** Optional bilingual exam overview. */
  description?: BilingualText;
  /** Ordered list of exam stages. */
  stages: ExamStage[];
  /** Verified eligibility, fee, and vacancy information. */
  eligibility: Eligibility;
  /** Official links for notifications, applications, and portals. */
  important_links: ImportantLink[];
  /** Optional important exam dates. */
  important_dates?: ExamImportantDate[];
  /** Optional editorial review status. */
  status?: ContentStatus;
  /** Optional top-level official source URL. */
  source_url?: string;
  /** Optional ISO 8601 date (YYYY-MM-DD) when exam config was last verified. */
  last_verified?: string;
}
