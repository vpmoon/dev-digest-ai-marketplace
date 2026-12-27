import { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useIndex } from '../data/IndexContext';
import type { Artifact, Plugin } from '../data/types';
import { ArrowLeft, ArrowUpRight } from '../components/Icons';
import CopyBlock from '../components/CopyBlock';
import ArtifactAccordion from '../components/ArtifactAccordion';
import Markdown from '../components/Markdown';
import NotFoundPage from './NotFoundPage';
import { installCommand, marketplaceCommand, repoUrl } from '../data/install';
import { t } from '../i18n';

export default function PluginPage() {
  const { name, section } = useParams<{ name: string; section?: string }>();
  const state = useIndex();

  if (state.status === 'loading') return <Loading />;
  if (state.status === 'error') {
    return (
      <main style={pageStyle}>
        <p style={{ color: '#d3d8df' }}>{t.pluginPage.indexError(state.message)}</p>
      </main>
    );
  }

  const plugin = state.index.plugins.find((p) => p.name === name);
  if (!plugin) return <NotFoundPage pluginName={name} />;

  return <PluginDetail plugin={plugin} section={section} />;
}

function Loading() {
  return (
    <main style={pageStyle}>
      <p style={{ color: '#a3adba' }}>{t.common.loading}</p>
    </main>
  );
}

const pageStyle: React.CSSProperties = {
  width: '100%',
  maxWidth: 1240,
  margin: '0 auto',
  padding: '20px 24px 88px',
  flex: 1,
};

function PluginDetail({ plugin, section }: { plugin: Plugin; section?: string }) {
  const sections = buildSections(plugin);
  const validIds = sections.map((s) => s.id);

  useEffect(() => {
    if (!section || !validIds.includes(section)) {
      window.scrollTo({ top: 0, behavior: 'auto' });
      return;
    }
    const el = document.getElementById(section);
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [section, plugin.name, validIds.join(',')]);

  return (
    <main style={pageStyle}>
      <Link
        to="/"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 8,
          minHeight: 44,
          fontSize: 15,
          textDecoration: 'none',
        }}
      >
        <ArrowLeft />
        {t.pluginPage.allPlugins}
      </Link>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14, padding: '20px 0 48px' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', gap: '8px 18px' }}>
          <h1
            style={{
              margin: 0,
              fontFamily: "'JetBrains Mono', monospace",
              fontSize: 'clamp(28px, 4vw, 44px)',
              lineHeight: 1.15,
              letterSpacing: '-0.04em',
            }}
          >
            {plugin.name}
          </h1>
          <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 16, color: '#b4bdc9' }}>
            v{plugin.version}
          </span>
          <span
            style={{
              padding: '2px 10px',
              border: '1px solid #475263',
              borderRadius: 4,
              fontSize: 14,
              color: '#d3d8df',
            }}
          >
            {plugin.license}
          </span>
        </div>
        <p style={{ margin: 0, maxWidth: 680, fontSize: 19, color: '#d3d8df' }}>{plugin.description}</p>
        <StatBar plugin={plugin} />
      </div>
      <div className="pl-grid">
        <Sidebar sections={sections} pluginName={plugin.name} activeId={section} />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 60, minWidth: 0 }}>
          {sections.map((section) => (
            <section key={section.id} style={{ display: 'flex', flexDirection: 'column', gap: 18, minWidth: 0 }}>
              <SectionHeading section={section} />
              {section.render()}
            </section>
          ))}
        </div>
      </div>
    </main>
  );
}

function StatBar({ plugin }: { plugin: Plugin }) {
  const labels = t.pluginPage.stats.labels;
  const parts: Array<{ count: number; cls: string; label: string }> = [
    { count: plugin.stats.skillsCount, cls: 'g', label: labels.skill },
    { count: plugin.stats.agentsCount, cls: 'g g-a', label: labels.agent },
    { count: plugin.stats.commandsCount, cls: 'g g-c', label: labels.command },
    { count: plugin.stats.hooksCount, cls: 'g g-h', label: labels.hook },
  ];
  const glyphs: string[] = [];
  parts.forEach(({ count, cls }) => {
    for (let i = 0; i < count; i++) glyphs.push(cls);
  });
  const sentence = t.pluginPage.stats.sentence(parts.map((p) => ({ count: p.count, label: p.label })));
  if (!sentence) return null;
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px 16px', paddingTop: 4 }}>
      <div aria-hidden="true" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
        {glyphs.map((cls, i) => (
          <span key={i} className={cls} />
        ))}
      </div>
      <span style={{ fontSize: 15, color: '#d3d8df' }}>{sentence}</span>
    </div>
  );
}

