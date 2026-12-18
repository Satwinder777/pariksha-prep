import type { KebabCaseId, LanguageCode } from './common';
import type { QuestionAnswerValue, SectionScore } from './result';

/**
 * User profile row matching Supabase `profiles` table (PRD Section 8).
 */
export interface UserProfile {
  /** Supabase Auth user UUID (`auth.uid()`). */
  id: string;
  /** Learner's display name. */
  name: string;
  /** State or Union Territory. */
  state: string | null;
  /** Category string (e.g., reservation or preferred exam category). */
  category: string | null;
  /** Highest educational qualification. */
  qualification: string | null;
  /** Preferred UI and content language. */
  language: LanguageCode;
  /** Target lowercase kebab-case exam IDs. */
  target_exam_ids: KebabCaseId[];
  /** Target exam date (ISO 8601 YYYY-MM-DD) or null. */
  target_date: string | null;
}

/**
 * Compact per-question payload stored inside `attempt_responses.data` JSONB (PRD Section 8).
 */
export interface CompactAttemptResponse {
  /** Selected option IDs or numeric value, or null if skipped. */
  opt: QuestionAnswerValue;
  /** Time spent in seconds. */
  time: number;
  /** Whether the question was marked/flagged for review. */
  flag: boolean;
}

/**
 * Test attempt summary row matching Supabase `attempts` table (PRD Section 8).
 */
export interface AttemptSummary {
  /** Attempt UUID. */
  id: string;
  /** Owner user UUID, or null when stored locally prior to login. */
  user_id: string | null;
  /** Lowercase kebab-case test ID. */
  test_id: KebabCaseId;
  /** Lowercase kebab-case exam ID. */
  exam_id: KebabCaseId;
  /** ISO 8601 UTC start timestamp. */
  started_at: string;
  /** ISO 8601 UTC submission timestamp. */
  submitted_at: string;
  /** Total score obtained. */
  score: number;
  /** Total correct count. */
  correct: number;
  /** Total wrong count. */
  wrong: number;
  /** Total skipped count. */
  skipped: number;
  /** Total time taken in seconds. */
  time_taken_sec: number;
  /** Per-section score breakdown stored as JSONB. */
  section_scores: SectionScore[];
}

/**
 * Aggregated per-topic practice statistics matching Supabase `practice_stats` table (PRD Section 8).
 */
export interface PracticeStat {
  /** Owner user UUID, or null when stored locally prior to login. */
  user_id?: string | null;
  /** Lowercase kebab-case `topic_id`. */
  topic_id: KebabCaseId;
  /** Total questions attempted for this topic. */
  attempted: number;
  /** Total questions answered correctly for this topic. */
  correct: number;
  /** ISO 8601 UTC timestamp of most recent practice on this topic. */
  last_practiced: string;
}

/**
 * Supported bookmarked entity types (PRD Section 8).
 */
export type BookmarkItemType = 'question' | 'note';

/**
 * User bookmark matching Supabase `bookmarks` table (PRD Section 8).
 */
export interface BookmarkItem {
  /** Owner user UUID, or null when stored locally prior to login. */
  user_id?: string | null;
  /** Bookmarked resource type. */
  item_type: BookmarkItemType;
  /** Lowercase kebab-case question ID or topic/note ID. */
  item_id: KebabCaseId;
  /** Optional ISO 8601 creation timestamp. */
  created_at?: string;
}

/**
 * Mistake notebook entry for spaced repetition matching Supabase `mistakes` table (PRD Section 8).
 */
export interface MistakeEntry {
  /** Owner user UUID, or null when stored locally prior to login. */
  user_id?: string | null;
  /** Lowercase kebab-case question ID. */
  question_id: KebabCaseId;
  /** Number of incorrect attempts recorded. */
  wrong_count: number;
  /** ISO 8601 UTC timestamp when the question is next due for review. */
  next_review_at: string;
}

/**
 * Syllabus topic completion states.
 */
export type TopicProgressState = 'not-started' | 'in-progress' | 'completed';

/**
 * Per-topic syllabus progress matching Supabase `progress` table (PRD Section 8).
 */
export interface TopicProgressStatus {
  /** Owner user UUID, or null when stored locally prior to login. */
  user_id?: string | null;
  /** Lowercase kebab-case `topic_id`. */
  topic_id: KebabCaseId;
  /** Completion status for the syllabus tracker. */
  status: TopicProgressState;
  /** Optional ISO 8601 timestamp when status was updated. */
  updated_at?: string;
}

/**
 * Moderation status for user-submitted question error reports.
 */
export type ReportStatus = 'open' | 'triaged' | 'resolved' | 'dismissed';

/**
 * Question error report matching Supabase `reports` table (PRD Section 8).
 */
export interface ReportItem {
  /** Report UUID (assigned on server insert). */
  id?: string;
  /** Submitter user UUID, or null when queued locally prior to login. */
  user_id?: string | null;
  /** Lowercase kebab-case question ID being reported. */
  question_id: KebabCaseId;
  /** User-provided error description or reason. */
  reason: string;
  /** Moderation status. */
  status: ReportStatus;
  /** Optional ISO 8601 creation timestamp. */
  created_at?: string;
}

/**
 * Daily activity streak matching Supabase `streaks` table (PRD Section 8).
 */
export interface StreakState {
  /** Owner user UUID, or null when stored locally prior to login. */
  user_id?: string | null;
  /** Current consecutive active days count. */
  current: number;
  /** Longest streak achieved in days. */
  best: number;
  /** ISO 8601 date (YYYY-MM-DD) of last qualifying activity. */
  last_active: string;
}
