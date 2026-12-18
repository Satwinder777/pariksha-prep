import { z } from 'zod';
import type {
  MarkingOverride,
  TestAccess,
  TestDefinition,
  TestRandomizationConfig,
  TestSectionRef,
  TestType,
} from '../../src/types/test';
import {
  type AssertTypeMatch,
  bilingualTextSchema,
  contentStatusSchema,
  isoDateSchema,
  kebabCaseIdSchema,
} from './common';
import { questionTypeSchema } from './question';

export const testTypeSchema = z.enum(['full', 'sectional', 'topic', 'pyp', 'custom']);
export const testAccessSchema = z.enum(['free', 'locked']);

export const markingOverrideSchema = z.object({
  marks_per_q: z.number().finite().positive().optional(),
  negative: z.number().finite().nonnegative().optional(),
  duration_min: z.number().finite().positive().optional(),
  negative_on_types: z.array(questionTypeSchema).min(1).optional(),
});

export const testSectionRefSchema = z.object({
  section_id: kebabCaseIdSchema,
  question_ids: z.array(kebabCaseIdSchema).min(1),
  marking: markingOverrideSchema.optional(),
});

export const testRandomizationConfigSchema = z.object({
  shuffle_questions: z.boolean().optional(),
  shuffle_options: z.boolean().optional(),
});

export const testDefinitionSchema = z
  .object({
    id: kebabCaseIdSchema,
    exam_id: kebabCaseIdSchema,
    stage_id: kebabCaseIdSchema,
    type: testTypeSchema,
    title: bilingualTextSchema.optional(),
    sections: z.array(testSectionRefSchema).min(1),
    marking: markingOverrideSchema.optional(),
    randomization: testRandomizationConfigSchema.optional(),
    access: testAccessSchema,
    publish_date: isoDateSchema,
    status: contentStatusSchema.optional(),
  })
  .superRefine((test, ctx) => {
    const seenSectionIds = new Set<string>();
    const seenQuestionIds = new Set<string>();

    for (const [sIdx, section] of test.sections.entries()) {
      if (seenSectionIds.has(section.section_id)) {
        ctx.addIssue({
          code: 'custom',
          path: ['sections', sIdx, 'section_id'],
          message: `Duplicate section_id "${section.section_id}" in test "${test.id}"`,
        });
      }
      seenSectionIds.add(section.section_id);

      for (const [qIdx, questionId] of section.question_ids.entries()) {
        if (seenQuestionIds.has(questionId)) {
          ctx.addIssue({
            code: 'custom',
            path: ['sections', sIdx, 'question_ids', qIdx],
            message: `Duplicate question_id "${questionId}" in test "${test.id}"`,
          });
        }
        seenQuestionIds.add(questionId);
      }
    }
  });

export type _CheckTestType = AssertTypeMatch<TestType, z.infer<typeof testTypeSchema>>;
export type _CheckTestAccess = AssertTypeMatch<TestAccess, z.infer<typeof testAccessSchema>>;
export type _CheckMarkingOverride = AssertTypeMatch<
  MarkingOverride,
  z.infer<typeof markingOverrideSchema>
>;
export type _CheckTestSectionRef = AssertTypeMatch<
  TestSectionRef,
  z.infer<typeof testSectionRefSchema>
>;
export type _CheckTestRandomizationConfig = AssertTypeMatch<
  TestRandomizationConfig,
  z.infer<typeof testRandomizationConfigSchema>
>;
export type _CheckTestDefinition = AssertTypeMatch<
  TestDefinition,
  z.infer<typeof testDefinitionSchema>
>;
