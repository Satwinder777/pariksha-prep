import fs from 'node:fs';
import path from 'node:path';
import type { ExamCategory } from '@/types/common';
import type { Exam } from '@/types/exam';
import type { Syllabus } from '@/types/syllabus';

export interface CategoryMeta {
  id: ExamCategory;
  i18nKey: 'bank' | 'ssc' | 'railway' | 'teaching' | 'policeDefence' | 'engineering';
  accentClass: string;
}

export const EXAM_CATEGORIES: readonly CategoryMeta[] = [
  {
    id: 'bank',
    i18nKey: 'bank',
    accentClass: 'bg-blue-100 text-blue-900 dark:bg-blue-950 dark:text-blue-200',
  },
  {
    id: 'ssc',
    i18nKey: 'ssc',
    accentClass: 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200',
  },
  {
    id: 'railway',
    i18nKey: 'railway',
    accentClass: 'bg-amber-100 text-amber-950 dark:bg-amber-950 dark:text-amber-200',
  },
  {
    id: 'teaching',
    i18nKey: 'teaching',
    accentClass: 'bg-purple-100 text-purple-900 dark:bg-purple-950 dark:text-purple-200',
  },
  {
    id: 'police-defence',
    i18nKey: 'policeDefence',
    accentClass: 'bg-rose-100 text-rose-900 dark:bg-rose-950 dark:text-rose-200',
  },
  {
    id: 'engineering',
    i18nKey: 'engineering',
    accentClass: 'bg-cyan-100 text-cyan-900 dark:bg-cyan-950 dark:text-cyan-200',
  },
] as const;

export interface ExamWithSyllabus {
  exam: Exam;
  syllabus: Syllabus | null;
}

const EXAMS_CONTENT_DIR = path.resolve(process.cwd(), 'content', 'exams');

function readJsonFile<T>(filePath: string): T | null {
  if (!fs.existsSync(filePath)) {
    return null;
  }
  const raw = fs.readFileSync(filePath, 'utf-8');
  return JSON.parse(raw) as T;
}

export function isValidExamCategory(value: string): value is ExamCategory {
  return EXAM_CATEGORIES.some((cat) => cat.id === value);
}

export function getCategoryMeta(category: ExamCategory): CategoryMeta {
  const found = EXAM_CATEGORIES.find((cat) => cat.id === category);
  if (!found) {
    throw new Error(`Unknown exam category: ${category}`);
  }
  return found;
}

/**
 * Loads all non-draft exams from `content/exams/<exam-id>/exam.json` at build time.
 */
export function getPublishedExams(): Exam[] {
  if (!fs.existsSync(EXAMS_CONTENT_DIR)) {
    return [];
  }

  const entries = fs.readdirSync(EXAMS_CONTENT_DIR, { withFileTypes: true });
  const exams: Exam[] = [];

  for (const entry of entries) {
    if (!entry.isDirectory()) {
      continue;
    }

    const examPath = path.join(EXAMS_CONTENT_DIR, entry.name, 'exam.json');
    const exam = readJsonFile<Exam>(examPath);
    if (!exam || exam.status === 'draft') {
      continue;
    }

    exams.push(exam);
  }

  return exams.sort((a, b) => a.name.en.localeCompare(b.name.en));
}

/**
 * Returns all published exams belonging to the requested category.
 */
export function getExamsByCategory(category: ExamCategory): Exam[] {
  return getPublishedExams().filter((exam) => exam.category === category);
}

/**
 * Loads a single published exam and its non-draft syllabus (if present) by exam ID.
 */
export function getExamWithSyllabus(examId: string): ExamWithSyllabus | null {
  if (!/^[a-z0-9-]+$/.test(examId)) {
    return null;
  }

  const examDir = path.join(EXAMS_CONTENT_DIR, examId);
  const exam = readJsonFile<Exam>(path.join(examDir, 'exam.json'));
  if (!exam || exam.status === 'draft') {
    return null;
  }

  const rawSyllabus = readJsonFile<Syllabus>(path.join(examDir, 'syllabus.json'));
  const syllabus = rawSyllabus && rawSyllabus.status !== 'draft' ? rawSyllabus : null;

  return { exam, syllabus };
}

/**
 * Summarizes stage count, total questions, and total duration across an exam's CBT/written stages.
 */
export function getExamStageSummary(exam: Exam): {
  stageCount: number;
  totalQuestions: number;
  totalMarks: number;
  totalDurationMin: number;
} {
  let totalQuestions = 0;
  let totalMarks = 0;
  let totalDurationMin = 0;

  for (const stage of exam.stages) {
    totalDurationMin += stage.duration_min;
    for (const section of stage.sections) {
      totalQuestions += section.questions;
      totalMarks += section.questions * section.marks_per_q;
    }
  }

  return {
    stageCount: exam.stages.length,
    totalQuestions,
    totalMarks,
    totalDurationMin,
  };
}
