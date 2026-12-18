import { z } from 'zod';
import type {
  Syllabus,
  SyllabusChapter,
  SyllabusSubject,
  SyllabusTopic,
} from '../../src/types/syllabus';
import {
  type AssertTypeMatch,
  bilingualTextSchema,
  contentStatusSchema,
  httpUrlSchema,
  isoDateOrTodoSchema,
  kebabCaseIdSchema,
} from './common';

export const syllabusTopicSchema = z.object({
  id: kebabCaseIdSchema,
  name: bilingualTextSchema,
  exam_ids: z.array(kebabCaseIdSchema).min(1),
  weightage: z.number().finite().nonnegative().max(100).optional(),
  description: bilingualTextSchema.optional(),
  subtopics: z.array(bilingualTextSchema).optional(),
});

export const syllabusChapterSchema = z.object({
  id: kebabCaseIdSchema,
  name: bilingualTextSchema,
  exam_ids: z.array(kebabCaseIdSchema).min(1),
  weightage: z.number().finite().nonnegative().max(100).optional(),
  topics: z.array(syllabusTopicSchema).min(1),
});

export const syllabusSubjectSchema = z.object({
  id: kebabCaseIdSchema,
  name: bilingualTextSchema,
  exam_ids: z.array(kebabCaseIdSchema).min(1),
  weightage: z.number().finite().nonnegative().max(100).optional(),
  chapters: z.array(syllabusChapterSchema).min(1),
});

export const syllabusSchema = z
  .object({
    exam_id: kebabCaseIdSchema,
    stage_id: kebabCaseIdSchema.optional(),
    exam_ids: z.array(kebabCaseIdSchema).min(1).optional(),
    subjects: z.array(syllabusSubjectSchema).min(1),
    source_url: httpUrlSchema.optional(),
    last_verified: isoDateOrTodoSchema.optional(),
    status: contentStatusSchema.optional(),
  })
  .superRefine((syllabus, ctx) => {
    const seenSubjectIds = new Set<string>();
    const seenChapterIds = new Set<string>();
    const seenTopicIds = new Set<string>();

    for (const [sIdx, subject] of syllabus.subjects.entries()) {
      if (seenSubjectIds.has(subject.id)) {
        ctx.addIssue({
          code: 'custom',
          path: ['subjects', sIdx, 'id'],
          message: `Duplicate subject id "${subject.id}" in syllabus for "${syllabus.exam_id}"`,
        });
      }
      seenSubjectIds.add(subject.id);

      for (const [cIdx, chapter] of subject.chapters.entries()) {
        if (seenChapterIds.has(chapter.id)) {
          ctx.addIssue({
            code: 'custom',
            path: ['subjects', sIdx, 'chapters', cIdx, 'id'],
            message: `Duplicate chapter id "${chapter.id}" in syllabus for "${syllabus.exam_id}"`,
          });
        }
        seenChapterIds.add(chapter.id);

        for (const [tIdx, topic] of chapter.topics.entries()) {
          if (seenTopicIds.has(topic.id)) {
            ctx.addIssue({
              code: 'custom',
              path: ['subjects', sIdx, 'chapters', cIdx, 'topics', tIdx, 'id'],
              message: `Duplicate topic id "${topic.id}" in syllabus for "${syllabus.exam_id}"`,
            });
          }
          seenTopicIds.add(topic.id);
        }
      }
    }
  });

export type _CheckSyllabusTopic = AssertTypeMatch<
  SyllabusTopic,
  z.infer<typeof syllabusTopicSchema>
>;
export type _CheckSyllabusChapter = AssertTypeMatch<
  SyllabusChapter,
  z.infer<typeof syllabusChapterSchema>
>;
export type _CheckSyllabusSubject = AssertTypeMatch<
  SyllabusSubject,
  z.infer<typeof syllabusSubjectSchema>
>;
export type _CheckSyllabus = AssertTypeMatch<Syllabus, z.infer<typeof syllabusSchema>>;
