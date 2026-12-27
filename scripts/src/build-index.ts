import * as fs from 'fs';
import * as path from 'path';

type FrontmatterValue = string | string[];
type Frontmatter = Record<string, FrontmatterValue>;

type Artifact = {
  name: string;
  description: string;
  frontmatter: Frontmatter;
  body: string;
  path?: string;
};

type HooksBlock =
  | { present: false }
  | { present: true; summary?: string[]; raw?: unknown };

type Plugin = {
  name: string;
  displayName?: string;
  version: string;
  description: string;
  license: string;
  author: { name: string; url?: string; email?: string };
  keywords: string[];
  readme: string;
  changelog: string;
  skills: Artifact[];
  agents: Artifact[];
  commands: Artifact[];
  hooks: HooksBlock;
  stats: {
    skillsCount: number;
    agentsCount: number;
    commandsCount: number;
    hooksCount: number;
  };
};

type MarketplaceInfo = {
  name: string;
  owner: string;
  homepage: string;
  installCommandPrefix: string;
  marketplaceInstall: string;
  lastUpdated: string;
};

type SearchIndex = {
  generatedAt: string;
  marketplace: MarketplaceInfo;
  plugins: Plugin[];
};

const rootDir = path.resolve(process.argv[2] || '..');
const marketplacePath = path.join(rootDir, '.claude-plugin', 'marketplace.json');
const pluginsDir = path.join(rootDir, 'plugins');
const outPath = path.join(rootDir, 'site', 'public', 'search-index.json');

function readJson<T>(p: string): T {
  return JSON.parse(fs.readFileSync(p, 'utf8')) as T;
}

function readFileSafe(p: string): string {
  try {
    return fs.readFileSync(p, 'utf8');
  } catch {
    return '';
  }
}

