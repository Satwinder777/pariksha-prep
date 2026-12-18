import { describe, expect, it } from 'vitest';
import {
  computeSyllabusProgress,
  computeTopicProgressStats,
  flattenSyllabusTopics,
  toggleTopicStatus,
  type TopicProgressMap,
} from '@/engine/index';
import type { Syllabus } from '@/types';

function createSampleSyllabus(stageId?: string): Syllabus {
  return {
    exam_id: 'sample-exam',
    ...(stageId !== undefined ? { stage_id: stageId } : {}),
    subjects: [
      {
        id: 'subject-a',
        name: { en: 'Subject A', hi: 'विषय A' },
        exam_ids: ['sample-exam'],
        chapters: [
          {
            id: 'chapter-a1',
            name: { en: 'Chapter A1', hi: 'अध्याय A1' },
            exam_ids: ['sample-exam'],
            topics: [
              {
                id: 'topic-a1-1',
                name: { en: 'Topic A1.1', hi: 'प्रकरण A1.1' },
                exam_ids: ['sample-exam'],
              },
              {
                id: 'topic-a1-2',
                name: { en: 'Topic A1.2', hi: 'प्रकरण A1.2' },
                exam_ids: ['sample-exam'],
              },
            ],
          },
          {
            id: 'chapter-a2',
            name: { en: 'Chapter A2', hi: 'अध्याय A2' },
            exam_ids: ['sample-exam'],
            topics: [
              {
                id: 'topic-a2-1',
                name: { en: 'Topic A2.1', hi: 'प्रकरण A2.1' },
                exam_ids: ['sample-exam'],
              },
            ],
          },
        ],
      },
      {
        id: 'subject-b',
        name: { en: 'Subject B', hi: 'विषय B' },
        exam_ids: ['sample-exam'],
        chapters: [
          {
            id: 'chapter-b1',
            name: { en: 'Chapter B1', hi: 'अध्याय B1' },
            exam_ids: ['sample-exam'],
            topics: [
              {
                id: 'topic-b1-1',
                name: { en: 'Topic B1.1', hi: 'प्रकरण B1.1' },
                exam_ids: ['sample-exam'],
              },
              {
                id: 'topic-b1-2',
                name: { en: 'Topic B1.2', hi: 'प्रकरण B1.2' },
                exam_ids: ['sample-exam'],
              },
            ],
          },
          {
            id: 'chapter-b2-empty',
            name: { en: 'Chapter B2 Empty', hi: 'अध्याय B2 खाली' },
            exam_ids: ['sample-exam'],
            topics: [],
          },
        ],
      },
    ],
  };
}

