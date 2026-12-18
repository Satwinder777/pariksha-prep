import { promises as fs } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

interface RlsAuditResult {
  tables: string[];
  errors: string[];
}

function stripSqlComments(sql: string): string {
  // Remove block comments /* ... */ and single-line comments -- ...
  return sql.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/--[^\r\n]*/g, ' ');
}

function normalizeTableName(rawIdentifier: string): string {
  return rawIdentifier.trim().replace(/"/g, '').toLowerCase().replace(/\s+/g, '');
}

function tableNameCandidates(normalizedName: string): string[] {
  const candidates = [normalizedName];
  if (normalizedName.startsWith('public.')) {
    candidates.push(normalizedName.slice('public.'.length));
  } else if (!normalizedName.includes('.')) {
    candidates.push(`public.${normalizedName}`);
  }
  return candidates;
}

/**
 * Static SQL RLS checker per PRD Section 8:
 * Every CREATE TABLE must have ALTER TABLE <table> ENABLE ROW LEVEL SECURITY
 * and at least one CREATE POLICY ... ON <table>.
 */
export function auditSqlForRls(sql: string, fileLabel = 'migration.sql'): RlsAuditResult {
  const cleanSql = stripSqlComments(sql);
  const errors: string[] = [];
  const tables: string[] = [];

  const createTableRegex =
    /CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?((?:"[^"]+"|[a-zA-Z_][\w$]*)(?:\s*\.\s*(?:"[^"]+"|[a-zA-Z_][\w$]*))?)/gi;

  for (const match of cleanSql.matchAll(createTableRegex)) {
    const rawTable = match[1];
    if (!rawTable) continue;
    const normalized = normalizeTableName(rawTable);
    if (!tables.includes(normalized)) {
      tables.push(normalized);
    }
  }

  const rlsEnabledTables = new Set<string>();
  const enableRlsRegex =
    /ALTER\s+TABLE\s+(?:IF\s+EXISTS\s+)?(?:ONLY\s+)?((?:"[^"]+"|[a-zA-Z_][\w$]*)(?:\s*\.\s*(?:"[^"]+"|[a-zA-Z_][\w$]*))?)\s+ENABLE\s+ROW\s+LEVEL\s+SECURITY\b/gi;

  for (const match of cleanSql.matchAll(enableRlsRegex)) {
    const rawTable = match[1];
    if (!rawTable) continue;
    for (const candidate of tableNameCandidates(normalizeTableName(rawTable))) {
      rlsEnabledTables.add(candidate);
    }
  }

  const policyTables = new Set<string>();
  const createPolicyRegex =
    /CREATE\s+POLICY\s+(?:"[^"]+"|[a-zA-Z_][\w$]*)\s+ON\s+((?:"[^"]+"|[a-zA-Z_][\w$]*)(?:\s*\.\s*(?:"[^"]+"|[a-zA-Z_][\w$]*))?)/gi;

  for (const match of cleanSql.matchAll(createPolicyRegex)) {
    const rawTable = match[1];
    if (!rawTable) continue;
    for (const candidate of tableNameCandidates(normalizeTableName(rawTable))) {
      policyTables.add(candidate);
    }
  }

  for (const table of tables) {
    const candidates = tableNameCandidates(table);
    const hasRls = candidates.some((c) => rlsEnabledTables.has(c));
    if (!hasRls) {
      errors.push(`${fileLabel}: table "${table}" is missing ENABLE ROW LEVEL SECURITY`);
    }

    const hasPolicy = candidates.some((c) => policyTables.has(c));
    if (!hasPolicy) {
      errors.push(`${fileLabel}: table "${table}" has no CREATE POLICY defined`);
    }
  }

  return { tables, errors };
}

describe('Supabase SQL migrations RLS static audit', () => {
  it('ensures every CREATE TABLE in supabase/migrations/ enables RLS and defines policies', async () => {
    const migrationsDir = path.resolve(process.cwd(), 'supabase/migrations');
    const entries = await fs.readdir(migrationsDir, { withFileTypes: true });
    const sqlFiles = entries
      .filter((entry) => entry.isFile() && entry.name.endsWith('.sql'))
      .map((entry) => entry.name)
      .sort();

    expect(sqlFiles.length).toBeGreaterThan(0);

    const allTables: string[] = [];
    const allErrors: string[] = [];

    // Aggregate across all migrations in case a later migration alters an earlier table,
    // while also checking each migration file individually.
    const combinedSqlParts: string[] = [];
    for (const fileName of sqlFiles) {
      const content = await fs.readFile(path.join(migrationsDir, fileName), 'utf8');
      combinedSqlParts.push(content);
    }

    const combinedAudit = auditSqlForRls(combinedSqlParts.join('\n'), 'supabase/migrations/*.sql');
    allTables.push(...combinedAudit.tables);
    allErrors.push(...combinedAudit.errors);

    expect(allTables).toContain('public.profiles');
    expect(allErrors).toEqual([]);
  });

  it('catches a SQL string missing ENABLE ROW LEVEL SECURITY (negative test)', () => {
    const insecureSql = `
      CREATE TABLE public.user_notes (
        id uuid PRIMARY KEY,
        user_id uuid NOT NULL
      );

      CREATE POLICY "notes_select_own"
        ON public.user_notes
        FOR SELECT
        USING (auth.uid() = user_id);
    `;

    const result = auditSqlForRls(insecureSql, 'broken.sql');
    expect(result.tables).toEqual(['public.user_notes']);
    expect(result.errors).toContain(
      'broken.sql: table "public.user_notes" is missing ENABLE ROW LEVEL SECURITY',
    );
  });

  it('catches commented-out ENABLE ROW LEVEL SECURITY and missing CREATE POLICY', () => {
    const commentedOutRlsSql = `
      CREATE TABLE public.user_tokens (
        id uuid PRIMARY KEY
      );
      -- ALTER TABLE public.user_tokens ENABLE ROW LEVEL SECURITY;
      /* ALTER TABLE public.user_tokens ENABLE ROW LEVEL SECURITY; */
    `;

    const result = auditSqlForRls(commentedOutRlsSql, 'commented.sql');
    expect(result.errors).toContain(
      'commented.sql: table "public.user_tokens" is missing ENABLE ROW LEVEL SECURITY',
    );
    expect(result.errors).toContain(
      'commented.sql: table "public.user_tokens" has no CREATE POLICY defined',
    );
  });
});
