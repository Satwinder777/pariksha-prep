import { promises as fs } from 'node:fs';
import path from 'node:path';
import type {
  ContentStatus,
  Difficulty,
  Exam,
  Question,
  QuestionType,
  Syllabus,
  TestDefinition,
} from '../src/types';
import {
  type CurrentAffairsDay,
  type JobsFile,
  currentAffairsDaySchema,
  examSchema,
  jobsFileSchema,
  questionFileSchema,
  syllabusSchema,
  testDefinitionSchema,
} from './schemas';
import { collectJsonFilesRecursive, listSubdirectories, pathExists } from './lib/fs-utils';

interface ExamCoverage {
  exam: Exam;
  syllabus: Syllabus | null;
  questions: Question[];
  tests: TestDefinition[];
}

async function readJsonSafe<T>(
  filePath: string,
  parse: (data: unknown) => { success: true; data: T } | { success: false },
): Promise<T | null> {
  try {
    const raw = JSON.parse(await fs.readFile(filePath, 'utf8')) as unknown;
    const result = parse(raw);
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}

function countBy<T extends string>(items: T[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const item of items) {
    counts[item] = (counts[item] ?? 0) + 1;
  }
  return counts;
}

function formatCountRecord(record: Record<string, number>, order: readonly string[]): string {
  return order.map((key) => `${key}: ${record[key] ?? 0}`).join(', ');
}

function parseDirArg(argv: string[]): string {
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--dir' && argv[i + 1]) {
      return path.resolve(process.cwd(), argv[i + 1]!);
    }
    if (arg?.startsWith('--dir=')) {
      return path.resolve(process.cwd(), arg.slice('--dir='.length));
    }
  }
  return path.resolve(process.cwd(), 'content');
}

async function main(): Promise<void> {
  const contentDir = parseDirArg(process.argv.slice(2));
  if (!(await pathExists(contentDir))) {
    console.error(`Content directory does not exist: ${contentDir}`);
    process.exitCode = 1;
    return;
  }

  const examsDir = path.join(contentDir, 'exams');
  const examDirs = await listSubdirectories(examsDir);
  const coverageByExam = new Map<string, ExamCoverage>();

  for (const examDirName of examDirs) {
    const examPath = path.join(examsDir, examDirName, 'exam.json');
    if (!(await pathExists(examPath))) {
      continue;
    }
    const exam = await readJsonSafe(examPath, (data) => examSchema.safeParse(data));
    if (!exam) {
      continue;
    }
    const syllabusPath = path.join(examsDir, examDirName, 'syllabus.json');
    const syllabus = (await pathExists(syllabusPath))
      ? await readJsonSafe(syllabusPath, (data) => syllabusSchema.safeParse(data))
      : null;

    coverageByExam.set(exam.id, {
      exam,
      syllabus,
      questions: [],
      tests: [],
    });
  }

  const questionFiles = await collectJsonFilesRecursive(path.join(contentDir, 'questions'));
  const allQuestions: Question[] = [];
  for (const qFile of questionFiles) {
    const questions = await readJsonSafe(qFile, (data) => questionFileSchema.safeParse(data));
    if (!questions) {
      continue;
    }
    for (const question of questions) {
      allQuestions.push(question);
      for (const examId of question.exam_ids) {
        coverageByExam.get(examId)?.questions.push(question);
      }
    }
  }

  const testFiles = await collectJsonFilesRecursive(path.join(contentDir, 'tests'));
  const allTests: TestDefinition[] = [];
  for (const tFile of testFiles) {
    const testDef = await readJsonSafe(tFile, (data) => testDefinitionSchema.safeParse(data));
    if (!testDef) {
      continue;
    }
    allTests.push(testDef);
    coverageByExam.get(testDef.exam_id)?.tests.push(testDef);
  }

  const caFiles = await collectJsonFilesRecursive(path.join(contentDir, 'current-affairs'));
  let caItemsCount = 0;
  for (const caFile of caFiles) {
    const caDay: CurrentAffairsDay | null = await readJsonSafe(caFile, (data) =>
      currentAffairsDaySchema.safeParse(data),
    );
    if (caDay) {
      caItemsCount += caDay.items.length;
    }
  }

  const jobsPath = path.join(contentDir, 'jobs', 'jobs.json');
  const jobsFile: JobsFile | null = (await pathExists(jobsPath))
    ? await readJsonSafe(jobsPath, (data) => jobsFileSchema.safeParse(data))
    : null;

  console.log(`=== Pariksha Prep Content Coverage (${contentDir}) ===`);
  console.log(
    `Totals: ${coverageByExam.size} exam(s), ${allQuestions.length} question(s), ${allTests.length} test(s), ${caItemsCount} current-affairs item(s), ${jobsFile?.jobs.length ?? 0} job(s)\n`,
  );

  if (coverageByExam.size === 0) {
    console.log('No valid exams found.');
    return;
  }

  const statusOrder: ContentStatus[] = ['published', 'reviewed', 'draft'];
  const difficultyOrder: Difficulty[] = ['easy', 'medium', 'hard'];
  const typeOrder: QuestionType[] = ['single', 'multi', 'numerical', 'passage'];

  for (const { exam, syllabus, questions, tests } of coverageByExam.values()) {
    console.log(
      `Exam: ${exam.id} — ${exam.name.en} [${exam.category}] (status: ${exam.status ?? 'unspecified'})`,
    );
    console.log(
      `  Stages: ${exam.stages.length} (${exam.stages
        .map(
          (s) =>
            `${s.id}: ${s.sections.reduce((acc, sec) => acc + sec.questions, 0)}q/${s.duration_min}m`,
        )
        .join('; ')})`,
    );

    if (syllabus) {
      const subjectCount = syllabus.subjects.length;
      const chapterCount = syllabus.subjects.reduce((acc, s) => acc + s.chapters.length, 0);
      const topics = syllabus.subjects.flatMap((s) => s.chapters.flatMap((c) => c.topics));
      const questionsByTopic = countBy(questions.map((q) => q.topic_id));

      console.log(
        `  Syllabus: ${subjectCount} subject(s), ${chapterCount} chapter(s), ${topics.length} topic(s)`,
      );
      for (const topic of topics) {
        const qCount = questionsByTopic[topic.id] ?? 0;
        console.log(`    - ${topic.id} (${topic.name.en}): ${qCount} question(s)`);
      }
    } else {
      console.log('  Syllabus: none');
    }

    console.log(`  Questions (${questions.length}):`);
    console.log(
      `    Status:     ${formatCountRecord(countBy(questions.map((q) => q.status)), statusOrder)}`,
    );
    console.log(
      `    Difficulty: ${formatCountRecord(countBy(questions.map((q) => q.difficulty)), difficultyOrder)}`,
    );
    console.log(
      `    Type:       ${formatCountRecord(countBy(questions.map((q) => q.type)), typeOrder)}`,
    );
    console.log(
      `  Tests (${tests.length}): ${tests.length > 0 ? tests.map((t) => `${t.id} (${t.type})`).join(', ') : 'none'}`,
    );
    console.log('');
  }
}

main().catch((err) => {
  console.error('Unexpected error while computing content stats:', err);
  process.exitCode = 1;
});
