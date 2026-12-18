import type {
  KebabCaseId,
  QuestionPaletteState,
  QuestionResponseState,
  TestDefinition,
} from '../types';

/**
 * Semantic version of the pure TypeScript CBT/practice engine.
 */
export const ENGINE_VERSION = '0.1.0';

/**
 * Structural summary of a test session derived purely from a `TestDefinition`,
 * without hardcoding any exam-specific rules.
 */
export interface EmptySessionSummary {
  test_id: KebabCaseId;
  exam_id: KebabCaseId;
  stage_id: KebabCaseId;
  section_count: number;
  total_questions: number;
}

/**
 * Builds a zeroed session summary from any `TestDefinition`.
 */
export function createEmptySessionSummary(
  test: Pick<TestDefinition, 'id' | 'exam_id' | 'stage_id' | 'sections'>,
): EmptySessionSummary {
  const totalQuestions = test.sections.reduce(
    (sum, section) => sum + section.question_ids.length,
    0,
  );

  return {
    test_id: test.id,
    exam_id: test.exam_id,
    stage_id: test.stage_id,
    section_count: test.sections.length,
    total_questions: totalQuestions,
  };
}

/**
 * Derives one of the 5 standard CBT palette states from a question's response state.
 */
export function getQuestionPaletteState(
  response: Pick<QuestionResponseState, 'visited' | 'answer' | 'marked'> | undefined,
): QuestionPaletteState {
  if (!response || !response.visited) {
    return 'not-visited';
  }

  const hasAnswer =
    response.answer !== null &&
    (typeof response.answer === 'number'
      ? !Number.isNaN(response.answer)
      : response.answer.length > 0);

  if (hasAnswer && response.marked) {
    return 'answered-and-marked';
  }

  if (response.marked) {
    return 'marked';
  }

  if (hasAnswer) {
    return 'answered';
  }

  return 'not-answered';
}

export {
  computeSyllabusProgress,
  computeTopicProgressStats,
  flattenSyllabusTopics,
  toggleTopicStatus,
} from './syllabus-progress';

export type {
  ChapterProgressSummary,
  ProgressStats,
  ReadonlyTopicProgressMap,
  SubjectProgressSummary,
  SyllabusProgressSummary,
  TopicProgressEntry,
  TopicProgressMap,
} from './syllabus-progress';
