import * as fs from 'fs';
import * as path from 'path';
import { LintResult } from '../types';

const RULE = 'kebab-case';
const KEBAB_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;

function isKebabCase(str: string): boolean {
  return KEBAB_RE.test(str);
}

export function checkKebabCase(rootDir: string): LintResult[] {
  const results: LintResult[] = [];
  const pluginsDir = path.join(rootDir, 'plugins');
  if (!fs.existsSync(pluginsDir)) return results;

  const plugins = fs.readdirSync(pluginsDir).filter(f =>
    fs.statSync(path.join(pluginsDir, f)).isDirectory()
  );

  for (const plugin of plugins) {
    if (!isKebabCase(plugin)) {
      results.push({
        rule: RULE,
        level: 'error',
        message: `Plugin folder name must be kebab-case: "${plugin}"`,
        path: `plugins/${plugin}`,
      });
    }

    const pluginJsonPath = path.join(pluginsDir, plugin, '.claude-plugin', 'plugin.json');
    if (!fs.existsSync(pluginJsonPath)) continue;

    const { name } = JSON.parse(fs.readFileSync(pluginJsonPath, 'utf-8'));

    if (name && !isKebabCase(name)) {
      results.push({
        rule: RULE,
        level: 'error',
        message: `plugin.json "name" must be kebab-case: "${name}"`,
        path: `plugins/${plugin}/.claude-plugin/plugin.json`,
      });
    }

    if (name && name !== plugin) {
      results.push({
        rule: RULE,
        level: 'error',
        message: `plugin.json "name" ("${name}") must match folder name ("${plugin}")`,
        path: `plugins/${plugin}/.claude-plugin/plugin.json`,
      });
    }
  }

  return results;
}
