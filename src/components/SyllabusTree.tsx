import { useEffect, useMemo, useState } from 'react';
import {
  computeSyllabusProgress,
  toggleTopicStatus,
  type TopicProgressMap,
} from '@/engine/syllabus-progress';
import {
  DEFAULT_LANGUAGE,
  LANG_CHANGE_EVENT,
  formatMessage,
  getSavedLanguage,
  pickBilingual,
  t,
} from '@/lib/i18n';
import type { LanguageCode } from '@/types/common';
import type { Syllabus } from '@/types/syllabus';
import type { TopicProgressState, TopicProgressStatus } from '@/types/user';

export interface SyllabusTreeProps {
  syllabus: Syllabus;
  lang?: LanguageCode;
}

const VALID_STATES = new Set<TopicProgressState>(['not-started', 'in-progress', 'completed']);

export function getSyllabusStorageKey(examId: string): string {
  return `pariksha-syllabus-progress:${examId}`;
}

function loadStoredProgress(storageKey: string): TopicProgressMap {
  if (typeof window === 'undefined') {
    return {};
  }
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) {
      return {};
    }
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      return {};
    }
    const sanitized: TopicProgressMap = {};
    for (const [key, value] of Object.entries(parsed)) {
      if (typeof value !== 'object' || value === null) {
        continue;
      }
      const candidate = value as Partial<TopicProgressStatus>;
      if (
        typeof candidate.topic_id === 'string' &&
        typeof candidate.updated_at === 'string' &&
        candidate.status !== undefined &&
        VALID_STATES.has(candidate.status)
      ) {
        sanitized[key] = {
          ...(candidate.user_id !== undefined ? { user_id: candidate.user_id } : {}),
          topic_id: candidate.topic_id,
          status: candidate.status,
          updated_at: candidate.updated_at,
        };
      }
    }
    return sanitized;
  } catch {
    return {};
  }
}

function saveStoredProgress(storageKey: string, progressMap: TopicProgressMap): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(progressMap));
  } catch {
    // Ignore storage errors in restricted environments
  }
}

