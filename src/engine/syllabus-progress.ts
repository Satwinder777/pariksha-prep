import type {
  BilingualText,
  KebabCaseId,
  Syllabus,
  SyllabusTopic,
  TopicProgressState,
  TopicProgressStatus,
} from '../types';

/**
 * Accepted progress entry in read-only lookups: either a full `TopicProgressStatus`
 * record or a bare `TopicProgressState` string.
 */
export type TopicProgressEntry = TopicProgressStatus | TopicProgressState;

/**
 * Mutable progress map keyed by `topic_id`.
 */
export type TopicProgressMap = Record<string, TopicProgressStatus>;

/**
 * Read-only progress map accepted by progress stat calculators.
 */
export type ReadonlyTopicProgressMap = Readonly<Record<string, TopicProgressEntry>>;

/**
 * Aggregated completion counts and rounded percentage (0–100) for a set of topics.
 */
export interface ProgressStats {
  total: number;
  completed: number;
  in_progress: number;
  not_started: number;
  percent: number;
}

/**
 * Progress breakdown for a single syllabus chapter.
 */
export interface ChapterProgressSummary {
  chapter_id: KebabCaseId;
  name: BilingualText;
  stats: ProgressStats;
}

/**
 * Progress breakdown for a single syllabus subject and its chapters.
 */
export interface SubjectProgressSummary {
  subject_id: KebabCaseId;
  name: BilingualText;
  stats: ProgressStats;
  chapters: ChapterProgressSummary[];
}

/**
 * Complete exam syllabus progress summary across exam, subjects, and chapters.
 */
export interface SyllabusProgressSummary {
  exam_id: KebabCaseId;
  stage_id?: KebabCaseId;
  stats: ProgressStats;
  subjects: SubjectProgressSummary[];
}

function resolveTopicState(entry: TopicProgressEntry | undefined): TopicProgressState {
  if (!entry) {
    return 'not-started';
  }
  return typeof entry === 'string' ? entry : entry.status;
}

function buildProgressStats(
  completed: number,
  inProgress: number,
  notStarted: number,
): ProgressStats {
  const total = completed + inProgress + notStarted;
  const percent = total === 0 ? 0 : Math.round((completed / total) * 100);

  return {
    total,
    completed,
    in_progress: inProgress,
    not_started: notStarted,
    percent,
  };
}

/**
 * Returns an ordered flat list of all topics in a syllabus without mutating the input.
 */
export function flattenSyllabusTopics(syllabus: Syllabus): SyllabusTopic[] {
  const topics: SyllabusTopic[] = [];

  for (const subject of syllabus.subjects) {
    for (const chapter of subject.chapters) {
      for (const topic of chapter.topics) {
        topics.push(topic);
      }
    }
  }

  return topics;
}

/**
 * Immutably toggles a topic between `'not-started'` / `'in-progress'` and `'completed'`,
 * or sets an explicit `TopicProgressState`, recording an ISO 8601 `updated_at` timestamp.
 */
export function toggleTopicStatus(
  progressMap: Readonly<Record<string, TopicProgressStatus>>,
  topicId: KebabCaseId,
  nextStatus?: TopicProgressState,
  updatedAt?: string,
): TopicProgressMap {
  const existing = progressMap[topicId];
  const currentState: TopicProgressState = existing?.status ?? 'not-started';
  const resolvedState: TopicProgressState =
    nextStatus ?? (currentState === 'completed' ? 'not-started' : 'completed');
  const timestamp = updatedAt ?? new Date().toISOString();

  const nextEntry: TopicProgressStatus = {
    ...(existing?.user_id !== undefined ? { user_id: existing.user_id } : {}),
    topic_id: topicId,
    status: resolvedState,
    updated_at: timestamp,
  };

  return {
    ...progressMap,
    [topicId]: nextEntry,
  };
}

/**
 * Computes completion counts and rounded percentage (0–100) for a list of topic IDs.
 * Empty topic lists safely return zero counts and `percent: 0`.
 */
export function computeTopicProgressStats(
  topicIds: readonly KebabCaseId[],
  progressMap: ReadonlyTopicProgressMap,
): ProgressStats {
  let completed = 0;
  let inProgress = 0;
  let notStarted = 0;

  for (const topicId of topicIds) {
    const state = resolveTopicState(progressMap[topicId]);
    switch (state) {
      case 'completed':
        completed += 1;
        break;
      case 'in-progress':
        inProgress += 1;
        break;
      case 'not-started':
        notStarted += 1;
        break;
    }
  }

  return buildProgressStats(completed, inProgress, notStarted);
}

/**
 * Computes overall exam, per-subject, and per-chapter progress summaries for a syllabus.
 */
export function computeSyllabusProgress(
  syllabus: Syllabus,
  progressMap: ReadonlyTopicProgressMap,
): SyllabusProgressSummary {
  let examCompleted = 0;
  let examInProgress = 0;
  let examNotStarted = 0;

  const subjects: SubjectProgressSummary[] = syllabus.subjects.map((subject) => {
    let subjectCompleted = 0;
    let subjectInProgress = 0;
    let subjectNotStarted = 0;

    const chapters: ChapterProgressSummary[] = subject.chapters.map((chapter) => {
      const topicIds = chapter.topics.map((topic) => topic.id);
      const stats = computeTopicProgressStats(topicIds, progressMap);

      subjectCompleted += stats.completed;
      subjectInProgress += stats.in_progress;
      subjectNotStarted += stats.not_started;

      return {
        chapter_id: chapter.id,
        name: chapter.name,
        stats,
      };
    });

    examCompleted += subjectCompleted;
    examInProgress += subjectInProgress;
    examNotStarted += subjectNotStarted;

    return {
      subject_id: subject.id,
      name: subject.name,
      stats: buildProgressStats(subjectCompleted, subjectInProgress, subjectNotStarted),
      chapters,
    };
  });

  return {
    exam_id: syllabus.exam_id,
    ...(syllabus.stage_id !== undefined ? { stage_id: syllabus.stage_id } : {}),
    stats: buildProgressStats(examCompleted, examInProgress, examNotStarted),
    subjects,
  };
}
