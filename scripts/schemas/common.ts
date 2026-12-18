import { z } from 'zod';
import type {
  BilingualText,
  ContentStatus,
  ExamCategory,
  KebabCaseId,
  LanguageCode,
  OptionalBilingualText,
  SourceReference,
} from '../../src/types/common';

/**
 * Compile-time assertion ensuring a Zod schema's inferred output matches a shared TypeScript type.
 */
export type AssertTypeMatch<Target, _Actual extends Target> = true;

export const KEBAB_CASE_ID_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Validates a calendar date in strict YYYY-MM-DD format (rejects dates like 2026-02-30).
 */
export function isValidIsoDate(value: string): boolean {
  if (!ISO_DATE_REGEX.test(value)) {
    return false;
  }
  const [yearStr, monthStr, dayStr] = value.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
  );
}

/**
 * Checks whether a string uses the PRD Section 0.4 `TODO-CONTENT` placeholder marker.
 */
export function isTodoContentMarker(value: string): boolean {
  const trimmed = value.trim();
  return trimmed === 'TODO-CONTENT' || /^TODO-CONTENT(?::|\s|\()/.test(trimmed);
}

export const nonEmptyStringSchema = z
  .string()
  .refine((val) => val.trim().length > 0, { message: 'Must be a non-empty string' });

export const kebabCaseIdSchema = z
  .string()
  .regex(KEBAB_CASE_ID_REGEX, 'ID must be lowercase kebab-case (e.g., "ibps-po")');

export const languageCodeSchema = z.enum(['en', 'hi']);

export const bilingualTextSchema = z.object({
  en: nonEmptyStringSchema,
  hi: nonEmptyStringSchema,
});

export const optionalBilingualTextSchema = z.union([
  z.object({
    en: nonEmptyStringSchema,
    hi: nonEmptyStringSchema.optional(),
  }),
  z.object({
    en: nonEmptyStringSchema.optional(),
    hi: nonEmptyStringSchema,
  }),
]);

export const examCategorySchema = z.enum([
  'bank',
  'ssc',
  'railway',
  'teaching',
  'police-defence',
  'engineering',
]);

export const contentStatusSchema = z.enum(['draft', 'reviewed', 'published']);

export const isoDateSchema = z.string().refine(isValidIsoDate, {
  message: 'Must be a valid ISO 8601 date (YYYY-MM-DD)',
});

export const isoDateOrTodoSchema = z
  .string()
  .refine((val) => isValidIsoDate(val) || isTodoContentMarker(val), {
    message: 'Must be a valid ISO 8601 date (YYYY-MM-DD) or TODO-CONTENT marker',
  });

export const httpUrlSchema = z.url().refine(
  (val) => {
    try {
      const parsed = new URL(val);
      return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch {
      return false;
    }
  },
  { message: 'Must be a valid http(s) URL' },
);

export const sourceReferenceSchema = z.object({
  source: nonEmptyStringSchema.optional(),
  source_url: httpUrlSchema,
  last_verified: isoDateOrTodoSchema,
});

export type _CheckKebabCaseId = AssertTypeMatch<KebabCaseId, z.infer<typeof kebabCaseIdSchema>>;
export type _CheckLanguageCode = AssertTypeMatch<LanguageCode, z.infer<typeof languageCodeSchema>>;
export type _CheckBilingualText = AssertTypeMatch<
  BilingualText,
  z.infer<typeof bilingualTextSchema>
>;
export type _CheckOptionalBilingualText = AssertTypeMatch<
  OptionalBilingualText,
  z.infer<typeof optionalBilingualTextSchema>
>;
export type _CheckExamCategory = AssertTypeMatch<ExamCategory, z.infer<typeof examCategorySchema>>;
export type _CheckContentStatus = AssertTypeMatch<
  ContentStatus,
  z.infer<typeof contentStatusSchema>
>;
export type _CheckSourceReference = AssertTypeMatch<
  SourceReference,
  z.infer<typeof sourceReferenceSchema>
>;
