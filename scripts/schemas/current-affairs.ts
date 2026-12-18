import { z } from 'zod';
import {
  bilingualTextSchema,
  contentStatusSchema,
  isoDateSchema,
  kebabCaseIdSchema,
  sourceReferenceSchema,
} from './common';

export const currentAffairsCategorySchema = z.enum([
  'national',
  'international',
  'economy',
  'banking',
  'polity',
  'science-tech',
  'defence',
  'environment',
  'schemes',
  'sports',
  'awards',
  'appointments',
  'state',
  'other',
]);

export const currentAffairsItemSchema = sourceReferenceSchema.extend({
  id: kebabCaseIdSchema,
  title: bilingualTextSchema,
  summary: bilingualTextSchema,
  details: bilingualTextSchema.optional(),
  category: currentAffairsCategorySchema,
  tags: z.array(kebabCaseIdSchema).optional(),
  exam_ids: z.array(kebabCaseIdSchema).optional(),
  quiz_question_ids: z.array(kebabCaseIdSchema).optional(),
  status: contentStatusSchema.optional(),
});

export const currentAffairsDaySchema = z
  .object({
    date: isoDateSchema,
    items: z.array(currentAffairsItemSchema).min(1),
    quiz_question_ids: z.array(kebabCaseIdSchema).optional(),
    status: contentStatusSchema.optional(),
  })
  .superRefine((day, ctx) => {
    const seenIds = new Set<string>();
    for (const [idx, item] of day.items.entries()) {
      if (seenIds.has(item.id)) {
        ctx.addIssue({
          code: 'custom',
          path: ['items', idx, 'id'],
          message: `Duplicate current affairs item id "${item.id}" on ${day.date}`,
        });
      }
      seenIds.add(item.id);
    }
  });

export type CurrentAffairsCategory = z.infer<typeof currentAffairsCategorySchema>;
export type CurrentAffairsItem = z.infer<typeof currentAffairsItemSchema>;
export type CurrentAffairsDay = z.infer<typeof currentAffairsDaySchema>;
