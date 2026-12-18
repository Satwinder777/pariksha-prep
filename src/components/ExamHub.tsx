import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import SyllabusTree from '@/components/SyllabusTree';
import {
  DEFAULT_LANGUAGE,
  LANG_CHANGE_EVENT,
  getSavedLanguage,
  pickBilingual,
  t,
} from '@/lib/i18n';
import type { LanguageCode } from '@/types/common';
import type { Exam } from '@/types/exam';
import type { Syllabus } from '@/types/syllabus';

export type ExamHubTabId =
  'overview' | 'syllabus' | 'notes' | 'practice' | 'mock-tests' | 'pyps' | 'updates';

interface TabDefinition {
  id: ExamHubTabId;
  i18nKey: string;
}

const EXAM_HUB_TABS: readonly TabDefinition[] = [
  { id: 'overview', i18nKey: 'examHub.tabs.overview' },
  { id: 'syllabus', i18nKey: 'examHub.tabs.syllabus' },
  { id: 'notes', i18nKey: 'examHub.tabs.notes' },
  { id: 'practice', i18nKey: 'examHub.tabs.practice' },
  { id: 'mock-tests', i18nKey: 'examHub.tabs.mockTests' },
  { id: 'pyps', i18nKey: 'examHub.tabs.pyps' },
  { id: 'updates', i18nKey: 'examHub.tabs.updates' },
] as const;

export interface ExamHubProps {
  exam: Exam;
  syllabus: Syllabus | null;
}

function isValidTabId(value: string | null | undefined): value is ExamHubTabId {
  if (!value) {
    return false;
  }
  return EXAM_HUB_TABS.some((tab) => tab.id === value);
}

