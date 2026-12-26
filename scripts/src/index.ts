import * as path from 'path';
import { checkRequiredFields } from './rules/required-fields';
import { checkKebabCase } from './rules/kebab-case';
import { checkRequiredFiles } from './rules/required-files';
import { checkVersionSync } from './rules/version-sync';
import { LintResult } from './types';

const rootDir = path.resolve(process.argv[2] || '..');

function main() {
  const results: LintResult[] = [
    ...checkRequiredFields(rootDir),
    ...checkKebabCase(rootDir),
    ...checkRequiredFiles(rootDir),
    ...checkVersionSync(rootDir),
  ];

  for (const result of results) {
    const icon = result.level === 'error' ? '✖' : '⚠';
    const location = result.path ? ` [${result.path}]` : '';
    console.log(`${icon} [${result.rule}]${location}: ${result.message}`);
  }

  const errors = results.filter(r => r.level === 'error');
  const warnings = results.filter(r => r.level === 'warning');

  if (results.length === 0) {
    console.log('✔ All checks passed');
  } else {
    console.log(`\n${errors.length} error(s), ${warnings.length} warning(s)`);
  }

  if (errors.length > 0) {
    process.exit(1);
  }
}

main();
