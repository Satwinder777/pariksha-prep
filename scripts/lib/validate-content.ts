import { promises as fs } from 'node:fs';
import path from 'node:path';
import type { z } from 'zod';
import type { Exam, Question, Syllabus, TestDefinition } from '../../src/types';
import {
  type CurrentAffairsDay,
  type JobsFile,
  currentAffairsDaySchema,
  examSchema,
  jobsFileSchema,
  questionFileSchema,
  syllabusSchema,
  testDefinitionSchema,
} from '../schemas';
import { collectJsonFilesRecursive, listSubdirectories, pathExists } from './fs-utils';

export type ValidationRule =
  | 'io'
  | 'json-parse'
  | 'schema'
  | 'bilingual'
  | 'answer-mismatch'
  | 'duplicate-id'
  | 'id-path-mismatch'
  | 'missing-reference'
  | 'test-pattern'
  | 'draft-in-prod'
  | 'missing-reviewer';

export interface ValidationIssue {
  file: string;
  rule: ValidationRule;
  path?: string;
  message: string;
}

export interface ValidationSummary {
  exams: number;
  syllabi: number;
  questionFiles: number;
  questions: number;
  tests: number;
  currentAffairsFiles: number;
  currentAffairsItems: number;
  jobs: number;
}

export interface ValidationResult {
  valid: boolean;
  errors: ValidationIssue[];
  warnings: ValidationIssue[];
  summary: ValidationSummary;
}

export interface ValidateContentOptions {
  allowDraft?: boolean;
}

interface ParsedEntry<T> {
  file: string;
  dirName: string;
  data: T;
}

function formatZodPath(segments: ReadonlyArray<PropertyKey>): string {
  let out = '';
  for (const seg of segments) {
    if (typeof seg === 'number') {
      out += `[${seg}]`;
    } else if (typeof seg === 'string') {
      out += out.length === 0 ? seg : `.${seg}`;
    } else {
      out += out.length === 0 ? String(seg) : `.${String(seg)}`;
    }
  }
  return out;
}

function inferSchemaRule(issue: z.core.$ZodIssue): ValidationRule {
  const msg = issue.message;
  if (msg.includes('translation') || msg.includes('lang_only')) {
    return 'bilingual';
  }
  if (
    msg.includes('option') ||
    msg.includes('Numerical') ||
    msg.includes('Single-choice') ||
    msg.includes('Answer')
  ) {
    return 'answer-mismatch';
  }
  return 'schema';
}

async function parseJsonFile<T>(
  contentDir: string,
  filePath: string,
  schema: z.ZodType<T>,
  errors: ValidationIssue[],
): Promise<T | null> {
  const relFile = path.relative(contentDir, filePath) || filePath;
  let rawText: string;
  try {
    rawText = await fs.readFile(filePath, 'utf8');
  } catch (err) {
    errors.push({
      file: relFile,
      rule: 'io',
      message: `Failed to read file: ${err instanceof Error ? err.message : String(err)}`,
    });
    return null;
  }

  let rawJson: unknown;
  try {
    rawJson = JSON.parse(rawText) as unknown;
  } catch (err) {
    errors.push({
      file: relFile,
      rule: 'json-parse',
      message: `Invalid JSON: ${err instanceof Error ? err.message : String(err)}`,
    });
    return null;
  }

  const parsed = schema.safeParse(rawJson);
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const issuePath = formatZodPath(issue.path);
      errors.push({
        file: relFile,
        rule: inferSchemaRule(issue),
        ...(issuePath ? { path: issuePath } : {}),
        message: issue.message,
      });
    }
    return null;
  }

  return parsed.data;
}

function checkDuplicateId(
  seen: Map<string, string>,
  id: string,
  relFile: string,
  entityLabel: string,
  errors: ValidationIssue[],
  path?: string,
): boolean {
  const existingFile = seen.get(id);
  if (existingFile !== undefined) {
    errors.push({
      file: relFile,
      rule: 'duplicate-id',
      ...(path ? { path } : {}),
      message: `Duplicate ${entityLabel} id "${id}" (already defined in ${existingFile})`,
    });
    return false;
  }
  seen.set(id, relFile);
  return true;
}

