import { z } from 'zod';
import type {
  Difficulty,
  NumericalAnswer,
  Question,
  QuestionOption,
  QuestionType,
  SourceType,
} from '../../src/types/question';
import type { LanguageCode, OptionalBilingualText } from '../../src/types/common';
import {
  type AssertTypeMatch,
  contentStatusSchema,
  kebabCaseIdSchema,
  languageCodeSchema,
  nonEmptyStringSchema,
  optionalBilingualTextSchema,
} from './common';

export const questionTypeSchema = z.enum(['single', 'multi', 'numerical', 'passage']);
export const difficultySchema = z.enum(['easy', 'medium', 'hard']);
export const sourceTypeSchema = z.enum(['original', 'pyp']);

export const questionOptionSchema = z.object({
  id: kebabCaseIdSchema,
  text: optionalBilingualTextSchema,
});

export const numericalAnswerSchema = z.object({
  value: z.number().finite(),
  tolerance: z.number().finite().nonnegative().optional(),
});

function hasNonEmptyLang(value: OptionalBilingualText, lang: LanguageCode): boolean {
  const entry = value[lang];
  return typeof entry === 'string' && entry.trim().length > 0;
}

function validateBilingualField(
  ctx: z.RefinementCtx,
  value: OptionalBilingualText,
  path: Array<string | number>,
  langOnly: LanguageCode | undefined,
  label: string,
): void {
  if (langOnly !== undefined) {
    if (!hasNonEmptyLang(value, langOnly)) {
      ctx.addIssue({
        code: 'custom',
        path: [...path, langOnly],
        message: `${label} must include non-empty "${langOnly}" text when lang_only is "${langOnly}"`,
      });
    }
    return;
  }

  for (const lang of ['en', 'hi'] as const) {
    if (!hasNonEmptyLang(value, lang)) {
      ctx.addIssue({
        code: 'custom',
        path: [...path, lang],
        message: `${label} must include non-empty "${lang}" translation unless lang_only is set`,
      });
    }
  }
}

export const questionSchema = z
  .object({
    id: kebabCaseIdSchema,
    exam_ids: z.array(kebabCaseIdSchema).min(1),
    topic_id: kebabCaseIdSchema,
    type: questionTypeSchema,
    difficulty: difficultySchema,
    expected_time_sec: z.number().int().positive(),
    text: optionalBilingualTextSchema,
    passage_id: kebabCaseIdSchema.optional(),
    passage: optionalBilingualTextSchema.optional(),
    options: z.array(questionOptionSchema).optional(),
    answer: z.union([z.array(kebabCaseIdSchema).min(1), numericalAnswerSchema]),
    explanation: optionalBilingualTextSchema,
    source: sourceTypeSchema,
    year: z.number().int().min(1950).max(2100).optional(),
    shift: nonEmptyStringSchema.optional(),
    lang_only: languageCodeSchema.optional(),
    status: contentStatusSchema,
    author: kebabCaseIdSchema,
    reviewer: kebabCaseIdSchema.optional(),
  })
  .superRefine((question, ctx) => {
    validateBilingualField(ctx, question.text, ['text'], question.lang_only, 'Question text');
    validateBilingualField(
      ctx,
      question.explanation,
      ['explanation'],
      question.lang_only,
      'Explanation',
    );
    if (question.passage !== undefined) {
      validateBilingualField(ctx, question.passage, ['passage'], question.lang_only, 'Passage');
    }

    if (question.options !== undefined) {
      for (const [idx, option] of question.options.entries()) {
        validateBilingualField(
          ctx,
          option.text,
          ['options', idx, 'text'],
          question.lang_only,
          `Option "${option.id}" text`,
        );
      }
    }

    if (question.type === 'numerical') {
      if (Array.isArray(question.answer)) {
        ctx.addIssue({
          code: 'custom',
          path: ['answer'],
          message: 'Numerical questions must use { value, tolerance? } as answer',
        });
      }
      if (question.options !== undefined && question.options.length > 0) {
        ctx.addIssue({
          code: 'custom',
          path: ['options'],
          message: 'Numerical questions must not define MCQ options',
        });
      }
    } else {
      if (!question.options || question.options.length < 2) {
        ctx.addIssue({
          code: 'custom',
          path: ['options'],
          message: `Question type "${question.type}" requires at least 2 options`,
        });
      }

      const optionIds = new Set<string>();
      for (const [idx, option] of (question.options ?? []).entries()) {
        if (optionIds.has(option.id)) {
          ctx.addIssue({
            code: 'custom',
            path: ['options', idx, 'id'],
            message: `Duplicate option id "${option.id}"`,
          });
        }
        optionIds.add(option.id);
      }

      if (!Array.isArray(question.answer)) {
        ctx.addIssue({
          code: 'custom',
          path: ['answer'],
          message: `Question type "${question.type}" must have an array of option IDs as answer`,
        });
      } else {
        if (question.type === 'single' && question.answer.length !== 1) {
          ctx.addIssue({
            code: 'custom',
            path: ['answer'],
            message: 'Single-choice questions must have exactly 1 answer option ID',
          });
        }
        for (const [idx, answerId] of question.answer.entries()) {
          if (!optionIds.has(answerId)) {
            ctx.addIssue({
              code: 'custom',
              path: ['answer', idx],
              message: `Answer option ID "${answerId}" does not exist in question.options`,
            });
          }
        }
      }

      if (
        question.type === 'passage' &&
        question.passage === undefined &&
        question.passage_id === undefined
      ) {
        ctx.addIssue({
          code: 'custom',
          path: ['passage'],
          message: 'Passage questions must provide either passage text or passage_id',
        });
      }
    }

    if (question.source === 'pyp' && question.year === undefined) {
      ctx.addIssue({
        code: 'custom',
        path: ['year'],
        message: 'PYP questions must include the exam year',
      });
    }
  });

export const questionFileSchema = z.array(questionSchema);

export type _CheckQuestionType = AssertTypeMatch<QuestionType, z.infer<typeof questionTypeSchema>>;
export type _CheckDifficulty = AssertTypeMatch<Difficulty, z.infer<typeof difficultySchema>>;
export type _CheckSourceType = AssertTypeMatch<SourceType, z.infer<typeof sourceTypeSchema>>;
export type _CheckQuestionOption = AssertTypeMatch<
  QuestionOption,
  z.infer<typeof questionOptionSchema>
>;
export type _CheckNumericalAnswer = AssertTypeMatch<
  NumericalAnswer,
  z.infer<typeof numericalAnswerSchema>
>;
export type _CheckQuestion = AssertTypeMatch<Question, z.infer<typeof questionSchema>>;
