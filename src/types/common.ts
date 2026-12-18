/**
 * Lowercase kebab-case identifier string (e.g., "ibps-po", "quant-percentage").
 * Enforced by content validators at build time per PRD Section 7.
 */
export type KebabCaseId = string;

/**
 * Supported UI and content languages from day one.
 */
export type LanguageCode = 'en' | 'hi';

/**
 * Bilingual text object containing both English and Hindi copy.
 */
export interface BilingualText {
  en: string;
  hi: string;
}

/**
 * Text object with at least one language populated; both languages are required
 * unless `lang_only` is explicitly set on a question.
 */
export type OptionalBilingualText =
  BilingualText | { en: string; hi?: string } | { en?: string; hi: string };

/**
 * Launch exam categories configured in PRD Sections 1 and 7.
 */
export type ExamCategory =
  'bank' | 'ssc' | 'railway' | 'teaching' | 'police-defence' | 'engineering';

/**
 * Editorial lifecycle status for content items.
 * Production builds must reject "draft" content.
 */
export type ContentStatus = 'draft' | 'reviewed' | 'published';

/**
 * Authoritative source citation and verification date for factual exam claims.
 */
export interface SourceReference {
  /** Human-readable name of the official issuing body or document. */
  source?: string;
  /** Canonical URL to the official source or notification. */
  source_url: string;
  /** ISO 8601 date (YYYY-MM-DD) when the information was last verified. */
  last_verified: string;
}
