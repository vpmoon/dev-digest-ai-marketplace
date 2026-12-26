import * as fs from 'fs';
import * as path from 'path';
import { LintResult, MarketplaceJson, PluginJson } from '../types';

const RULE = 'required-fields';
const MARKETPLACE_REQUIRED: (keyof MarketplaceJson)[] = ['name', 'owner', 'plugins'];
const PLUGIN_REQUIRED: (keyof PluginJson)[] = ['name', 'version', 'description', 'license'];

export function checkRequiredFields(rootDir: string): LintResult[] {
  const results: LintResult[] = [];

  const marketplacePath = path.join(rootDir, '.claude-plugin', 'marketplace.json');
  if (fs.existsSync(marketplacePath)) {
    const marketplace: MarketplaceJson = JSON.parse(fs.readFileSync(marketplacePath, 'utf-8'));
    for (const field of MARKETPLACE_REQUIRED) {
      if (!marketplace[field]) {
        results.push({
          rule: RULE,
          level: 'error',
          message: `marketplace.json missing required field: "${field}"`,
          path: '.claude-plugin/marketplace.json',
        });
      }
    }
    if (marketplace.owner && !marketplace.owner.name) {
      results.push({
        rule: RULE,
        level: 'error',
        message: 'marketplace.json: owner.name is required',
        path: '.claude-plugin/marketplace.json',
      });
    }
  }

  const pluginsDir = path.join(rootDir, 'plugins');
  if (!fs.existsSync(pluginsDir)) return results;

  const plugins = fs.readdirSync(pluginsDir).filter(f =>
    fs.statSync(path.join(pluginsDir, f)).isDirectory()
  );

  for (const plugin of plugins) {
    const pluginJsonPath = path.join(pluginsDir, plugin, '.claude-plugin', 'plugin.json');
    if (!fs.existsSync(pluginJsonPath)) continue;

    const pluginJson: PluginJson = JSON.parse(fs.readFileSync(pluginJsonPath, 'utf-8'));
    for (const field of PLUGIN_REQUIRED) {
      if (!pluginJson[field]) {
        results.push({
          rule: RULE,
          level: 'error',
          message: `plugin.json missing required field: "${field}"`,
          path: `plugins/${plugin}/.claude-plugin/plugin.json`,
        });
      }
    }
  }

  return results;
}