function parseFrontmatter(src: string): { frontmatter: Frontmatter; body: string } {
  if (!src.startsWith('---')) return { frontmatter: {}, body: src };
  const end = src.indexOf('\n---', 3);
  if (end === -1) return { frontmatter: {}, body: src };
  const header = src.slice(3, end).trim();
  const body = src.slice(end + 4).replace(/^\n/, '');
  const fm: Frontmatter = {};
  for (const rawLine of header.split('\n')) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const colon = line.indexOf(':');
    if (colon === -1) continue;
    const key = line.slice(0, colon).trim();
    const value = line.slice(colon + 1).trim();
    if (value.startsWith('[') && value.endsWith(']')) {
      const inner = value.slice(1, -1).trim();
      fm[key] = inner
        ? inner.split(',').map((s) => s.trim().replace(/^["']|["']$/g, ''))
        : [];
    } else if (value) {
      fm[key] = value.replace(/^["']|["']$/g, '');
    }
  }
  return { frontmatter: fm, body };
}

function readArtifact(filePath: string, name: string): Artifact {
  const source = readFileSafe(filePath);
  const { frontmatter, body } = parseFrontmatter(source);
  const description = stringify(frontmatter.description) || firstNonHeading(body) || '';
  return { name, description, frontmatter, body: body.trim() };
}

function firstNonHeading(body: string): string {
  for (const line of body.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    return trimmed;
  }
  return '';
}

function stringify(value: FrontmatterValue | undefined): string {
  if (!value) return '';
  return Array.isArray(value) ? value.join(', ') : value;
}

function listDirs(p: string): string[] {
  if (!fs.existsSync(p)) return [];
  return fs
    .readdirSync(p, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort();
}

function listFiles(p: string, ext: string): string[] {
  if (!fs.existsSync(p)) return [];
  return fs
    .readdirSync(p, { withFileTypes: true })
    .filter((d) => d.isFile() && d.name.endsWith(ext))
    .map((d) => d.name)
    .sort();
}

function collectSkills(pluginRoot: string): Artifact[] {
  const skillsDir = path.join(pluginRoot, 'skills');
  return listDirs(skillsDir)
    .map((name) => readArtifact(path.join(skillsDir, name, 'SKILL.md'), name))
    .filter((a) => a.body || a.description);
}

function collectAgents(pluginRoot: string): Artifact[] {
  const agentsDir = path.join(pluginRoot, 'agents');
  return listFiles(agentsDir, '.md').map((file) =>
    readArtifact(path.join(agentsDir, file), file.replace(/\.md$/, '')),
  );
}

function collectCommands(pluginRoot: string): Artifact[] {
  const commandsDir = path.join(pluginRoot, 'commands');
  return listFiles(commandsDir, '.md').map((file) =>
    readArtifact(path.join(commandsDir, file), file.replace(/\.md$/, '')),
  );
}

function collectHooks(pluginRoot: string): HooksBlock {
  const hooksPath = path.join(pluginRoot, 'hooks.json');
  if (!fs.existsSync(hooksPath)) return { present: false };
  const raw = readJson<{ hooks?: Record<string, unknown> }>(hooksPath);
  const summary = raw.hooks ? Object.keys(raw.hooks) : [];
  return { present: true, summary, raw };
}

function readPlugin(pluginRoot: string): Plugin | null {
  const manifestPath = path.join(pluginRoot, '.claude-plugin', 'plugin.json');
  if (!fs.existsSync(manifestPath)) return null;
  const manifest = readJson<{
    name?: string;
    displayName?: string;
    version?: string;
    description?: string;
    license?: string;
    author?: { name?: string; url?: string; email?: string } | string;
    keywords?: string[];
  }>(manifestPath);

  const name = manifest.name ?? path.basename(pluginRoot);
  const authorRaw = manifest.author ?? { name: 'unknown' };
  const author = typeof authorRaw === 'string' ? { name: authorRaw } : {
    name: authorRaw.name ?? 'unknown',
    url: authorRaw.url,
    email: authorRaw.email,
  };

  const skills = collectSkills(pluginRoot);
  const agents = collectAgents(pluginRoot);
  const commands = collectCommands(pluginRoot);
  const hooks = collectHooks(pluginRoot);

  return {
    name,
    displayName: manifest.displayName,
    version: manifest.version ?? '0.0.0',
    description: manifest.description ?? '',
    license: manifest.license ?? 'MIT',
    author,
    keywords: manifest.keywords ?? [],
    readme: readFileSafe(path.join(pluginRoot, 'README.md')),
    changelog: readFileSafe(path.join(pluginRoot, 'CHANGELOG.md')),
    skills,
    agents,
    commands,
    hooks,
    stats: {
      skillsCount: skills.length,
      agentsCount: agents.length,
      commandsCount: commands.length,
      hooksCount: hooks.present ? hooks.summary?.length ?? 0 : 0,
    },
  };
}

function buildMarketplaceInfo(): MarketplaceInfo {
  const marketplace = readJson<{
    name?: string;
    owner?: { name?: string };
    homepage?: string;
  }>(marketplacePath);
  const owner = marketplace.owner?.name ?? 'unknown';
  const name = marketplace.name ?? 'marketplace';
  const today = new Date().toISOString().slice(0, 10);
  return {
    name,
    owner,
    homepage: marketplace.homepage ?? `https://github.com/${owner}/${name}`,
    installCommandPrefix: 'claude plugin install',
    marketplaceInstall: `claude plugin marketplace add ${owner}/${name}`,
    lastUpdated: today,
  };
}

function main() {
  const marketplace = buildMarketplaceInfo();

  const plugins: Plugin[] = listDirs(pluginsDir)
    .map((name) => readPlugin(path.join(pluginsDir, name)))
    .filter((p): p is Plugin => p !== null)
    .sort((a, b) => a.name.localeCompare(b.name));

  const index: SearchIndex = {
    generatedAt: new Date().toISOString(),
    marketplace,
    plugins,
  };

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(index, null, 2) + '\n');

  console.log(
    `✔ search-index.json written with ${plugins.length} plugin(s) → ${path.relative(process.cwd(), outPath)}`,
  );
}

main();