function resolveTabFromUrl(): ExamHubTabId {
  if (typeof window === 'undefined') {
    return 'overview';
  }
  const params = new URLSearchParams(window.location.search);
  const tabParam = params.get('tab');
  if (isValidTabId(tabParam)) {
    return tabParam;
  }
  const hash = window.location.hash.replace(/^#/, '').replace(/^tab-/, '');
  if (isValidTabId(hash)) {
    return hash;
  }
  return 'overview';
}

interface SourceFooterProps {
  source?: string;
  sourceUrl?: string;
  lastVerified?: string;
  lang: LanguageCode;
}

function SourceCitationFooter({ source, sourceUrl, lastVerified, lang }: SourceFooterProps) {
  if (!sourceUrl && !lastVerified) {
    return null;
  }

  const sourceLabel = source
    ? `${t(lang, 'citations.officialSource')}: ${source}`
    : t(lang, 'citations.officialSource');

  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-slate-200 pt-3 text-xs text-slate-700 dark:border-slate-800 dark:text-slate-300">
      {sourceUrl && (
        <a
          href={sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[44px] items-center font-semibold break-words text-blue-700 hover:underline dark:text-blue-300"
        >
          {sourceLabel} ↗
        </a>
      )}
      {lastVerified && (
        <span>
          {t(lang, 'citations.lastVerified')}: <strong>{lastVerified}</strong>
        </span>
      )}
    </div>
  );
}

export default function ExamHub({ exam, syllabus }: ExamHubProps) {
  const [lang, setLang] = useState<LanguageCode>(DEFAULT_LANGUAGE);
  const [activeTab, setActiveTab] = useState<ExamHubTabId>('overview');
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  useEffect(() => {
    setLang(getSavedLanguage());
    setActiveTab(resolveTabFromUrl());

    const handleLangChange = (event: Event) => {
      const custom = event as CustomEvent<{ lang: LanguageCode }>;
      if (custom.detail?.lang) {
        setLang(custom.detail.lang);
      }
    };

    const handleLocationChange = () => {
      setActiveTab(resolveTabFromUrl());
    };

    window.addEventListener(LANG_CHANGE_EVENT, handleLangChange);
    window.addEventListener('popstate', handleLocationChange);
    window.addEventListener('hashchange', handleLocationChange);
    return () => {
      window.removeEventListener(LANG_CHANGE_EVENT, handleLangChange);
      window.removeEventListener('popstate', handleLocationChange);
      window.removeEventListener('hashchange', handleLocationChange);
    };
  }, []);

  const selectTab = (tabId: ExamHubTabId) => {
    setActiveTab(tabId);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('tab', tabId);
      url.hash = '';
      window.history.replaceState(null, '', url.toString());
    }
  };

  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let nextIndex: number | null = null;
    if (event.key === 'ArrowRight') {
      nextIndex = (index + 1) % EXAM_HUB_TABS.length;
    } else if (event.key === 'ArrowLeft') {
      nextIndex = (index - 1 + EXAM_HUB_TABS.length) % EXAM_HUB_TABS.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = EXAM_HUB_TABS.length - 1;
    }

    if (nextIndex !== null) {
      event.preventDefault();
      const targetTab = EXAM_HUB_TABS[nextIndex];
      if (targetTab) {
        selectTab(targetTab.id);
        tabRefs.current[nextIndex]?.focus();
      }
    }
  };

  const vacanciesText =
    typeof exam.eligibility.vacancies === 'number'
      ? String(exam.eligibility.vacancies)
      : pickBilingual(exam.eligibility.vacancies, lang);

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 dark:border-slate-800">
        <div
          role="tablist"
          aria-label={t(lang, 'examHub.tabsAria')}
          className="flex flex-wrap gap-1.5 pb-2"
        >
          {EXAM_HUB_TABS.map((tab, index) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                ref={(el) => {
                  tabRefs.current[index] = el;
                }}
                type="button"
                role="tab"
                id={`exam-tab-${tab.id}`}
                aria-selected={isActive}
                aria-controls={`exam-panel-${tab.id}`}
                tabIndex={isActive ? 0 : -1}
                data-testid={`exam-tab-${tab.id}`}
                onClick={() => selectTab(tab.id)}
                onKeyDown={(event) => handleTabKeyDown(event, index)}
                className={`inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-lg px-3.5 text-sm font-semibold transition-colors ${
                  isActive
                    ? 'bg-blue-700 text-white shadow-xs dark:bg-blue-500 dark:text-slate-950'
                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'
                }`}
              >
                {t(lang, tab.i18nKey)}
              </button>
            );
          })}
        </div>
      </div>

      {/* Overview Panel */}
      <section
        role="tabpanel"
        id="exam-panel-overview"
        aria-labelledby="exam-tab-overview"
        hidden={activeTab !== 'overview'}
        data-testid="exam-panel-overview"
        className="space-y-6"
      >
        {exam.description && (
          <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-50">
              {t(lang, 'examHub.overview.descriptionHeading')}
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed break-words text-slate-700 sm:text-base dark:text-slate-300">
              {pickBilingual(exam.description, lang)}
            </p>
            <SourceCitationFooter
              sourceUrl={exam.source_url}
              lastVerified={exam.last_verified}
              lang={lang}
            />
          </article>
        )}

        <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-50">
            {t(lang, 'examHub.overview.eligibilityHeading')}
          </h2>

          <dl className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/60">
              <dt className="text-xs font-bold tracking-wide text-slate-600 uppercase dark:text-slate-300">
                {t(lang, 'examHub.overview.ageLabel')}
              </dt>
              <dd className="mt-1.5 text-sm leading-relaxed break-words text-slate-900 dark:text-slate-100">
                {pickBilingual(exam.eligibility.age, lang)}
              </dd>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/60">
              <dt className="text-xs font-bold tracking-wide text-slate-600 uppercase dark:text-slate-300">
                {t(lang, 'examHub.overview.vacanciesLabel')}
              </dt>
              <dd className="mt-1.5 text-sm leading-relaxed break-words text-slate-900 dark:text-slate-100">
                {vacanciesText}
              </dd>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 md:col-span-2 dark:border-slate-800 dark:bg-slate-950/60">
              <dt className="text-xs font-bold tracking-wide text-slate-600 uppercase dark:text-slate-300">
                {t(lang, 'examHub.overview.qualificationLabel')}
              </dt>
              <dd className="mt-1.5 text-sm leading-relaxed break-words text-slate-900 dark:text-slate-100">
                {pickBilingual(exam.eligibility.qualification, lang)}
              </dd>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/60">
              <dt className="text-xs font-bold tracking-wide text-slate-600 uppercase dark:text-slate-300">
                {t(lang, 'examHub.overview.feeLabel')}
              </dt>
              <dd className="mt-1.5 text-sm leading-relaxed break-words text-slate-900 dark:text-slate-100">
                {pickBilingual(exam.eligibility.fee, lang)}
              </dd>
            </div>

            {exam.eligibility.nationality && (
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/60">
                <dt className="text-xs font-bold tracking-wide text-slate-600 uppercase dark:text-slate-300">
                  {t(lang, 'examHub.overview.nationalityLabel')}
                </dt>
                <dd className="mt-1.5 text-sm leading-relaxed break-words text-slate-900 dark:text-slate-100">
                  {pickBilingual(exam.eligibility.nationality, lang)}
                </dd>
              </div>
            )}
          </dl>

          <SourceCitationFooter
            source={exam.eligibility.source}
            sourceUrl={exam.eligibility.source_url}
            lastVerified={exam.eligibility.last_verified}
            lang={lang}
          />
        </article>

        <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-50">
            {t(lang, 'examHub.overview.patternHeading')}
          </h2>

          <div className="mt-4 space-y-5">
            {exam.stages.map((stage) => {
              const stageQuestions = stage.sections.reduce((acc, s) => acc + s.questions, 0);
              const stageMarks = stage.sections.reduce(
                (acc, s) => acc + s.questions * s.marks_per_q,
                0,
              );

              return (
                <div
                  key={stage.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/50"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <h3 className="text-base font-bold break-words text-slate-900 sm:text-lg dark:text-slate-50">
                      {stage.name ? pickBilingual(stage.name, lang) : stage.id}
                    </h3>
                    <div className="flex flex-wrap gap-2 text-xs font-semibold">
                      <span className="rounded-md bg-blue-100 px-2.5 py-1 text-blue-900 dark:bg-blue-950 dark:text-blue-200">
                        {t(lang, 'examHub.overview.stageDuration')}: {stage.duration_min}{' '}
                        {t(lang, 'examHub.overview.table.minutes')}
                      </span>
                      <span className="rounded-md bg-slate-200 px-2.5 py-1 text-slate-900 dark:bg-slate-800 dark:text-slate-100">
                        {t(lang, 'examHub.overview.stageTotalQuestions')}: {stageQuestions}
                      </span>
                      <span className="rounded-md bg-slate-200 px-2.5 py-1 text-slate-900 dark:bg-slate-800 dark:text-slate-100">
                        {t(lang, 'examHub.overview.stageTotalMarks')}: {stageMarks}
                      </span>
                    </div>
                  </div>

                  <p className="mt-2 text-xs font-medium text-slate-600 dark:text-slate-300">
                    {stage.sectional_timing
                      ? t(lang, 'examHub.overview.sectionalTimingYes')
                      : t(lang, 'examHub.overview.sectionalTimingNo')}
                    {stage.sectional_lock
                      ? ` · ${t(lang, 'examHub.overview.sectionalLockNote')}`
                      : ''}
                  </p>

                  <ul className="mt-3 space-y-2.5 sm:hidden">
                    {stage.sections.map((section) => {
                      const negText =
                        section.negative === 0
                          ? t(lang, 'examHub.overview.table.noNegative')
                          : `-${section.negative}`;
                      return (
                        <li
                          key={section.id}
                          className="rounded-lg border border-slate-200 bg-white p-3 text-xs dark:border-slate-800 dark:bg-slate-900"
                        >
                          <p className="text-sm font-semibold break-words text-slate-900 dark:text-slate-100">
                            {pickBilingual(section.name, lang)}
                          </p>
                          <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1.5 text-slate-700 dark:text-slate-300">
                            <div>
                              <dt className="font-medium">
                                {t(lang, 'examHub.overview.table.questions')}
                              </dt>
                              <dd className="font-bold text-slate-900 tabular-nums dark:text-slate-100">
                                {section.questions}
                              </dd>
                            </div>
                            <div>
                              <dt className="font-medium">
                                {t(lang, 'examHub.overview.table.marksPerQ')}
                              </dt>
                              <dd className="font-bold text-slate-900 tabular-nums dark:text-slate-100">
                                {section.marks_per_q}
                              </dd>
                            </div>
                            <div>
                              <dt className="font-medium">
                                {t(lang, 'examHub.overview.table.totalMarks')}
                              </dt>
                              <dd className="font-bold text-slate-900 tabular-nums dark:text-slate-100">
                                {section.questions * section.marks_per_q}
                              </dd>
                            </div>
                            <div>
                              <dt className="font-medium">
                                {t(lang, 'examHub.overview.table.negativeMarking')}
                              </dt>
                              <dd className="font-bold text-slate-900 tabular-nums dark:text-slate-100">
                                {negText}
                              </dd>
                            </div>
                            {stage.sectional_timing && section.duration_min !== undefined && (
                              <div className="col-span-2">
                                <dt className="font-medium">
                                  {t(lang, 'examHub.overview.table.duration')}
                                </dt>
                                <dd className="font-bold text-slate-900 tabular-nums dark:text-slate-100">
                                  {section.duration_min} {t(lang, 'examHub.overview.table.minutes')}
                                </dd>
                              </div>
                            )}
                          </dl>
                        </li>
                      );
                    })}
                  </ul>

                  <div className="mt-3 hidden rounded-lg border border-slate-200 bg-white sm:block dark:border-slate-800 dark:bg-slate-900">
                    <table className="w-full border-collapse text-left text-sm">
                      <thead className="border-b border-slate-200 bg-slate-100 text-xs font-bold text-slate-800 uppercase dark:border-slate-800 dark:bg-slate-800 dark:text-slate-200">
                        <tr>
                          <th scope="col" className="px-3 py-2.5">
                            {t(lang, 'examHub.overview.table.section')}
                          </th>
                          <th scope="col" className="px-3 py-2.5 text-right">
                            {t(lang, 'examHub.overview.table.questions')}
                          </th>
                          <th scope="col" className="px-3 py-2.5 text-right">
                            {t(lang, 'examHub.overview.table.marksPerQ')}
                          </th>
                          <th scope="col" className="px-3 py-2.5 text-right">
                            {t(lang, 'examHub.overview.table.totalMarks')}
                          </th>
                          <th scope="col" className="px-3 py-2.5 text-right">
                            {t(lang, 'examHub.overview.table.negativeMarking')}
                          </th>
                          {stage.sectional_timing && (
                            <th scope="col" className="px-3 py-2.5 text-right">
                              {t(lang, 'examHub.overview.table.duration')}
                            </th>
                          )}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                        {stage.sections.map((section) => (
                          <tr key={section.id} className="text-slate-800 dark:text-slate-200">
                            <td className="px-3 py-2.5 font-medium break-words">
                              {pickBilingual(section.name, lang)}
                            </td>
                            <td className="px-3 py-2.5 text-right tabular-nums">
                              {section.questions}
                            </td>
                            <td className="px-3 py-2.5 text-right tabular-nums">
                              {section.marks_per_q}
                            </td>
                            <td className="px-3 py-2.5 text-right font-semibold tabular-nums">
                              {section.questions * section.marks_per_q}
                            </td>
                            <td className="px-3 py-2.5 text-right tabular-nums">
                              {section.negative === 0
                                ? t(lang, 'examHub.overview.table.noNegative')
                                : `-${section.negative}`}
                            </td>
                            {stage.sectional_timing && (
                              <td className="px-3 py-2.5 text-right tabular-nums">
                                {section.duration_min !== undefined
                                  ? `${section.duration_min} ${t(lang, 'examHub.overview.table.minutes')}`
                                  : '—'}
                              </td>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })}
          </div>

          <SourceCitationFooter
            sourceUrl={exam.source_url}
            lastVerified={exam.last_verified}
            lang={lang}
          />
        </article>

        <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-50">
            {t(lang, 'examHub.overview.importantDatesHeading')}
          </h2>

          {!exam.important_dates || exam.important_dates.length === 0 ? (
            <p className="mt-3 text-sm text-slate-700 dark:text-slate-300">
              {t(lang, 'examHub.overview.noImportantDates')}
            </p>
          ) : (
            <ul className="mt-4 space-y-3">
              {exam.important_dates.map((item) => {
                const isTodo = item.date.startsWith('TODO-CONTENT');
                return (
                  <li
                    key={item.id}
                    className={`rounded-lg border p-4 ${
                      isTodo
                        ? 'border-amber-300 bg-amber-50 dark:border-amber-700/80 dark:bg-amber-950/40'
                        : 'border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950/60'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <p className="min-w-0 flex-1 text-sm font-bold break-words text-slate-900 dark:text-slate-100">
                        {pickBilingual(item.label, lang)}
                      </p>
                      {isTodo ? (
                        <span className="inline-flex max-w-full items-center rounded-md border border-amber-400 bg-amber-100 px-2.5 py-0.5 text-xs font-bold break-words whitespace-normal text-amber-950 dark:border-amber-600 dark:bg-amber-900/70 dark:text-amber-100">
                          {t(lang, 'examHub.overview.todoNoticeTitle')}
                        </span>
                      ) : (
                        <time
                          dateTime={item.date}
                          className="inline-flex shrink-0 items-center rounded-md bg-blue-100 px-2.5 py-0.5 text-xs font-bold text-blue-900 tabular-nums dark:bg-blue-950 dark:text-blue-200"
                        >
                          {item.date}
                        </time>
                      )}
                    </div>

                    {isTodo && (
                      <div className="mt-2 space-y-1 text-xs leading-relaxed break-words text-amber-950 dark:text-amber-100">
                        <p className="font-semibold">{item.date}</p>
                        <p>{t(lang, 'examHub.overview.todoNoticeHelp')}</p>
                      </div>
                    )}

                    <SourceCitationFooter
                      source={item.source}
                      sourceUrl={item.source_url}
                      lastVerified={item.last_verified}
                      lang={lang}
                    />
                  </li>
                );
              })}
            </ul>
          )}
        </article>

        <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-50">
            {t(lang, 'examHub.overview.officialLinksHeading')}
          </h2>

          <ul className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            {exam.important_links.map((link, index) => (
              <li
                key={link.id ?? `${link.url}-${index}`}
                className="flex flex-col justify-between rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/60"
              >
                <div className="space-y-2">
                  <span className="inline-flex items-center rounded-md bg-slate-200 px-2.5 py-0.5 text-xs font-semibold text-slate-800 dark:bg-slate-800 dark:text-slate-200">
                    {t(lang, `examHub.overview.linkKinds.${link.kind ?? 'other'}`)}
                  </span>
                  <h3 className="text-sm font-bold break-words text-slate-900 sm:text-base dark:text-slate-100">
                    {pickBilingual(link.label, lang)}
                  </h3>
                </div>

                <div className="mt-3">
                  <a
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-800 dark:bg-blue-500 dark:text-slate-950 dark:hover:bg-blue-400"
                  >
                    {t(lang, 'examHub.overview.openExternalLink')} ↗
                  </a>

                  <SourceCitationFooter
                    source={link.source}
                    sourceUrl={link.source_url}
                    lastVerified={link.last_verified}
                    lang={lang}
                  />
                </div>
              </li>
            ))}
          </ul>
        </article>
      </section>

      {/* Syllabus Panel */}
      <section
        role="tabpanel"
        id="exam-panel-syllabus"
        aria-labelledby="exam-tab-syllabus"
        hidden={activeTab !== 'syllabus'}
        data-testid="exam-panel-syllabus"
        className="space-y-4"
      >
        <div className="space-y-1">
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-50">
            {t(lang, 'examHub.syllabus.heading')}
          </h2>
          <p className="text-sm text-slate-700 dark:text-slate-300">
            {t(lang, 'examHub.syllabus.subheading')}
          </p>
        </div>

        {syllabus ? (
          <SyllabusTree syllabus={syllabus} lang={lang} />
        ) : (
          <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
            {t(lang, 'examHub.syllabus.noSyllabus')}
          </div>
        )}
      </section>

      {/* Notes Panel (Phase 2) */}
      <section
        role="tabpanel"
        id="exam-panel-notes"
        aria-labelledby="exam-tab-notes"
        hidden={activeTab !== 'notes'}
        data-testid="exam-panel-notes"
      >
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <span className="inline-flex items-center rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-900 dark:border-blue-800 dark:bg-blue-950 dark:text-blue-200">
            {t(lang, 'examHub.upcoming.phase2Badge')}
          </span>
          <h2 className="mt-3 text-xl font-bold text-slate-900 dark:text-slate-50">
            {t(lang, 'examHub.upcoming.notesTitle')}
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-700 dark:text-slate-300">
            {t(lang, 'examHub.upcoming.notesBody')}
          </p>
          <button
            type="button"
            onClick={() => selectTab('syllabus')}
            className="mt-5 inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-lg bg-blue-700 px-4 text-sm font-semibold text-white transition-colors hover:bg-blue-800 dark:bg-blue-500 dark:text-slate-950 dark:hover:bg-blue-400"
          >
            {t(lang, 'examHub.upcoming.notesCta')}
          </button>
        </div>
      </section>

      {/* Practice Panel (Phase 2) */}
      <section
        role="tabpanel"
        id="exam-panel-practice"
        aria-labelledby="exam-tab-practice"
        hidden={activeTab !== 'practice'}
        data-testid="exam-panel-practice"
      >
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <span className="inline-flex items-center rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-900 dark:border-blue-800 dark:bg-blue-950 dark:text-blue-200">
            {t(lang, 'examHub.upcoming.phase2Badge')}
          </span>
          <h2 className="mt-3 text-xl font-bold text-slate-900 dark:text-slate-50">
            {t(lang, 'examHub.upcoming.practiceTitle')}
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-700 dark:text-slate-300">
            {t(lang, 'examHub.upcoming.practiceBody')}
          </p>
          <button
            type="button"
            onClick={() => selectTab('syllabus')}
            className="mt-5 inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-lg bg-blue-700 px-4 text-sm font-semibold text-white transition-colors hover:bg-blue-800 dark:bg-blue-500 dark:text-slate-950 dark:hover:bg-blue-400"
          >
            {t(lang, 'examHub.upcoming.practiceCta')}
          </button>
        </div>
      </section>

      {/* Mock Tests Panel (Phase 3) */}
      <section
        role="tabpanel"
        id="exam-panel-mock-tests"
        aria-labelledby="exam-tab-mock-tests"
        hidden={activeTab !== 'mock-tests'}
        data-testid="exam-panel-mock-tests"
      >
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <span className="inline-flex items-center rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-950 dark:border-amber-700 dark:bg-amber-950/60 dark:text-amber-100">
            {t(lang, 'examHub.upcoming.phase3Badge')}
          </span>
          <h2 className="mt-3 text-xl font-bold text-slate-900 dark:text-slate-50">
            {t(lang, 'examHub.upcoming.mockTestsTitle')}
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-700 dark:text-slate-300">
            {t(lang, 'examHub.upcoming.mockTestsBody')}
          </p>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            {t(lang, 'examHub.upcoming.mockTestsPatternNote')}
          </p>
          <button
            type="button"
            onClick={() => selectTab('overview')}
            className="mt-5 inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-lg bg-blue-700 px-4 text-sm font-semibold text-white transition-colors hover:bg-blue-800 dark:bg-blue-500 dark:text-slate-950 dark:hover:bg-blue-400"
          >
            {t(lang, 'examHub.upcoming.mockTestsCta')}
          </button>
        </div>
      </section>

      {/* PYPs Panel (Phase 3) */}
      <section
        role="tabpanel"
        id="exam-panel-pyps"
        aria-labelledby="exam-tab-pyps"
        hidden={activeTab !== 'pyps'}
        data-testid="exam-panel-pyps"
      >
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <span className="inline-flex items-center rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-950 dark:border-amber-700 dark:bg-amber-950/60 dark:text-amber-100">
            {t(lang, 'examHub.upcoming.phase3Badge')}
          </span>
          <h2 className="mt-3 text-xl font-bold text-slate-900 dark:text-slate-50">
            {t(lang, 'examHub.upcoming.pypsTitle')}
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-700 dark:text-slate-300">
            {t(lang, 'examHub.upcoming.pypsBody')}
          </p>
          <button
            type="button"
            onClick={() => selectTab('overview')}
            className="mt-5 inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-lg bg-blue-700 px-4 text-sm font-semibold text-white transition-colors hover:bg-blue-800 dark:bg-blue-500 dark:text-slate-950 dark:hover:bg-blue-400"
          >
            {t(lang, 'examHub.upcoming.pypsCta')}
          </button>
        </div>
      </section>

      {/* Updates Panel (Phase 5) */}
      <section
        role="tabpanel"
        id="exam-panel-updates"
        aria-labelledby="exam-tab-updates"
        hidden={activeTab !== 'updates'}
        data-testid="exam-panel-updates"
      >
        <div className="space-y-5 rounded-xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div>
            <span className="inline-flex items-center rounded-full border border-purple-200 bg-purple-50 px-3 py-1 text-xs font-semibold text-purple-900 dark:border-purple-800 dark:bg-purple-950 dark:text-purple-200">
              {t(lang, 'examHub.upcoming.phase5Badge')}
            </span>
            <h2 className="mt-3 text-xl font-bold text-slate-900 dark:text-slate-50">
              {t(lang, 'examHub.upcoming.updatesTitle')}
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-700 dark:text-slate-300">
              {t(lang, 'examHub.upcoming.updatesBody')}
            </p>
            <button
              type="button"
              onClick={() => selectTab('overview')}
              className="mt-4 inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-lg bg-blue-700 px-4 text-sm font-semibold text-white transition-colors hover:bg-blue-800 dark:bg-blue-500 dark:text-slate-950 dark:hover:bg-blue-400"
            >
              {t(lang, 'examHub.upcoming.updatesCta')}
            </button>
          </div>

          <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-50">
              {t(lang, 'examHub.upcoming.updatesLinksHeading')}
            </h3>
            <ul className="mt-3 space-y-2.5">
              {exam.important_links.map((link, index) => (
                <li
                  key={link.id ?? `${link.url}-${index}`}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950/60"
                >
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <p className="text-sm font-semibold break-words text-slate-900 dark:text-slate-100">
                      {pickBilingual(link.label, lang)}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      {t(lang, 'citations.lastVerified')}: <strong>{link.last_verified}</strong>
                    </p>
                  </div>
                  <a
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-lg border border-blue-700 px-3 text-sm font-semibold text-blue-700 transition-colors hover:bg-blue-50 dark:border-blue-400 dark:text-blue-300 dark:hover:bg-blue-950/50"
                  >
                    {t(lang, 'examHub.overview.openExternalLink')} ↗
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}
