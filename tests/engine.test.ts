import { describe, expect, it } from 'vitest';
import { ENGINE_VERSION, createEmptySessionSummary, getQuestionPaletteState } from '@/engine/index';
import type { QuestionPaletteState, TestDefinition } from '@/types';

describe('CBT engine foundation (Phase 0)', () => {
  it('exports a valid semver ENGINE_VERSION', () => {
    expect(ENGINE_VERSION).toMatch(/^\d+\.\d+\.\d+$/);
    expect(ENGINE_VERSION).toBe('0.1.0');
  });

  describe('createEmptySessionSummary', () => {
    it('summarizes sections and total question count from any TestDefinition', () => {
      const testDef: Pick<TestDefinition, 'id' | 'exam_id' | 'stage_id' | 'sections'> = {
        id: 'sample-exam-mock-01',
        exam_id: 'sample-exam',
        stage_id: 'prelims',
        sections: [
          { section_id: 'quant', question_ids: ['q-1', 'q-2', 'q-3'] },
          { section_id: 'reasoning', question_ids: ['q-4', 'q-5'] },
        ],
      };

      expect(createEmptySessionSummary(testDef)).toEqual({
        test_id: 'sample-exam-mock-01',
        exam_id: 'sample-exam',
        stage_id: 'prelims',
        section_count: 2,
        total_questions: 5,
      });
    });

    it('handles a test definition with zero sections', () => {
      expect(
        createEmptySessionSummary({
          id: 'empty-test',
          exam_id: 'sample-exam',
          stage_id: 'prelims',
          sections: [],
        }),
      ).toEqual({
        test_id: 'empty-test',
        exam_id: 'sample-exam',
        stage_id: 'prelims',
        section_count: 0,
        total_questions: 0,
      });
    });
  });

  describe('getQuestionPaletteState (all 5 CBT palette states)', () => {
    const cases: Array<{
      label: string;
      input: Parameters<typeof getQuestionPaletteState>[0];
      expected: QuestionPaletteState;
    }> = [
      {
        label: 'not-visited when response is undefined',
        input: undefined,
        expected: 'not-visited',
      },
      {
        label: 'not-visited when visited is false even if answer/marked are set',
        input: { visited: false, answer: ['a'], marked: true },
        expected: 'not-visited',
      },
      {
        label: 'not-answered when visited with null answer and not marked',
        input: { visited: true, answer: null, marked: false },
        expected: 'not-answered',
      },
      {
        label: 'not-answered when visited with empty option array and not marked',
        input: { visited: true, answer: [], marked: false },
        expected: 'not-answered',
      },
      {
        label: 'not-answered when visited with NaN numerical answer and not marked',
        input: { visited: true, answer: Number.NaN, marked: false },
        expected: 'not-answered',
      },
      {
        label: 'answered when visited with option IDs and not marked',
        input: { visited: true, answer: ['b'], marked: false },
        expected: 'answered',
      },
      {
        label: 'answered when visited with numeric answer 0 and not marked',
        input: { visited: true, answer: 0, marked: false },
        expected: 'answered',
      },
      {
        label: 'marked when visited with null answer and marked is true',
        input: { visited: true, answer: null, marked: true },
        expected: 'marked',
      },
      {
        label: 'marked when visited with empty option array and marked is true',
        input: { visited: true, answer: [], marked: true },
        expected: 'marked',
      },
      {
        label: 'answered-and-marked when visited with MCQ answer and marked is true',
        input: { visited: true, answer: ['a', 'c'], marked: true },
        expected: 'answered-and-marked',
      },
      {
        label: 'answered-and-marked when visited with numeric answer and marked is true',
        input: { visited: true, answer: 12.5, marked: true },
        expected: 'answered-and-marked',
      },
    ];

    it.each(cases)('returns $expected ($label)', ({ input, expected }) => {
      expect(getQuestionPaletteState(input)).toBe(expected);
    });
  });
});