type Section = {
  id: string;
  label: string;
  count?: number;
  glyph?: string;
  render: () => React.ReactNode;
};

function buildSections(plugin: Plugin): Section[] {
  const sections: Section[] = [];

  sections.push({
    id: 'overview',
    label: t.pluginPage.sections.overview,
    render: () => <OverviewTable plugin={plugin} />,
  });

  sections.push({
    id: 'install',
    label: t.pluginPage.sections.install,
    render: () => <InstallBlock plugin={plugin} />,
  });

  if (plugin.readme?.trim()) {
    sections.push({
      id: 'readme',
      label: t.pluginPage.sections.readme,
      render: () => <Markdown source={plugin.readme} className="prose" />,
    });
  }

  if (plugin.skills.length) {
    sections.push({
      id: 'skills',
      label: t.pluginPage.sections.skills,
      count: plugin.skills.length,
      glyph: 'g',
      render: () => (
        <ArtifactList
          items={plugin.skills}
          plugin={plugin}
          kind="skills"
          toolsKey="allowed-tools"
          frontmatterOrder={['allowed-tools', 'model']}
        />
      ),
    });
  }

  if (plugin.agents.length) {
    sections.push({
      id: 'agents',
      label: t.pluginPage.sections.agents,
      count: plugin.agents.length,
      glyph: 'g g-a',
      render: () => (
        <ArtifactList
          items={plugin.agents}
          plugin={plugin}
          kind="agents"
          toolsKey="tools"
          frontmatterOrder={['tools', 'model']}
        />
      ),
    });
  }

  if (plugin.commands.length) {
    sections.push({
      id: 'commands',
      label: t.pluginPage.sections.commands,
      count: plugin.commands.length,
      glyph: 'g g-c',
      render: () => (
        <ArtifactList
          items={plugin.commands}
          plugin={plugin}
          kind="commands"
          toolsKey="allowed-tools"
          frontmatterOrder={['argument-hint', 'allowed-tools', 'model']}
          commandPrefix="/"
          omitName
        />
      ),
    });
  }

  if (plugin.hooks.present) {
    sections.push({
      id: 'hooks',
      label: t.pluginPage.sections.hooks,
      count: plugin.stats.hooksCount || plugin.hooks.summary?.length || 0,
      glyph: 'g g-h',
      render: () => <HooksBlock plugin={plugin} />,
    });
  }

  if (plugin.changelog?.trim()) {
    sections.push({
      id: 'changelog',
      label: t.pluginPage.sections.changelog,
      render: () => <ChangelogBlock plugin={plugin} />,
    });
  }

  return sections;
}

function SectionHeading({ section }: { section: Section }) {
  return (
    <h2
      id={section.id}
      style={{
        margin: 0,
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        fontSize: 26,
        lineHeight: 1.2,
        letterSpacing: '-0.015em',
      }}
    >
      {section.glyph ? <span className={section.glyph} /> : null}
      {section.label}
      {section.count ? (
        <span style={{ fontSize: 16, fontWeight: 400, color: '#a3adba' }}>{section.count}</span>
      ) : null}
    </h2>
  );
}

