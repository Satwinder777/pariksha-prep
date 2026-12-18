import { existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { validateContentDirectory } from '../scripts/lib/validate-content';

const FIXTURES_ROOT = path.resolve(process.cwd(), 'tests/fixtures');

function fixtureDir(name: string): string {
  return path.join(FIXTURES_ROOT, name);
}

describe('content validator positive and negative fixtures', () => {
  it('validates the repository content directory with launch exams and zero errors', async () => {
    const result = await validateContentDirectory('content');

    expect(result.valid).toBe(true);
    expect(result.errors).toEqual([]);
    expect(result.summary.exams).toBeGreaterThanOrEqual(2);
    expect(result.summary.syllabi).toBeGreaterThanOrEqual(2);
    expect(
      existsSync(path.resolve(process.cwd(), 'content/exams/punjab-police-constable/exam.json')),
    ).toBe(true);
    expect(
      existsSync(
        path.resolve(process.cwd(), 'content/exams/chandigarh-police-constable-it/exam.json'),
      ),
    ).toBe(true);
  });

  it('validates the complete synthetic sample fixture (exam + syllabus + questions + test)', async () => {
    const result = await validateContentDirectory(fixtureDir('valid-sample'));

    expect(result.valid).toBe(true);
    expect(result.errors).toEqual([]);
    expect(result.summary).toMatchObject({
      exams: 1,
      syllabi: 1,
      questions: 4,
      tests: 1,
    });
  });

  it('rejects missing Hindi translation when lang_only is not set', async () => {
    const result = await validateContentDirectory(fixtureDir('missing-hindi'));

    expect(result.valid).toBe(false);
    expect(result.errors.some((issue) => issue.rule === 'bilingual')).toBe(true);
  });

  it('rejects questions referencing an unknown topic_id', async () => {
    const result = await validateContentDirectory(fixtureDir('unknown-topic'));

    expect(result.valid).toBe(false);
    expect(
      result.errors.some(
        (issue) =>
          issue.rule === 'missing-reference' && issue.message.includes('nonexistent-topic-id'),
      ),
    ).toBe(true);
  });

  it('rejects invalid MCQ answer option IDs not present in options', async () => {
    const result = await validateContentDirectory(fixtureDir('invalid-answer-option'));

    expect(result.valid).toBe(false);
    expect(
      result.errors.some(
        (issue) => issue.rule === 'answer-mismatch' && issue.message.includes('"z"'),
      ),
    ).toBe(true);
  });

  it('rejects status: "draft" in production mode and allows it when allowDraft is true', async () => {
    const prodResult = await validateContentDirectory(fixtureDir('draft-in-prod'));
    expect(prodResult.valid).toBe(false);
    expect(prodResult.errors.some((issue) => issue.rule === 'draft-in-prod')).toBe(true);

    const draftResult = await validateContentDirectory(fixtureDir('draft-in-prod'), {
      allowDraft: true,
    });
    expect(draftResult.valid).toBe(true);
    expect(draftResult.errors).toEqual([]);
  });

  it('rejects a test whose section question count mismatches the exam pattern', async () => {
    const result = await validateContentDirectory(fixtureDir('mismatched-test-count'));

    expect(result.valid).toBe(false);
    expect(
      result.errors.some(
        (issue) => issue.rule === 'test-pattern' && issue.message.includes('sample-section-one'),
      ),
    ).toBe(true);
  });

  it('exits non-zero when running the CLI validator on a broken fixture', () => {
    const proc = spawnSync(
      'npx',
      ['tsx', 'scripts/content-validate.ts', '--dir', 'tests/fixtures/missing-hindi'],
      {
        cwd: process.cwd(),
        encoding: 'utf8',
        shell: process.platform === 'win32',
      },
    );

    expect(proc.status).not.toBe(0);
    expect(proc.stderr).toContain('Validation failed');
    expect(proc.stderr).toContain('(bilingual)');
  }, 15_000);
});
