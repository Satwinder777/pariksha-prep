import type { BilingualText, ContentStatus, KebabCaseId } from './common';

/**
 * Leaf topic node in the syllabus tree with a stable `topic_id` (PRD Section 7).
 */
export interface SyllabusTopic {
  /** Stable lowercase kebab-case `topic_id` referenced by questions and user progress. */
  id: KebabCaseId;
  /** Bilingual topic name. */
  name: BilingualText;
  /** Lowercase kebab-case exam IDs to which this topic applies. */
  exam_ids: KebabCaseId[];
  /** Optional syllabus weightage percentage or relative score. */
  weightage?: number;
  /** Optional bilingual topic summary. */
  description?: BilingualText;
  /** Optional list of bilingual subtopics covered. */
  subtopics?: BilingualText[];
}

/**
 * Chapter node grouping related topics within a subject (PRD Section 7).
 */
export interface SyllabusChapter {
  /** Lowercase kebab-case chapter identifier. */
  id: KebabCaseId;
  /** Bilingual chapter name. */
  name: BilingualText;
  /** Lowercase kebab-case exam IDs to which this chapter applies. */
  exam_ids: KebabCaseId[];
  /** Optional chapter weightage percentage or relative score. */
  weightage?: number;
  /** Ordered list of topics in this chapter. */
  topics: SyllabusTopic[];
}

/**
 * Top-level subject node in the syllabus tree (PRD Section 7).
 */
export interface SyllabusSubject {
  /** Lowercase kebab-case subject identifier. */
  id: KebabCaseId;
  /** Bilingual subject name. */
  name: BilingualText;
  /** Lowercase kebab-case exam IDs to which this subject applies. */
  exam_ids: KebabCaseId[];
  /** Optional subject weightage percentage or relative score. */
  weightage?: number;
  /** Ordered list of chapters in this subject. */
  chapters: SyllabusChapter[];
}

/**
 * Exam syllabus tree loaded from `content/exams/<exam-id>/syllabus.json` (PRD Section 7).
 */
export interface Syllabus {
  /** Primary lowercase kebab-case exam ID for this syllabus. */
  exam_id: KebabCaseId;
  /** Optional lowercase kebab-case stage ID if syllabus is stage-specific. */
  stage_id?: KebabCaseId;
  /** Optional list of all applicable lowercase kebab-case exam IDs. */
  exam_ids?: KebabCaseId[];
  /** Tree of Subject -> Chapter -> Topic. */
  subjects: SyllabusSubject[];
  /** Optional official source URL for the syllabus. */
  source_url?: string;
  /** Optional ISO 8601 date (YYYY-MM-DD) when syllabus was last verified. */
  last_verified?: string;
  /** Optional editorial review status. */
  status?: ContentStatus;
}
