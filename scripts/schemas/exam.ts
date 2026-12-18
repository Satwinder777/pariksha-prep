import { z } from 'zod';
import type {
  Eligibility,
  Exam,
  ExamImportantDate,
  ExamSection,
  ExamStage,
  ImportantLink,
} from '../../src/types/exam';
import {
  type AssertTypeMatch,
  bilingualTextSchema,
  contentStatusSchema,
  examCategorySchema,
  httpUrlSchema,
  isoDateOrTodoSchema,
  kebabCaseIdSchema,
  sourceReferenceSchema,
} from './common';
import { questionTypeSchema } from './question';

export const examSectionSchema = z.object({
  id: kebabCaseIdSchema,
  name: bilingualTextSchema,
  questions: z.number().int().positive(),
  marks_per_q: z.number().finite().positive(),
  negative: z.number().finite().nonnegative(),
  duration_min: z.number().finite().positive().optional(),
  negative_on_types: z.array(questionTypeSchema).min(1).optional(),
});

export const examStageSchema = z
  .object({
    id: kebabCaseIdSchema,
    name: bilingualTextSchema.optional(),
    duration_min: z.number().finite().positive(),
    sectional_timing: z.boolean(),
    sectional_lock: z.boolean().optional(),
    sections: z.array(examSectionSchema).min(1),
  })
  .superRefine((stage, ctx) => {
    const seenSectionIds = new Set<string>();
    for (const [idx, section] of stage.sections.entries()) {
      if (seenSectionIds.has(section.id)) {
        ctx.addIssue({
          code: 'custom',
          path: ['sections', idx, 'id'],
          message: `Duplicate section id "${section.id}" in stage "${stage.id}"`,
        });
      }
      seenSectionIds.add(section.id);

      if (stage.sectional_timing && section.duration_min === undefined) {
        ctx.addIssue({
          code: 'custom',
          path: ['sections', idx, 'duration_min'],
          message: `Section "${section.id}" must specify duration_min when sectional_timing is true`,
        });
      }
    }
  });

export const eligibilitySchema = sourceReferenceSchema.extend({
  age: bilingualTextSchema,
  qualification: bilingualTextSchema,
  fee: bilingualTextSchema,
  vacancies: z.union([bilingualTextSchema, z.number().int().nonnegative()]),
  nationality: bilingualTextSchema.optional(),
});

export const importantLinkKindSchema = z.enum([
  'notification',
  'apply',
  'admit-card',
  'result',
  'syllabus',
  'official-site',
  'other',
]);

export const importantLinkSchema = sourceReferenceSchema.extend({
  id: kebabCaseIdSchema.optional(),
  label: bilingualTextSchema,
  url: httpUrlSchema,
  kind: importantLinkKindSchema.optional(),
});

export const examImportantDateSchema = sourceReferenceSchema.extend({
  id: kebabCaseIdSchema,
  label: bilingualTextSchema,
  date: isoDateOrTodoSchema,
});

export const examSchema = z
  .object({
    id: kebabCaseIdSchema,
    category: examCategorySchema,
    name: bilingualTextSchema,
    short_name: bilingualTextSchema.optional(),
    conducting_body: bilingualTextSchema.optional(),
    description: bilingualTextSchema.optional(),
    stages: z.array(examStageSchema).min(1),
    eligibility: eligibilitySchema,
    important_links: z.array(importantLinkSchema),
    important_dates: z.array(examImportantDateSchema).optional(),
    status: contentStatusSchema.optional(),
    source_url: httpUrlSchema.optional(),
    last_verified: isoDateOrTodoSchema.optional(),
  })
  .superRefine((exam, ctx) => {
    const seenStageIds = new Set<string>();
    for (const [idx, stage] of exam.stages.entries()) {
      if (seenStageIds.has(stage.id)) {
        ctx.addIssue({
          code: 'custom',
          path: ['stages', idx, 'id'],
          message: `Duplicate stage id "${stage.id}" in exam "${exam.id}"`,
        });
      }
      seenStageIds.add(stage.id);
    }

    const seenDateIds = new Set<string>();
    for (const [idx, dateItem] of (exam.important_dates ?? []).entries()) {
      if (seenDateIds.has(dateItem.id)) {
        ctx.addIssue({
          code: 'custom',
          path: ['important_dates', idx, 'id'],
          message: `Duplicate important_date id "${dateItem.id}" in exam "${exam.id}"`,
        });
      }
      seenDateIds.add(dateItem.id);
    }
  });

export type _CheckExamSection = AssertTypeMatch<ExamSection, z.infer<typeof examSectionSchema>>;
export type _CheckExamStage = AssertTypeMatch<ExamStage, z.infer<typeof examStageSchema>>;
export type _CheckEligibility = AssertTypeMatch<Eligibility, z.infer<typeof eligibilitySchema>>;
export type _CheckImportantLink = AssertTypeMatch<
  ImportantLink,
  z.infer<typeof importantLinkSchema>
>;
export type _CheckExamImportantDate = AssertTypeMatch<
  ExamImportantDate,
  z.infer<typeof examImportantDateSchema>
>;
export type _CheckExam = AssertTypeMatch<Exam, z.infer<typeof examSchema>>;