describe('syllabus progress tracker engine (Phase 1)', () => {
  describe('flattenSyllabusTopics', () => {
    it('returns an empty list for an empty syllabus or empty chapters', () => {
      const emptySyllabus: Syllabus = {
        exam_id: 'empty-exam',
        subjects: [],
      };
      expect(flattenSyllabusTopics(emptySyllabus)).toEqual([]);

      const emptyChaptersSyllabus: Syllabus = {
        exam_id: 'empty-chapters',
        subjects: [
          {
            id: 'sub-1',
            name: { en: 'Sub 1', hi: 'उप 1' },
            exam_ids: ['empty-chapters'],
            chapters: [],
          },
        ],
      };
      expect(flattenSyllabusTopics(emptyChaptersSyllabus)).toEqual([]);
    });

    it('returns all topics in subject -> chapter -> topic order without mutating input', () => {
      const syllabus = createSampleSyllabus();
      const snapshot = structuredClone(syllabus);

      const flattened = flattenSyllabusTopics(syllabus);
      expect(flattened.map((topic) => topic.id)).toEqual([
        'topic-a1-1',
        'topic-a1-2',
        'topic-a2-1',
        'topic-b1-1',
        'topic-b1-2',
      ]);
      expect(syllabus).toEqual(snapshot);
    });
  });

  describe('toggleTopicStatus', () => {
    it('toggles not-started -> completed -> not-started and records updated_at', () => {
      const initial: TopicProgressMap = {};
      const t1 = '2026-12-18T10:00:00.000Z';
      const t2 = '2026-12-18T10:05:00.000Z';

      const afterFirstToggle = toggleTopicStatus(initial, 'topic-a1-1', undefined, t1);
      expect(afterFirstToggle['topic-a1-1']).toEqual({
        topic_id: 'topic-a1-1',
        status: 'completed',
        updated_at: t1,
      });
      expect('user_id' in afterFirstToggle['topic-a1-1']!).toBe(false);

      const afterSecondToggle = toggleTopicStatus(afterFirstToggle, 'topic-a1-1', undefined, t2);
      expect(afterSecondToggle['topic-a1-1']).toEqual({
        topic_id: 'topic-a1-1',
        status: 'not-started',
        updated_at: t2,
      });

      // Immutability check: earlier objects must remain untouched
      expect(initial).toEqual({});
      expect(afterFirstToggle['topic-a1-1']?.status).toBe('completed');
    });

    it('supports explicit in-progress state and toggling from in-progress to completed', () => {
      const initial: TopicProgressMap = {
        'topic-existing': {
          user_id: 'user-123',
          topic_id: 'topic-existing',
          status: 'not-started',
          updated_at: '2026-12-18T08:00:00.000Z',
        },
      };

      const inProgressMap = toggleTopicStatus(
        initial,
        'topic-existing',
        'in-progress',
        '2026-12-18T09:00:00.000Z',
      );
      expect(inProgressMap['topic-existing']).toEqual({
        user_id: 'user-123',
        topic_id: 'topic-existing',
        status: 'in-progress',
        updated_at: '2026-12-18T09:00:00.000Z',
      });

      const completedMap = toggleTopicStatus(inProgressMap, 'topic-existing');
      expect(completedMap['topic-existing']?.status).toBe('completed');
      expect(completedMap['topic-existing']?.user_id).toBe('user-123');
      expect(completedMap['topic-existing']?.updated_at).toMatch(
        /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/,
      );

      // Original map and entry must not have mutated
      expect(initial['topic-existing']?.status).toBe('not-started');
      expect(inProgressMap['topic-existing']?.status).toBe('in-progress');
    });

    it('preserves user_id when set to null and preserves unrelated topics', () => {
      const initial: TopicProgressMap = {
        'topic-keep': {
          user_id: null,
          topic_id: 'topic-keep',
          status: 'completed',
          updated_at: '2026-12-18T08:00:00.000Z',
        },
        'topic-other': {
          topic_id: 'topic-other',
          status: 'in-progress',
          updated_at: '2026-12-18T08:30:00.000Z',
        },
      };

      const next = toggleTopicStatus(
        initial,
        'topic-keep',
        'not-started',
        '2026-12-18T09:30:00.000Z',
      );

      expect(next['topic-keep']).toEqual({
        user_id: null,
        topic_id: 'topic-keep',
        status: 'not-started',
        updated_at: '2026-12-18T09:30:00.000Z',
      });
      expect(next['topic-other']).toBe(initial['topic-other']);
    });
  });

  describe('computeTopicProgressStats', () => {
    it('returns zeroed stats and percent 0 for an empty topic list', () => {
      expect(computeTopicProgressStats([], {})).toEqual({
        total: 0,
        completed: 0,
        in_progress: 0,
        not_started: 0,
        percent: 0,
      });
    });

    it('counts completed, in-progress, and not-started across full records and bare states', () => {
      const stats = computeTopicProgressStats(['t1', 't2', 't3', 't4', 't5', 't6'], {
        t1: { topic_id: 't1', status: 'completed', updated_at: '2026-12-18T10:00:00.000Z' },
        t2: 'completed',
        t3: { topic_id: 't3', status: 'in-progress', updated_at: '2026-12-18T10:00:00.000Z' },
        t4: 'in-progress',
        t5: 'not-started',
        // t6 intentionally omitted -> defaults to not-started
      });

      expect(stats).toEqual({
        total: 6,
        completed: 2,
        in_progress: 2,
        not_started: 2,
        percent: 33,
      });
    });

    it('rounds percentages accurately at boundaries (67% and 100%)', () => {
      expect(
        computeTopicProgressStats(['t1', 't2', 't3'], {
          t1: 'completed',
          t2: 'completed',
          t3: 'in-progress',
        }),
      ).toEqual({
        total: 3,
        completed: 2,
        in_progress: 1,
        not_started: 0,
        percent: 67,
      });

      expect(
        computeTopicProgressStats(['t1', 't2'], {
          t1: 'completed',
          t2: 'completed',
        }),
      ).toEqual({
        total: 2,
        completed: 2,
        in_progress: 0,
        not_started: 0,
        percent: 100,
      });
    });
  });

  describe('computeSyllabusProgress', () => {
    it('handles an empty syllabus cleanly without stage_id when omitted', () => {
      const summary = computeSyllabusProgress({ exam_id: 'empty-exam', subjects: [] }, {});
      expect(summary).toEqual({
        exam_id: 'empty-exam',
        stats: {
          total: 0,
          completed: 0,
          in_progress: 0,
          not_started: 0,
          percent: 0,
        },
        subjects: [],
      });
      expect('stage_id' in summary).toBe(false);
    });

    it('rolls up chapter, subject, and overall exam stats and preserves optional stage_id', () => {
      const syllabus = createSampleSyllabus('tier-1');
      let progressMap: TopicProgressMap = {};
      progressMap = toggleTopicStatus(
        progressMap,
        'topic-a1-1',
        'completed',
        '2026-12-18T11:00:00.000Z',
      );
      progressMap = toggleTopicStatus(
        progressMap,
        'topic-a2-1',
        'in-progress',
        '2026-12-18T11:01:00.000Z',
      );
      progressMap = toggleTopicStatus(
        progressMap,
        'topic-b1-1',
        'completed',
        '2026-12-18T11:02:00.000Z',
      );

      const summary = computeSyllabusProgress(syllabus, progressMap);

      expect(summary.exam_id).toBe('sample-exam');
      expect(summary.stage_id).toBe('tier-1');
      expect(summary.stats).toEqual({
        total: 5,
        completed: 2,
        in_progress: 1,
        not_started: 2,
        percent: 40,
      });

      expect(summary.subjects).toHaveLength(2);
      expect(summary.subjects[0]).toEqual({
        subject_id: 'subject-a',
        name: { en: 'Subject A', hi: 'विषय A' },
        stats: {
          total: 3,
          completed: 1,
          in_progress: 1,
          not_started: 1,
          percent: 33,
        },
        chapters: [
          {
            chapter_id: 'chapter-a1',
            name: { en: 'Chapter A1', hi: 'अध्याय A1' },
            stats: {
              total: 2,
              completed: 1,
              in_progress: 0,
              not_started: 1,
              percent: 50,
            },
          },
          {
            chapter_id: 'chapter-a2',
            name: { en: 'Chapter A2', hi: 'अध्याय A2' },
            stats: {
              total: 1,
              completed: 0,
              in_progress: 1,
              not_started: 0,
              percent: 0,
            },
          },
        ],
      });

      expect(summary.subjects[1]).toEqual({
        subject_id: 'subject-b',
        name: { en: 'Subject B', hi: 'विषय B' },
        stats: {
          total: 2,
          completed: 1,
          in_progress: 0,
          not_started: 1,
          percent: 50,
        },
        chapters: [
          {
            chapter_id: 'chapter-b1',
            name: { en: 'Chapter B1', hi: 'अध्याय B1' },
            stats: {
              total: 2,
              completed: 1,
              in_progress: 0,
              not_started: 1,
              percent: 50,
            },
          },
          {
            chapter_id: 'chapter-b2-empty',
            name: { en: 'Chapter B2 Empty', hi: 'अध्याय B2 खाली' },
            stats: {
              total: 0,
              completed: 0,
              in_progress: 0,
              not_started: 0,
              percent: 0,
            },
          },
        ],
      });
    });
  });
});