export default function SyllabusTree({ syllabus, lang: propLang }: SyllabusTreeProps) {
  const [internalLang, setInternalLang] = useState<LanguageCode>(propLang ?? DEFAULT_LANGUAGE);
  const lang = propLang ?? internalLang;
  const storageKey = getSyllabusStorageKey(syllabus.exam_id);

  const [progressMap, setProgressMap] = useState<TopicProgressMap>({});
  const [collapsedSubjects, setCollapsedSubjects] = useState<Record<string, boolean>>({});
  const [collapsedChapters, setCollapsedChapters] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setProgressMap(loadStoredProgress(storageKey));
  }, [storageKey]);

  useEffect(() => {
    if (propLang !== undefined) {
      return;
    }
    setInternalLang(getSavedLanguage());
    const handleLangChange = (event: Event) => {
      const custom = event as CustomEvent<{ lang: LanguageCode }>;
      if (custom.detail?.lang) {
        setInternalLang(custom.detail.lang);
      }
    };
    window.addEventListener(LANG_CHANGE_EVENT, handleLangChange);
    return () => window.removeEventListener(LANG_CHANGE_EVENT, handleLangChange);
  }, [propLang]);

  const summary = useMemo(
    () => computeSyllabusProgress(syllabus, progressMap),
    [syllabus, progressMap],
  );

  const subjectSummaryById = useMemo(
    () => new Map(summary.subjects.map((sub) => [sub.subject_id, sub])),
    [summary.subjects],
  );

  const updateTopic = (topicId: string, explicitStatus?: TopicProgressState) => {
    setProgressMap((prev) => {
      const next = toggleTopicStatus(prev, topicId, explicitStatus);
      saveStoredProgress(storageKey, next);
      return next;
    });
  };

  const toggleSubject = (subjectId: string) => {
    setCollapsedSubjects((prev) => ({
      ...prev,
      [subjectId]: !prev[subjectId],
    }));
  };

  const toggleChapter = (chapterId: string) => {
    setCollapsedChapters((prev) => ({
      ...prev,
      [chapterId]: !prev[chapterId],
    }));
  };

  const expandAll = () => {
    setCollapsedSubjects({});
    setCollapsedChapters({});
  };

  const collapseAll = () => {
    const nextSubjects: Record<string, boolean> = {};
    const nextChapters: Record<string, boolean> = {};
    for (const subject of syllabus.subjects) {
      nextSubjects[subject.id] = true;
      for (const chapter of subject.chapters) {
        nextChapters[chapter.id] = true;
      }
    }
    setCollapsedSubjects(nextSubjects);
    setCollapsedChapters(nextChapters);
  };

  const overallSummaryText = formatMessage(t(lang, 'examHub.syllabus.topicsCompleted'), {
    completed: summary.stats.completed,
    total: summary.stats.total,
    percent: summary.stats.percent,
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:p-5 dark:border-slate-700 dark:bg-slate-800/70">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <h2 className="text-lg font-bold text-slate-900 sm:text-xl dark:text-slate-50">
              {t(lang, 'examHub.syllabus.overallProgress')}
            </h2>
            <p
              className="text-sm font-medium text-slate-700 dark:text-slate-200"
              data-testid="syllabus-overall-stats"
            >
              {overallSummaryText}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={expandAll}
              className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-700"
            >
              {t(lang, 'examHub.syllabus.expandAll')}
            </button>
            <button
              type="button"
              onClick={collapseAll}
              className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-700"
            >
              {t(lang, 'examHub.syllabus.collapseAll')}
            </button>
          </div>
        </div>

        <div
          role="progressbar"
          aria-label={t(lang, 'examHub.syllabus.overallProgress')}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={summary.stats.percent}
          className="h-3 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700"
        >
          <div
            className="h-full rounded-full bg-blue-700 transition-all duration-200 dark:bg-blue-400"
            style={{ width: `${summary.stats.percent}%` }}
          />
        </div>

        <div className="grid grid-cols-3 gap-2 text-center sm:gap-3">
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-2 dark:border-emerald-800 dark:bg-emerald-950/60">
            <p className="text-xs font-semibold text-emerald-900 dark:text-emerald-200">
              {t(lang, 'examHub.syllabus.completedLabel')}
            </p>
            <p
              className="mt-0.5 text-base font-bold text-emerald-950 sm:text-lg dark:text-emerald-100"
              data-testid="syllabus-completed-count"
            >
              {summary.stats.completed}
            </p>
          </div>
          <div className="rounded-lg border border-amber-200 bg-amber-50 px-2 py-2 dark:border-amber-800 dark:bg-amber-950/60">
            <p className="text-xs font-semibold text-amber-900 dark:text-amber-200">
              {t(lang, 'examHub.syllabus.inProgressLabel')}
            </p>
            <p
              className="mt-0.5 text-base font-bold text-amber-950 sm:text-lg dark:text-amber-100"
              data-testid="syllabus-in-progress-count"
            >
              {summary.stats.in_progress}
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white px-2 py-2 dark:border-slate-700 dark:bg-slate-900">
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              {t(lang, 'examHub.syllabus.notStartedLabel')}
            </p>
            <p
              className="mt-0.5 text-base font-bold text-slate-900 sm:text-lg dark:text-slate-100"
              data-testid="syllabus-not-started-count"
            >
              {summary.stats.not_started}
            </p>
          </div>
        </div>

        <p className="text-xs text-slate-600 dark:text-slate-300">
          {t(lang, 'examHub.syllabus.localSavedNote')}
        </p>
      </div>

      <div className="space-y-4">
        {syllabus.subjects.map((subject) => {
          const isSubjectCollapsed = Boolean(collapsedSubjects[subject.id]);
          const subjectSummary = subjectSummaryById.get(subject.id);
          const subjectStats = subjectSummary?.stats ?? {
            completed: 0,
            total: 0,
            percent: 0,
            in_progress: 0,
            not_started: 0,
          };
          const chapterSummaryById = new Map(
            subjectSummary?.chapters.map((ch) => [ch.chapter_id, ch]) ?? [],
          );

          return (
            <section
              key={subject.id}
              className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
              aria-labelledby={`subject-heading-${subject.id}`}
            >
              <button
                type="button"
                aria-expanded={!isSubjectCollapsed}
                aria-controls={`subject-panel-${subject.id}`}
                onClick={() => toggleSubject(subject.id)}
                className="flex min-h-[52px] w-full cursor-pointer items-center justify-between gap-3 bg-slate-100/70 px-4 py-3 text-left transition-colors hover:bg-slate-100 dark:bg-slate-800/80 dark:hover:bg-slate-800"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <h3
                    id={`subject-heading-${subject.id}`}
                    className="text-base font-bold break-words text-slate-900 sm:text-lg dark:text-slate-50"
                  >
                    {pickBilingual(subject.name, lang)}
                  </h3>
                  <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                    <span>
                      {subjectStats.completed}/{subjectStats.total} ({subjectStats.percent}%)
                    </span>
                    {subject.weightage !== undefined && (
                      <span className="rounded bg-blue-100 px-2 py-0.5 text-blue-900 dark:bg-blue-950 dark:text-blue-200">
                        {t(lang, 'examHub.syllabus.weightageLabel')}: {subject.weightage}
                      </span>
                    )}
                  </div>
                </div>
                <span
                  aria-hidden="true"
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-slate-300 bg-white text-sm font-bold text-slate-700 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200"
                >
                  {isSubjectCollapsed ? '+' : '−'}
                </span>
              </button>

              <div
                id={`subject-panel-${subject.id}`}
                hidden={isSubjectCollapsed}
                className="divide-y divide-slate-200 dark:divide-slate-800"
              >
                {subject.chapters.map((chapter) => {
                  const isChapterCollapsed = Boolean(collapsedChapters[chapter.id]);
                  const chapterStats = chapterSummaryById.get(chapter.id)?.stats ?? {
                    completed: 0,
                    total: chapter.topics.length,
                    percent: 0,
                    in_progress: 0,
                    not_started: chapter.topics.length,
                  };

                  return (
                    <div key={chapter.id} className="p-3 sm:p-4">
                      <button
                        type="button"
                        aria-expanded={!isChapterCollapsed}
                        aria-controls={`chapter-panel-${chapter.id}`}
                        onClick={() => toggleChapter(chapter.id)}
                        className="flex min-h-[44px] w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2 py-2 text-left transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/60"
                      >
                        <div className="min-w-0 flex-1">
                          <h4 className="text-sm font-bold break-words text-slate-900 sm:text-base dark:text-slate-100">
                            {pickBilingual(chapter.name, lang)}
                          </h4>
                          <p className="mt-0.5 text-xs font-medium text-slate-600 dark:text-slate-300">
                            {chapterStats.completed}/{chapterStats.total} ({chapterStats.percent}%)
                          </p>
                        </div>
                        <span
                          aria-hidden="true"
                          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded border border-slate-300 text-xs font-bold text-slate-700 dark:border-slate-600 dark:text-slate-200"
                        >
                          {isChapterCollapsed ? '+' : '−'}
                        </span>
                      </button>

                      <ul
                        id={`chapter-panel-${chapter.id}`}
                        hidden={isChapterCollapsed}
                        className="mt-3 space-y-2.5"
                      >
                        {chapter.topics.map((topic) => {
                          const status: TopicProgressState =
                            progressMap[topic.id]?.status ?? 'not-started';
                          const isCompleted = status === 'completed';
                          const isInProgress = status === 'in-progress';

                          return (
                            <li
                              key={topic.id}
                              className={`rounded-lg border p-2.5 transition-colors sm:p-3 ${
                                isCompleted
                                  ? 'border-emerald-300 bg-emerald-50/70 dark:border-emerald-800 dark:bg-emerald-950/30'
                                  : isInProgress
                                    ? 'border-amber-300 bg-amber-50/70 dark:border-amber-800 dark:bg-amber-950/30'
                                    : 'border-slate-200 bg-slate-50/50 dark:border-slate-800 dark:bg-slate-950/40'
                              }`}
                            >
                              <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                                <button
                                  type="button"
                                  role="checkbox"
                                  aria-checked={isCompleted}
                                  data-testid={`topic-toggle-${topic.id}`}
                                  onClick={() => updateTopic(topic.id)}
                                  className="flex min-h-[44px] min-w-[44px] flex-1 cursor-pointer items-start gap-3 rounded-md p-1.5 text-left transition-colors hover:bg-white/70 dark:hover:bg-slate-800/70"
                                >
                                  <span
                                    aria-hidden="true"
                                    className={`mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded border-2 text-xs font-bold transition-colors ${
                                      isCompleted
                                        ? 'border-emerald-700 bg-emerald-700 text-white dark:border-emerald-500 dark:bg-emerald-500 dark:text-slate-950'
                                        : 'border-slate-400 bg-white text-transparent dark:border-slate-500 dark:bg-slate-900'
                                    }`}
                                  >
                                    ✓
                                  </span>
                                  <span className="min-w-0 flex-1 text-sm font-semibold break-words text-slate-900 dark:text-slate-100">
                                    {pickBilingual(topic.name, lang)}
                                  </span>
                                </button>

                                <div className="flex shrink-0 items-center gap-2 pl-9 sm:pl-0">
                                  <button
                                    type="button"
                                    aria-pressed={isInProgress}
                                    data-testid={`topic-inprogress-${topic.id}`}
                                    onClick={() =>
                                      updateTopic(
                                        topic.id,
                                        isInProgress ? 'not-started' : 'in-progress',
                                      )
                                    }
                                    className={`inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-lg border px-2.5 text-xs font-semibold transition-colors ${
                                      isInProgress
                                        ? 'border-amber-700 bg-amber-700 text-white dark:border-amber-400 dark:bg-amber-400 dark:text-slate-950'
                                        : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'
                                    }`}
                                  >
                                    {t(lang, 'examHub.syllabus.statusInProgress')}
                                  </button>
                                </div>
                              </div>

                              {(topic.description ||
                                topic.weightage !== undefined ||
                                (topic.subtopics && topic.subtopics.length > 0)) && (
                                <div className="mt-2 space-y-1.5 pl-10 text-xs text-slate-700 dark:text-slate-300">
                                  {topic.description && (
                                    <p className="leading-relaxed break-words">
                                      {pickBilingual(topic.description, lang)}
                                    </p>
                                  )}
                                  {topic.weightage !== undefined && (
                                    <p className="font-semibold">
                                      {t(lang, 'examHub.syllabus.weightageLabel')}:{' '}
                                      {topic.weightage}
                                    </p>
                                  )}
                                  {topic.subtopics && topic.subtopics.length > 0 && (
                                    <div>
                                      <p className="font-semibold">
                                        {t(lang, 'examHub.syllabus.subtopicsLabel')}:
                                      </p>
                                      <ul className="mt-1 list-disc space-y-0.5 pl-4">
                                        {topic.subtopics.map((subtopic, idx) => (
                                          <li key={idx} className="break-words">
                                            {pickBilingual(subtopic, lang)}
                                          </li>
                                        ))}
                                      </ul>
                                    </div>
                                  )}
                                </div>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      {(syllabus.source_url || syllabus.last_verified) && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-300">
          {syllabus.source_url && (
            <a
              href={syllabus.source_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center font-semibold text-blue-700 hover:underline dark:text-blue-300"
            >
              {t(lang, 'citations.officialSource')} ↗
            </a>
          )}
          {syllabus.last_verified && (
            <span>
              {t(lang, 'citations.lastVerified')}: <strong>{syllabus.last_verified}</strong>
            </span>
          )}
        </div>
      )}
    </div>
  );
}
