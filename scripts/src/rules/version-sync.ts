import * as fs from 'fs';
import * as path from 'path';
import { LintResult } from '../types';

const RULE = 'version-sync';

export function checkVersionSync(rootDir: string): LintResult[] {
  const results: LintResult[] = [];
  const pluginsDir = path.join(rootDir, 'plugins');
  if (!fs.existsSync(pluginsDir)) return results;

  const plugins = fs.readdirSync(pluginsDir).filter(f =>
    fs.statSync(path.join(pluginsDir, f)).isDirectory()
  );

  for (const plugin of plugins) {
    const pluginJsonPath = path.join(pluginsDir, plugin, '.claude-plugin', 'plugin.json');
    const changelogPath = path.join(pluginsDir, plugin, 'CHANGELOG.md');

    if (!fs.existsSync(pluginJsonPath) || !fs.existsSync(changelogPath)) continue;

    const { version } = JSON.parse(fs.readFileSync(pluginJsonPath, 'utf-8'));
    if (!version) continue;

    const changelog = fs.readFileSync(changelogPath, 'utf-8');
    if (!changelog.includes(`[${version}]`)) {
      results.push({
        rule: RULE,
        level: 'error',
        message: `Version "${version}" from plugin.json not found in CHANGELOG.md`,
        path: `plugins/${plugin}/CHANGELOG.md`,
      });
    }
  }

  return results;
}
