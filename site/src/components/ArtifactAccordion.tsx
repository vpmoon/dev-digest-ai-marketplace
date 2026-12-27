import type { Artifact } from '../data/types';
import { Chevron, WarningIcon, ArrowUpRight } from './Icons';
import Markdown from './Markdown';
import { blobUrl } from '../data/install';
import { t } from '../i18n';

type Props = {
  artifact: Artifact;
  displayName?: string;
  toolsKey?: 'allowed-tools' | 'tools';
  defaultOpen?: boolean;
  frontmatterOrder?: string[];
};

const BROAD_TOOLS = new Set(['Bash', 'Write', 'Edit']);

function toolsFrom(fm: Record<string, string | string[]>, preferred: 'allowed-tools' | 'tools'): string[] {
  const raw = fm[preferred] ?? fm[preferred === 'allowed-tools' ? 'tools' : 'allowed-tools'];
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

function firstBroad(tools: string[]): string | null {
  for (const t of tools) {
    if (BROAD_TOOLS.has(t)) return t;
  }
  return null;
}

function formatValue(v: string | string[]): string {
  return Array.isArray(v) ? v.join(', ') : v;
}

export default function ArtifactAccordion({
  artifact,
  displayName,
  toolsKey = 'allowed-tools',
  defaultOpen = false,
  frontmatterOrder,
}: Props) {
  const tools = toolsFrom(artifact.frontmatter, toolsKey);
  const broad = firstBroad(tools);
  const label = displayName ?? artifact.name;

  const orderedKeys = buildOrderedKeys(artifact.frontmatter, frontmatterOrder);

  return (
    <details
      className="pl-d"
      open={defaultOpen}
      style={{ background: '#141921', border: '1px solid #2b3340', borderRadius: 8 }}
    >
      <summary
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 14,
          minHeight: 64,
          padding: '12px 18px',
          cursor: 'pointer',
        }}
      >
        <Chevron />
        <span
          style={{
            flex: 1,
            minWidth: 0,
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'baseline',
            gap: '2px 16px',
          }}
        >
          <span style={{ fontFamily: "'JetBrains Mono', monospace", fontWeight: 700, fontSize: 15 }}>
            {label}
          </span>
          <span style={{ color: '#b4bdc9', fontSize: 15 }}>{artifact.description}</span>
        </span>
        {broad ? (
          <span
            style={{
              flex: 'none',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              color: '#ffb79c',
              fontSize: 13,
            }}
          >
            <WarningIcon />
            {broad}
          </span>
        ) : null}
      </summary>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20, padding: '6px 18px 20px' }}>
        <table className="pl-t">
          <tbody>
            {orderedKeys.map((key, idx) => {
              const value = artifact.frontmatter[key];
              if (key === 'name' && value === undefined) {
                return (
                  <tr key={key}>
                    <th scope="row" style={{ width: idx === 0 ? '26%' : undefined, ...thStyle }}>
                      {t.artifactAccordion.tableKeys.name}
                    </th>
                    <td style={{ width: idx === 0 ? '74%' : undefined }}>{artifact.name}</td>
                  </tr>
                );
              }
              if (key === 'description' && value === undefined) {
                return (
                  <tr key={key}>
                    <th scope="row" style={{ width: idx === 0 ? '26%' : undefined, ...thStyle }}>
                      {t.artifactAccordion.tableKeys.description}
                    </th>
                    <td style={{ width: idx === 0 ? '74%' : undefined }}>{artifact.description}</td>
                  </tr>
                );
              }
              return (
                <tr key={key}>
                  <th scope="row" style={{ width: idx === 0 ? '26%' : undefined, ...thStyle }}>
                    {key}
                  </th>
                  <td style={{ width: idx === 0 ? '74%' : undefined }}>{formatValue(value!)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {tools.length ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <h4 style={{ margin: 0, fontSize: 15 }}>{t.artifactAccordion.toolsAndPermissions}</h4>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {tools.map((t) => {
                const isBroad = BROAD_TOOLS.has(t);
                return (
                  <span
                    key={t}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      padding: '3px 10px',
                      borderRadius: 4,
                      fontFamily: "'JetBrains Mono', monospace",
                      fontSize: 13,
                      border: `1px solid ${isBroad ? '#ff9d7a' : '#39424f'}`,
                      color: isBroad ? '#ffb79c' : '#d3d8df',
                      background: isBroad ? '#2b1d1a' : 'transparent',
                    }}
                  >
                    {isBroad ? <WarningIcon /> : null}
                    {t}
                  </span>
                );
              })}
            </div>
          </div>
        ) : null}
        {artifact.body ? (
          <Markdown source={artifact.body} className="prose" />
        ) : null}
        {artifact.path ? (
          <a
            href={blobUrl(artifact.path)}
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
        ) : null}
      </div>
    </details>
  );
}

const thStyle: React.CSSProperties = {
  fontFamily: "'JetBrains Mono', monospace",
  fontSize: 13,
  fontWeight: 400,
  color: '#a3adba',
};

function buildOrderedKeys(fm: Record<string, string | string[]>, preferred?: string[]): string[] {
  const keys = new Set<string>(['name', 'description']);
  (preferred ?? []).forEach((k) => keys.add(k));
  Object.keys(fm).forEach((k) => keys.add(k));
  // Keep the preferred order: name, description, [preferred], then remaining fm keys.
  const preferredOrder = ['name', 'description', ...(preferred ?? []).filter((k) => k !== 'name' && k !== 'description')];
  const seen = new Set<string>();
  const ordered: string[] = [];
  for (const k of preferredOrder) {
    if (keys.has(k) && !seen.has(k)) {
      ordered.push(k);
      seen.add(k);
    }
  }
  for (const k of Object.keys(fm)) {
    if (!seen.has(k)) {
      ordered.push(k);
      seen.add(k);
    }
  }
  return ordered;
}
