import * as fs from 'fs';
import * as path from 'path';
import { LintResult } from '../types';

const RULE = 'required-files';
const REQUIRED_PER_PLUGIN = ['README.md', '.claude-plugin/plugin.json'];

export function checkRequiredFiles(rootDir: string): LintResult[] {
  const results: LintResult[] = [];
  const pluginsDir = path.join(rootDir, 'plugins');
  if (!fs.existsSync(pluginsDir)) return results;

  const plugins = fs.readdirSync(pluginsDir).filter(f =>
    fs.statSync(path.join(pluginsDir, f)).isDirectory()
  );

  for (const plugin of plugins) {
    for (const required of REQUIRED_PER_PLUGIN) {
      const fullPath = path.join(pluginsDir, plugin, required);
      if (!fs.existsSync(fullPath)) {
        results.push({
          rule: RULE,
          level: 'error',
          message: `Missing required file: ${required}`,
          path: `plugins/${plugin}/${required}`,
        });
      }
    }
  }

  return results;
}