function checkDraftStatus(
  status: string | undefined,
  allowDraft: boolean,
  relFile: string,
  entityDescription: string,
  errors: ValidationIssue[],
  path = 'status',
): void {
  if (!allowDraft && status === 'draft') {
    errors.push({
      file: relFile,
      rule: 'draft-in-prod',
      path,
      message: `${entityDescription} has status "draft", which is rejected in production mode`,
    });
  }
}

export async function validateContentDirectory(
  contentDir: string,
  options: ValidateContentOptions = {},
): Promise<ValidationResult> {
  const allowDraft = options.allowDraft ?? false;
  const resolvedDir = path.resolve(contentDir);
  const errors: ValidationIssue[] = [];
  const warnings: ValidationIssue[] = [];

  const summary: ValidationSummary = {
    exams: 0,
    syllabi: 0,
    questionFiles: 0,
    questions: 0,
    tests: 0,
    currentAffairsFiles: 0,
    currentAffairsItems: 0,
    jobs: 0,
  };

  if (!(await pathExists(resolvedDir))) {
    errors.push({
      file: resolvedDir,
      rule: 'io',
      message: `Content directory does not exist: ${resolvedDir}`,
    });
    return { valid: false, errors, warnings, summary };
  }

  const stat = await fs.stat(resolvedDir);
  if (!stat.isDirectory()) {
    errors.push({
      file: resolvedDir,
      rule: 'io',
      message: `Content path is not a directory: ${resolvedDir}`,
    });
    return { valid: false, errors, warnings, summary };
  }

  // 1. Load & validate exams and syllabi
  const examsDir = path.join(resolvedDir, 'exams');
  const examDirs = await listSubdirectories(examsDir);

  const examsById = new Map<string, Exam>();
  const seenExamIds = new Map<string, string>();
  const syllabiEntries: ParsedEntry<Syllabus>[] = [];
  const topicIdsByExam = new Map<string, Set<string>>();
  const seenTopicIds = new Map<string, string>();

  for (const examDirName of examDirs) {
    const examFolder = path.join(examsDir, examDirName);
    const examJsonPath = path.join(examFolder, 'exam.json');
    const syllabusJsonPath = path.join(examFolder, 'syllabus.json');

    if (await pathExists(examJsonPath)) {
      const relFile = path.relative(resolvedDir, examJsonPath);
      const exam = await parseJsonFile(resolvedDir, examJsonPath, examSchema, errors);
      if (exam !== null) {
        summary.exams += 1;
        if (exam.id !== examDirName) {
          errors.push({
            file: relFile,
            rule: 'id-path-mismatch',
            path: 'id',
            message: `Exam id "${exam.id}" does not match directory name "${examDirName}"`,
          });
        }
        if (checkDuplicateId(seenExamIds, exam.id, relFile, 'exam', errors, 'id')) {
          examsById.set(exam.id, exam);
        }
        checkDraftStatus(exam.status, allowDraft, relFile, `Exam "${exam.id}"`, errors);
      }
    }

    if (await pathExists(syllabusJsonPath)) {
      const relFile = path.relative(resolvedDir, syllabusJsonPath);
      const syllabus = await parseJsonFile(resolvedDir, syllabusJsonPath, syllabusSchema, errors);
      if (syllabus !== null) {
        summary.syllabi += 1;
        if (syllabus.exam_id !== examDirName) {
          errors.push({
            file: relFile,
            rule: 'id-path-mismatch',
            path: 'exam_id',
            message: `Syllabus exam_id "${syllabus.exam_id}" does not match directory name "${examDirName}"`,
          });
        }
        checkDraftStatus(
          syllabus.status,
          allowDraft,
          relFile,
          `Syllabus for "${syllabus.exam_id}"`,
          errors,
        );
        syllabiEntries.push({ file: relFile, dirName: examDirName, data: syllabus });

        const examTopicIds = topicIdsByExam.get(syllabus.exam_id) ?? new Set<string>();
        for (const [sIdx, subject] of syllabus.subjects.entries()) {
          for (const [cIdx, chapter] of subject.chapters.entries()) {
            for (const [tIdx, topic] of chapter.topics.entries()) {
              const topicPath = `subjects[${sIdx}].chapters[${cIdx}].topics[${tIdx}].id`;
              checkDuplicateId(seenTopicIds, topic.id, relFile, 'topic', errors, topicPath);
              examTopicIds.add(topic.id);
              for (const topicExamId of topic.exam_ids) {
                const set = topicIdsByExam.get(topicExamId) ?? new Set<string>();
                set.add(topic.id);
                topicIdsByExam.set(topicExamId, set);
              }
            }
          }
        }
        topicIdsByExam.set(syllabus.exam_id, examTopicIds);
      }
    }
  }

  for (const entry of syllabiEntries) {
    const syllabus = entry.data;
    if (!examsById.has(syllabus.exam_id)) {
      errors.push({
        file: entry.file,
        rule: 'missing-reference',
        path: 'exam_id',
        message: `Syllabus references unknown exam_id "${syllabus.exam_id}"`,
      });
    } else if (syllabus.stage_id !== undefined) {
      const exam = examsById.get(syllabus.exam_id)!;
      const hasStage = exam.stages.some((stage) => stage.id === syllabus.stage_id);
      if (!hasStage) {
        errors.push({
          file: entry.file,
          rule: 'missing-reference',
          path: 'stage_id',
          message: `Syllabus references unknown stage_id "${syllabus.stage_id}" in exam "${exam.id}"`,
        });
      }
    }

    for (const [idx, extraExamId] of (syllabus.exam_ids ?? []).entries()) {
      if (!examsById.has(extraExamId)) {
        errors.push({
          file: entry.file,
          rule: 'missing-reference',
          path: `exam_ids[${idx}]`,
          message: `Syllabus references unknown exam_id "${extraExamId}"`,
        });
      }
    }
  }

  // 2. Load & validate questions
  const questionsDir = path.join(resolvedDir, 'questions');
  const questionFiles = await collectJsonFilesRecursive(questionsDir);
  summary.questionFiles = questionFiles.length;

  const questionsById = new Map<string, Question>();
  const seenQuestionIds = new Map<string, string>();

  for (const qFile of questionFiles) {
    const relFile = path.relative(resolvedDir, qFile);
    const questions = await parseJsonFile(resolvedDir, qFile, questionFileSchema, errors);
    if (questions === null) {
      continue;
    }

    for (const [qIdx, question] of questions.entries()) {
      summary.questions += 1;
      const prefix = `[${qIdx}]`;

      if (
        checkDuplicateId(seenQuestionIds, question.id, relFile, 'question', errors, `${prefix}.id`)
      ) {
        questionsById.set(question.id, question);
      }

      checkDraftStatus(
        question.status,
        allowDraft,
        relFile,
        `Question "${question.id}"`,
        errors,
        `${prefix}.status`,
      );

      if (question.status === 'published' && question.reviewer === undefined) {
        warnings.push({
          file: relFile,
          rule: 'missing-reviewer',
          path: `${prefix}.reviewer`,
          message: `Published question "${question.id}" has no reviewer assigned`,
        });
      }

      for (const [eIdx, examId] of question.exam_ids.entries()) {
        if (!examsById.has(examId)) {
          errors.push({
            file: relFile,
            rule: 'missing-reference',
            path: `${prefix}.exam_ids[${eIdx}]`,
            message: `Question "${question.id}" references unknown exam_id "${examId}"`,
          });
          continue;
        }

        const examTopics = topicIdsByExam.get(examId);
        if (!examTopics) {
          errors.push({
            file: relFile,
            rule: 'missing-reference',
            path: `${prefix}.topic_id`,
            message: `Question "${question.id}" references exam "${examId}" which has no syllabus.json`,
          });
        } else if (!examTopics.has(question.topic_id)) {
          errors.push({
            file: relFile,
            rule: 'missing-reference',
            path: `${prefix}.topic_id`,
            message: `Question "${question.id}" references unknown topic_id "${question.topic_id}" for exam "${examId}"`,
          });
        }
      }
    }
  }

  // 3. Load & validate tests
  const testsDir = path.join(resolvedDir, 'tests');
  const testFiles = await collectJsonFilesRecursive(testsDir);
  const seenTestIds = new Map<string, string>();
  const testEntries: ParsedEntry<TestDefinition>[] = [];

  for (const tFile of testFiles) {
    const relFile = path.relative(resolvedDir, tFile);
    const testDef = await parseJsonFile(resolvedDir, tFile, testDefinitionSchema, errors);
    if (testDef === null) {
      continue;
    }

    summary.tests += 1;
    checkDuplicateId(seenTestIds, testDef.id, relFile, 'test', errors, 'id');
    checkDraftStatus(testDef.status, allowDraft, relFile, `Test "${testDef.id}"`, errors);
    testEntries.push({ file: relFile, dirName: path.dirname(relFile), data: testDef });
  }

  for (const entry of testEntries) {
    const testDef = entry.data;
    const exam = examsById.get(testDef.exam_id);
    if (!exam) {
      errors.push({
        file: entry.file,
        rule: 'missing-reference',
        path: 'exam_id',
        message: `Test "${testDef.id}" references unknown exam_id "${testDef.exam_id}"`,
      });
      continue;
    }

    const stage = exam.stages.find((s) => s.id === testDef.stage_id);
    if (!stage) {
      errors.push({
        file: entry.file,
        rule: 'missing-reference',
        path: 'stage_id',
        message: `Test "${testDef.id}" references unknown stage_id "${testDef.stage_id}" in exam "${exam.id}"`,
      });
      continue;
    }

    const stageSectionsById = new Map(stage.sections.map((s) => [s.id, s]));

    for (const [sIdx, sectionRef] of testDef.sections.entries()) {
      const stageSection = stageSectionsById.get(sectionRef.section_id);
      if (!stageSection) {
        errors.push({
          file: entry.file,
          rule: 'missing-reference',
          path: `sections[${sIdx}].section_id`,
          message: `Test "${testDef.id}" references unknown section_id "${sectionRef.section_id}" in exam "${exam.id}" stage "${stage.id}"`,
        });
      } else if (sectionRef.question_ids.length !== stageSection.questions) {
        errors.push({
          file: entry.file,
          rule: 'test-pattern',
          path: `sections[${sIdx}].question_ids`,
          message: `Test "${testDef.id}" section "${sectionRef.section_id}" has ${sectionRef.question_ids.length} question(s), expected ${stageSection.questions} per exam "${exam.id}" stage "${stage.id}"`,
        });
      }

      for (const [qIdx, questionId] of sectionRef.question_ids.entries()) {
        const question = questionsById.get(questionId);
        if (!question) {
          errors.push({
            file: entry.file,
            rule: 'missing-reference',
            path: `sections[${sIdx}].question_ids[${qIdx}]`,
            message: `Test "${testDef.id}" section "${sectionRef.section_id}" references unknown question_id "${questionId}"`,
          });
        } else if (!question.exam_ids.includes(testDef.exam_id)) {
          errors.push({
            file: entry.file,
            rule: 'missing-reference',
            path: `sections[${sIdx}].question_ids[${qIdx}]`,
            message: `Test "${testDef.id}" includes question "${questionId}" whose exam_ids [${question.exam_ids.join(', ')}] do not include "${testDef.exam_id}"`,
          });
        }
      }
    }

    if (testDef.type === 'full') {
      const includedSectionIds = new Set(testDef.sections.map((s) => s.section_id));
      for (const stageSection of stage.sections) {
        if (!includedSectionIds.has(stageSection.id)) {
          errors.push({
            file: entry.file,
            rule: 'test-pattern',
            path: 'sections',
            message: `Full test "${testDef.id}" is missing stage section "${stageSection.id}" from exam "${exam.id}" stage "${stage.id}"`,
          });
        }
      }
    }
  }

  // 4. Load & validate current affairs (optional directory)
  const currentAffairsDir = path.join(resolvedDir, 'current-affairs');
  const currentAffairsFiles = await collectJsonFilesRecursive(currentAffairsDir);
  summary.currentAffairsFiles = currentAffairsFiles.length;
  const seenCaItemIds = new Map<string, string>();

  for (const caFile of currentAffairsFiles) {
    const relFile = path.relative(resolvedDir, caFile);
    const caDay: CurrentAffairsDay | null = await parseJsonFile(
      resolvedDir,
      caFile,
      currentAffairsDaySchema,
      errors,
    );
    if (caDay === null) {
      continue;
    }

    checkDraftStatus(
      caDay.status,
      allowDraft,
      relFile,
      `Current affairs file for ${caDay.date}`,
      errors,
    );

    for (const [qIdx, qId] of (caDay.quiz_question_ids ?? []).entries()) {
      if (!questionsById.has(qId)) {
        errors.push({
          file: relFile,
          rule: 'missing-reference',
          path: `quiz_question_ids[${qIdx}]`,
          message: `Current affairs quiz references unknown question_id "${qId}"`,
        });
      }
    }

    for (const [idx, item] of caDay.items.entries()) {
      summary.currentAffairsItems += 1;
      checkDuplicateId(
        seenCaItemIds,
        item.id,
        relFile,
        'current-affairs item',
        errors,
        `items[${idx}].id`,
      );
      checkDraftStatus(
        item.status,
        allowDraft,
        relFile,
        `Current affairs item "${item.id}"`,
        errors,
        `items[${idx}].status`,
      );
      for (const [eIdx, examId] of (item.exam_ids ?? []).entries()) {
        if (!examsById.has(examId)) {
          errors.push({
            file: relFile,
            rule: 'missing-reference',
            path: `items[${idx}].exam_ids[${eIdx}]`,
            message: `Current affairs item "${item.id}" references unknown exam_id "${examId}"`,
          });
        }
      }
      for (const [qIdx, qId] of (item.quiz_question_ids ?? []).entries()) {
        if (!questionsById.has(qId)) {
          errors.push({
            file: relFile,
            rule: 'missing-reference',
            path: `items[${idx}].quiz_question_ids[${qIdx}]`,
            message: `Current affairs item "${item.id}" references unknown question_id "${qId}"`,
          });
        }
      }
    }
  }

  // 5. Load & validate jobs (optional file)
  const jobsFilePath = path.join(resolvedDir, 'jobs', 'jobs.json');
  if (await pathExists(jobsFilePath)) {
    const relFile = path.relative(resolvedDir, jobsFilePath);
    const jobsFile: JobsFile | null = await parseJsonFile(
      resolvedDir,
      jobsFilePath,
      jobsFileSchema,
      errors,
    );
    if (jobsFile !== null) {
      const seenJobIds = new Map<string, string>();
      for (const [idx, job] of jobsFile.jobs.entries()) {
        summary.jobs += 1;
        checkDuplicateId(seenJobIds, job.id, relFile, 'job', errors, `jobs[${idx}].id`);
        checkDraftStatus(
          job.status,
          allowDraft,
          relFile,
          `Job alert "${job.id}"`,
          errors,
          `jobs[${idx}].status`,
        );
        if (job.exam_id !== undefined && !examsById.has(job.exam_id)) {
          errors.push({
            file: relFile,
            rule: 'missing-reference',
            path: `jobs[${idx}].exam_id`,
            message: `Job alert "${job.id}" references unknown exam_id "${job.exam_id}"`,
          });
        }
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    summary,
  };
}