function Sidebar({
  sections,
  pluginName,
  activeId,
}: {
  sections: Section[];
  pluginName: string;
  activeId?: string;
}) {
  return (
    <nav className="pl-side" aria-label={t.pluginPage.onThisPage}>
      <p style={{ margin: '0 0 8px', padding: '0 12px', fontSize: 14, color: '#a3adba' }}>{t.pluginPage.onThisPage}</p>
      <ul
        style={{
          margin: 0,
          padding: 0,
          listStyle: 'none',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {sections.map((s) => {
          const isActive = s.id === activeId;
          return (
            <li key={s.id}>
              <Link
                className="pl-nav"
                to={`/plugin/${pluginName}/${s.id}`}
                aria-current={isActive ? 'location' : undefined}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                  minHeight: 44,
                  padding: '0 12px',
                  borderRadius: 6,
                  textDecoration: 'none',
                  whiteSpace: 'nowrap',
                  background: isActive ? '#1c222c' : undefined,
                  color: isActive ? '#ffd84d' : undefined,
                }}
              >
                <span>{s.label}</span>
                <span style={{ color: '#a3adba', fontSize: 14 }}>{s.count ?? ''}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function OverviewTable({ plugin }: { plugin: Plugin }) {
  const k = t.pluginPage.overview.keys;
  const rows: Array<[string, React.ReactNode]> = [
    [k.name, plugin.name],
    ...(plugin.displayName ? ([[k.displayName, plugin.displayName]] as Array<[string, React.ReactNode]>) : []),
    [k.version, plugin.version],
    [k.license, plugin.license],
    [k.author, plugin.author.name],
    [
      k.keywords,
      <div key="k" style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {plugin.keywords.map((k) => (
          <span
            key={k}
            style={{
              padding: '2px 9px',
              border: '1px solid #39424f',
              borderRadius: 4,
              fontSize: 13,
              color: '#b4bdc9',
            }}
          >
            {k}
          </span>
        ))}
      </div>,
    ],
    [
      k.source,
      <a
        key="s"
        href={repoUrl(plugin.name)}
        target="_blank"
        rel="noopener"
        style={{
          display: 'inline-flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: 8,
          fontFamily: "'JetBrains Mono', monospace",
          fontSize: 14,
        }}
      >
        plugins/{plugin.name} <ArrowUpRight size={13} />
      </a>,
    ],
  ];

  return (
    <table className="pl-t">
      <tbody>
        {rows.map(([k, v], idx) => (
          <tr key={k}>
            <th
              scope="row"
              style={{
                width: idx === 0 ? '26%' : undefined,
                fontFamily: "'JetBrains Mono', monospace",
                fontSize: 13,
                fontWeight: 400,
                color: '#a3adba',
              }}
            >
              {k}
            </th>
            <td style={{ width: idx === 0 ? '74%' : undefined }}>{v}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function InstallBlock({ plugin }: { plugin: Plugin }) {
  return (
    <>
      <p style={{ margin: 0, color: '#d3d8df' }}>{t.pluginPage.install.intro}</p>
      <CopyBlock command={installCommand(plugin.name)} variant="primary" />
      <p style={{ margin: 0, color: '#d3d8df' }}>{t.pluginPage.install.firstTime}</p>
      <CopyBlock command={marketplaceCommand} />
    </>
  );
}

function ArtifactList({
  items,
  plugin,
  kind,
  toolsKey,
  frontmatterOrder,
  commandPrefix,
  omitName,
}: {
  items: Artifact[];
  plugin: Plugin;
  kind: 'skills' | 'agents' | 'commands';
  toolsKey: 'allowed-tools' | 'tools';
  frontmatterOrder: string[];
  commandPrefix?: string;
  omitName?: boolean;
}) {
  return (
    <>
      {items.map((artifact) => {
        const displayName = commandPrefix ? `${commandPrefix}${artifact.name}` : artifact.name;
        const path = artifactPath(plugin, kind, artifact);
        const order = omitName ? ['description', ...frontmatterOrder] : ['name', 'description', ...frontmatterOrder];
        return (
          <ArtifactAccordion
            key={artifact.name}
            artifact={{ ...artifact, path }}
            displayName={displayName}
            toolsKey={toolsKey}
            frontmatterOrder={order}
          />
        );
      })}
    </>
  );
}

function artifactPath(plugin: Plugin, kind: 'skills' | 'agents' | 'commands', artifact: Artifact): string {
  if (artifact.path) return artifact.path;
  if (kind === 'skills') return `plugins/${plugin.name}/skills/${artifact.name}/SKILL.md`;
  return `plugins/${plugin.name}/${kind}/${artifact.name}.md`;
}

function HooksBlock({ plugin }: { plugin: Plugin }) {
  const summary = plugin.hooks.summary ?? [];
  const summaryLine = summary.length ? t.pluginPage.hooks.summary(summary.length, summary.join(', ')) : '';
  const json = JSON.stringify(plugin.hooks.raw ?? {}, null, 2);
  return (
    <>
      {summaryLine ? <p style={{ margin: 0, color: '#d3d8df' }}>{summaryLine}</p> : null}
      <pre
        tabIndex={0}
        style={{
          margin: 0,
          padding: 18,
          overflowX: 'auto',
          background: '#090b0f',
          border: '1px solid #2b3340',
          borderRadius: 8,
          fontFamily: "'JetBrains Mono', monospace",
          fontSize: 13,
          lineHeight: 1.65,
          color: '#b4bdc9',
        }}
      >
        <HighlightedJson json={json} />
      </pre>
      <a
        href={`https://github.com/vpmoon/dev-digest-ai-marketplace/blob/main/plugins/${plugin.name}/hooks.json`}
        target="_blank"
        rel="noopener"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 8,
          alignSelf: 'flex-start',
          minHeight: 44,
          fontSize: 15,
        }}
      >
        {t.common.viewOnGitHub} <ArrowUpRight size={13} />
      </a>
    </>
  );
}

function HighlightedJson({ json }: { json: string }) {
  // Lightweight JSON syntax coloring that matches the design: keys blue, string
  // values yellow, other tokens in the base color.
  const parts: React.ReactNode[] = [];
  const re = /("(?:\\.|[^"\\])*")(\s*:)?|([{}\[\],])|(\s+)|([^\s{}\[\],"]+)/g;
  let match: RegExpExecArray | null;
  let i = 0;
  while ((match = re.exec(json)) !== null) {
    const [whole, str, colon, punct, ws, other] = match;
    if (str !== undefined) {
      if (colon) {
        parts.push(
          <span key={i++} style={{ color: '#9cc4ff' }}>
            {str}
          </span>,
          <span key={i++}>{colon}</span>,
        );
      } else {
        parts.push(
          <span key={i++} style={{ color: '#d9c98a' }}>
            {str}
          </span>,
        );
      }
    } else if (punct !== undefined) {
      parts.push(<span key={i++}>{punct}</span>);
    } else if (ws !== undefined) {
      parts.push(<span key={i++}>{ws}</span>);
    } else if (other !== undefined) {
      parts.push(<span key={i++}>{other}</span>);
    } else {
      parts.push(<span key={i++}>{whole}</span>);
    }
  }
  return <>{parts}</>;
}

type ChangelogEntry = { version: string; date: string; items: string[] };

function parseChangelog(src: string): ChangelogEntry[] {
  const entries: ChangelogEntry[] = [];
  const lines = src.split('\n');
  let current: ChangelogEntry | null = null;
  const header = /^##\s*\[?([^\]\s]+)\]?(?:\s*-\s*(.+))?/;
  const bullet = /^-\s+(.*)$/;
  for (const line of lines) {
    const h = header.exec(line);
    if (h) {
      current = { version: h[1].trim(), date: (h[2] ?? '').trim(), items: [] };
      entries.push(current);
      continue;
    }
    const b = bullet.exec(line);
    if (b && current) current.items.push(b[1].trim());
  }
  return entries;
}

function ChangelogBlock({ plugin }: { plugin: Plugin }) {
  const entries = parseChangelog(plugin.changelog);
  if (!entries.length) return <Markdown source={plugin.changelog} className="prose" />;
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 26,
        maxWidth: 700,
        color: '#d3d8df',
      }}
    >
      {entries.map((entry, idx) => {
        const isCurrent = entry.version.replace(/^v/, '') === plugin.version;
        return (
          <div
            key={entry.version + idx}
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
              padding: isCurrent ? '18px 20px' : '0 20px',
              background: isCurrent ? '#141921' : 'transparent',
              border: isCurrent ? '1px solid #ffd84d' : 'none',
              borderRadius: isCurrent ? 8 : 0,
            }}
          >
            <h3
              style={{
                margin: 0,
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'baseline',
                gap: '4px 14px',
                fontSize: 18,
                color: '#e9ecf0',
              }}
            >
              <span style={{ fontFamily: "'JetBrains Mono', monospace" }}>{entry.version}</span>
              {entry.date ? (
                <span style={{ fontSize: 14, fontWeight: 400, color: '#a3adba' }}>{entry.date}</span>
              ) : null}
              {isCurrent ? <span style={{ fontSize: 14, color: '#ffd84d' }}>{t.pluginPage.changelog.currentVersion}</span> : null}
            </h3>
            {entry.items.length ? (
              <ul style={{ margin: 0, paddingLeft: 22, display: 'flex', flexDirection: 'column', gap: 4 }}>
                {entry.items.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
