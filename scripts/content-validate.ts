import path from 'node:path';
import { type ValidationIssue, validateContentDirectory } from './lib/validate-content';

interface CliOptions {
  dir: string;
  allowDraft: boolean;
  json: boolean;
  help: boolean;
}

function printHelp(): void {
  console.log(`Usage: npm run content:validate -- [options]

Options:
  --dir <path>    Content directory to validate (default: ./content)
  --allow-draft   Allow status: "draft" content (for local authoring)
  --prod          Reject status: "draft" content (default)
  --json          Output validation result as JSON
  -h, --help      Show this help message`);
}

function parseArgs(argv: string[]): CliOptions {
  let dir = path.resolve(process.cwd(), 'content');
  let allowDraft = false;
  let json = false;
  let help = false;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === undefined) {
      continue;
    }

    if (arg === '-h' || arg === '--help') {
      help = true;
    } else if (arg === '--allow-draft') {
      allowDraft = true;
    } else if (arg === '--prod') {
      allowDraft = false;
    } else if (arg === '--json') {
      json = true;
    } else if (arg === '--dir') {
      const next = argv[i + 1];
      if (!next || next.startsWith('-')) {
        throw new Error('Missing value for --dir');
      }
      dir = path.resolve(process.cwd(), next);
      i += 1;
    } else if (arg.startsWith('--dir=')) {
      const value = arg.slice('--dir='.length);
      if (!value) {
        throw new Error('Missing value for --dir=');
      }
      dir = path.resolve(process.cwd(), value);
    } else {
      throw new Error(`Unknown option: ${arg}`);
    }
  }

  return { dir, allowDraft, json, help };
}

function formatIssue(level: 'ERROR' | 'WARN', issue: ValidationIssue): string {
  const pathPart = issue.path ? ` [${issue.path}]` : '';
  return `  [${level}] ${issue.file} (${issue.rule})${pathPart}: ${issue.message}`;
}

async function main(): Promise<void> {
  let options: CliOptions;
  try {
    options = parseArgs(process.argv.slice(2));
  } catch (err) {
    console.error(`Argument error: ${err instanceof Error ? err.message : String(err)}`);
    printHelp();
    process.exitCode = 1;
    return;
  }

  if (options.help) {
    printHelp();
    return;
  }

  const result = await validateContentDirectory(options.dir, {
    allowDraft: options.allowDraft,
  });

  if (options.json) {
    console.log(JSON.stringify(result, null, 2));
    if (!result.valid) {
      process.exitCode = 1;
    }
    return;
  }

  const modeLabel = options.allowDraft ? 'draft-allowed' : 'production';
  console.log(`Content validation (${modeLabel}) for: ${options.dir}`);

  if (result.warnings.length > 0) {
    console.log(`\nWarnings (${result.warnings.length}):`);
    for (const warning of result.warnings) {
      console.log(formatIssue('WARN', warning));
    }
  }

  if (!result.valid) {
    console.error(`\nValidation failed with ${result.errors.length} error(s):`);
    for (const error of result.errors) {
      console.error(formatIssue('ERROR', error));
    }
    process.exitCode = 1;
    return;
  }

  const { summary } = result;
  console.log(
    `OK: ${summary.exams} exam(s), ${summary.syllabi} syllabus file(s), ${summary.questions} question(s) across ${summary.questionFiles} file(s), ${summary.tests} test(s), ${summary.currentAffairsItems} current-affairs item(s), ${summary.jobs} job(s).`,
  );
}

main().catch((err) => {
  console.error('Unexpected error during content validation:', err);
  process.exitCode = 1;
});
