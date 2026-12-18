import { z } from 'zod';
import {
  bilingualTextSchema,
  contentStatusSchema,
  examCategorySchema,
  httpUrlSchema,
  isoDateOrTodoSchema,
  kebabCaseIdSchema,
  sourceReferenceSchema,
} from './common';

export const jobAlertSchema = sourceReferenceSchema.extend({
  id: kebabCaseIdSchema,
  title: bilingualTextSchema,
  organization: bilingualTextSchema,
  category: examCategorySchema,
  exam_id: kebabCaseIdSchema.optional(),
  qualification: bilingualTextSchema,
  qualification_tags: z.array(kebabCaseIdSchema).min(1).optional(),
  state: bilingualTextSchema,
  state_code: kebabCaseIdSchema.optional(),
  vacancies: z.union([z.number().int().nonnegative(), bilingualTextSchema]).optional(),
  published_date: isoDateOrTodoSchema.optional(),
  last_date: isoDateOrTodoSchema,
  notification_url: httpUrlSchema.optional(),
  apply_url: httpUrlSchema.optional(),
  status: contentStatusSchema.optional(),
});

export const jobsFileSchema = z
  .object({
    updated_at: isoDateOrTodoSchema.optional(),
    jobs: z.array(jobAlertSchema),
  })
  .superRefine((file, ctx) => {
    const seenIds = new Set<string>();
    for (const [idx, job] of file.jobs.entries()) {
      if (seenIds.has(job.id)) {
        ctx.addIssue({
          code: 'custom',
          path: ['jobs', idx, 'id'],
          message: `Duplicate job alert id "${job.id}"`,
        });
      }
      seenIds.add(job.id);
    }
  });

export type JobAlert = z.infer<typeof jobAlertSchema>;
export type JobsFile = z.infer<typeof jobsFileSchema>;
