import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Fuse, { type FuseResultMatch } from 'fuse.js';
import { useIndex } from '../data/IndexContext';
import type { Plugin } from '../data/types';
import { SearchIcon } from '../components/Icons';
import PluginCard from '../components/PluginCard';

type Hit = {
  plugin: Plugin;
  matchedWords: string[];
  via?: { kind: string; name: string };
};

const KINDS: Array<{ key: 'skills' | 'agents' | 'commands'; singular: string }> = [
  { key: 'skills', singular: 'skill' },
  { key: 'agents', singular: 'agent' },
  { key: 'commands', singular: 'command' },
];

function allSearchable(p: Plugin): string {
  return [
    p.name,
    p.displayName ?? '',
    p.description,
    p.keywords.join(' '),
    p.skills.map((s) => `${s.name} ${s.description}`).join(' '),
    p.agents.map((a) => `${a.name} ${a.description}`).join(' '),
    p.commands.map((c) => `${c.name} ${c.description}`).join(' '),
  ]
    .join(' ')
    .toLowerCase();
}

function findVia(p: Plugin, words: string[]): Hit['via'] {
  const ownText = `${p.name} ${p.description}`.toLowerCase();
  if (words.some((w) => ownText.includes(w))) return undefined;
  for (const { key, singular } of KINDS) {
    const hit = p[key].find((a) => {
      const text = `${a.name} ${a.description}`.toLowerCase();
      return words.some((w) => text.includes(w));
    });
    if (hit) return { kind: singular, name: hit.name };
  }
  return undefined;
}

export default function MainPage() {
  const state = useIndex();
  const [searchParams, setSearchParams] = useSearchParams();
  const urlQuery = searchParams.get('q') ?? '';
  const [query, setQuery] = useState(urlQuery);

  useEffect(() => {
    setQuery(urlQuery);
  }, [urlQuery]);

  useEffect(() => {
    const handle = window.setTimeout(() => {
      setSearchParams(query ? { q: query } : {}, { replace: true });
    }, 150);
    return () => window.clearTimeout(handle);
  }, [query, setSearchParams]);

  const plugins = state.status === 'ready' ? state.index.plugins : [];
  const lastUpdated = state.status === 'ready' ? state.index.marketplace.lastUpdated : '';

  const fuse = useMemo(
    () =>
      new Fuse(plugins, {
        includeMatches: true,
        threshold: 0.4,
        ignoreLocation: true,
        keys: [
          { name: 'name', weight: 1 },
          { name: 'displayName', weight: 1 },
          { name: 'keywords', weight: 0.9 },
          { name: 'description', weight: 0.7 },
          { name: 'skills.name', weight: 0.7 },
          { name: 'skills.description', weight: 0.7 },
          { name: 'agents.name', weight: 0.7 },
          { name: 'agents.description', weight: 0.7 },
          { name: 'commands.name', weight: 0.7 },
          { name: 'commands.description', weight: 0.7 },
          { name: 'readme', weight: 0.4 },
          { name: 'skills.body', weight: 0.3 },
          { name: 'agents.body', weight: 0.3 },
          { name: 'commands.body', weight: 0.3 },
        ],
      }),
    [plugins],
  );

  const trimmed = query.trim();
  const words = trimmed.toLowerCase().split(/\s+/).filter(Boolean);

  const hits: Hit[] = useMemo(() => {
    if (!trimmed) {
      return [...plugins]
        .sort((a, b) => a.name.localeCompare(b.name))
        .map((plugin) => ({ plugin, matchedWords: [] }));
    }
    // Keep behavior close to fixture: every word must appear in the plugin's text.
    const results = fuse.search(trimmed);
    return results
      .filter((r) => words.every((w) => allSearchable(r.item).includes(w)))
      .map((r): Hit => {
        const matched = extractMatchedWords(r.matches, words);
        return {
          plugin: r.item,
          matchedWords: matched,
          via: findVia(r.item, words),
        };
      });
  }, [fuse, plugins, trimmed, words]);

  const status = trimmed
    ? `${hits.length} of ${plugins.length} plugin${plugins.length === 1 ? '' : 's'}${lastUpdated ? ` · last updated ${lastUpdated}` : ''}`
    : `${plugins.length} plugin${plugins.length === 1 ? '' : 's'}${lastUpdated ? ` · last updated ${lastUpdated}` : ''}`;

  if (state.status === 'loading') {
    return <Main status="Loading…" />;
  }
  if (state.status === 'error') {
    return <Main status={`Could not load the index (${state.message}).`} />;
  }

  const isEmpty = plugins.length === 0;

  return (
    <Main status={isEmpty ? '' : status}>
      {isEmpty ? (
        <EmptyMarketplace />
      ) : (
        <>
          <Search query={query} onChange={setQuery} onClear={() => setQuery('')} />
          <p aria-live="polite" style={{ margin: 0, color: '#a3adba', fontSize: 15 }}>
            {status}
          </p>
          {hits.length > 0 ? (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(min(320px, 100%), 1fr))',
                gap: 20,
                paddingBottom: 72,
              }}
            >
              {hits.map((hit) => (
                <PluginCard key={hit.plugin.name} plugin={hit.plugin} matchedWords={hit.matchedWords} via={hit.via} />
              ))}
            </div>
          ) : (
            <NoResults query={trimmed} onClear={() => setQuery('')} />
          )}
        </>
      )}
    </Main>
  );
}

function Main({ status, children }: { status?: string; children?: React.ReactNode }) {
  return (
    <main style={{ width: '100%', maxWidth: 1240, margin: '0 auto', padding: '0 24px', flex: 1 }}>
      <section style={{ padding: '56px 0 32px', display: 'flex', flexDirection: 'column', gap: 24 }}>
        {children ?? (
          <>
            <h1
              style={{
                margin: 0,
                maxWidth: 900,
                fontSize: 'clamp(30px, 4vw, 46px)',
                lineHeight: 1.1,
                fontWeight: 700,
                letterSpacing: '-0.025em',
                textWrap: 'balance' as 'balance',
              }}
            >
              Find a Claude Code plugin. See everything it does before you install.
            </h1>
            {status ? <p style={{ margin: 0, color: '#a3adba' }}>{status}</p> : null}
          </>
        )}
      </section>
    </main>
  );
}

function Search({ query, onChange, onClear }: { query: string; onChange: (q: string) => void; onClear: () => void }) {
  return (
    <>
      <h1
        style={{
          margin: 0,
          maxWidth: 900,
          fontSize: 'clamp(30px, 4vw, 46px)',
          lineHeight: 1.1,
          fontWeight: 700,
          letterSpacing: '-0.025em',
          textWrap: 'balance' as 'balance',
        }}
      >
        Find a Claude Code plugin. See everything it does before you install.
      </h1>
      <div
        className="mk-field"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 14,
          minHeight: 68,
          padding: '0 12px 0 22px',
          background: '#161b23',
          border: '2px solid #475263',
          borderRadius: 10,
          position: 'relative',
        }}
      >
        <SearchIcon />
        <label
          htmlFor="mk-q"
          style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clipPath: 'inset(50%)' }}
        >
          Search plugins, skills, agents and commands
        </label>
        <input
          id="mk-q"
          type="text"
          autoComplete="off"
          spellCheck={false}
          autoFocus
          value={query}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Search plugins, skills, agents, commands"
          style={{
            flex: 1,
            minWidth: 0,
            height: 64,
            padding: 0,
            border: 0,
            background: 'transparent',
            color: '#e9ecf0',
            caretColor: '#ffd84d',
            font: "500 20px 'Schibsted Grotesk', system-ui, sans-serif",
          }}
        />
        {query ? (
          <button
            type="button"
            className="mk-btn"
            onClick={onClear}
            style={{
              flex: 'none',
              height: 44,
              padding: '0 16px',
              border: '1px solid transparent',
              borderRadius: 6,
              background: 'transparent',
              color: '#b4bdc9',
              font: "500 15px 'Schibsted Grotesk', system-ui, sans-serif",
            }}
          >
            Clear
          </button>
        ) : null}
      </div>
    </>
  );
}

function NoResults({ query, onClear }: { query: string; onClear: () => void }) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-start',
        gap: 16,
        padding: '40px 0 96px',
        borderTop: '1px solid #262d38',
      }}
    >
      <h2
        style={{
          margin: 0,
          fontSize: 26,
          lineHeight: 1.25,
          letterSpacing: '-0.015em',
          overflowWrap: 'anywhere',
        }}
      >
        No plugins match “{query}”.
      </h2>
      <p style={{ margin: 0, maxWidth: 560, color: '#d3d8df' }}>
        Request one by opening an issue. The contributing guide explains what to include.
      </p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, paddingTop: 8 }}>
        <a
          href="https://github.com/vpmoon/dev-digest-ai-marketplace/blob/main/docs/CONTRIBUTING.md"
          target="_blank"
          rel="noopener"
          style={{
            display: 'flex',
            alignItems: 'center',
            minHeight: 48,
            padding: '0 20px',
            borderRadius: 6,
            background: '#ffd84d',
            color: '#14171c',
            fontWeight: 700,
            textDecoration: 'none',
          }}
        >
          Request a plugin
        </a>
        <button
          type="button"
          className="mk-btn"
          onClick={onClear}
          style={{
            height: 48,
            padding: '0 20px',
            border: '1px solid #475263',
            borderRadius: 6,
            background: 'transparent',
            color: '#e9ecf0',
            font: "600 16px 'Schibsted Grotesk', system-ui, sans-serif",
          }}
        >
          Show all plugins
        </button>
      </div>
    </div>
  );
}

function EmptyMarketplace() {
  return (
    <section
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: '56px 80px',
        padding: '96px 0',
      }}
    >
      <div
        style={{
          flex: '1 1 440px',
          minWidth: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-start',
          gap: 20,
        }}
      >
        <h1
          style={{
            margin: 0,
            fontSize: 'clamp(32px, 4vw, 48px)',
            lineHeight: 1.1,
            letterSpacing: '-0.025em',
            textWrap: 'balance' as 'balance',
          }}
        >
          The marketplace is empty — be the first to contribute!
        </h1>
        <p style={{ margin: 0, maxWidth: 480, fontSize: 18, color: '#d3d8df' }}>
          Add a plugin folder, register it in{' '}
          <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 16 }}>marketplace.json</span>, and it shows up here after the next build.
        </p>
        <Link
          to="/"
          onClick={(e) => {
            e.preventDefault();
            window.open(
              'https://github.com/vpmoon/dev-digest-ai-marketplace/blob/main/docs/CONTRIBUTING.md',
              '_blank',
              'noopener',
            );
          }}
          style={{
            display: 'flex',
            alignItems: 'center',
            minHeight: 52,
            marginTop: 8,
            padding: '0 24px',
            borderRadius: 6,
            background: '#ffd84d',
            color: '#14171c',
            fontWeight: 700,
            textDecoration: 'none',
          }}
        >
          Read the contributing guide
        </Link>
      </div>
      <div
        aria-hidden="true"
        style={{
          flex: '0 1 400px',
          display: 'flex',
          flexDirection: 'column',
          gap: 18,
          padding: 24,
          border: '2px dashed #475263',
          borderRadius: 10,
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            gap: 12,
            paddingBottom: 14,
            borderBottom: '2px dashed #39424f',
            fontFamily: "'JetBrains Mono', monospace",
          }}
        >
          <span style={{ fontWeight: 700, fontSize: 17 }}>your-plugin-name</span>
          <span style={{ fontSize: 13, lineHeight: '26px', color: '#a3adba' }}>v1.0.0</span>
        </div>
        <span style={{ color: '#a3adba' }}>Short description from plugin.json</span>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px 20px', fontSize: 14, color: '#b4bdc9' }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span className="g" /> skills
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span className="g g-a" /> agents
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span className="g g-c" /> commands
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span className="g g-h" /> hooks
          </span>
        </div>
      </div>
    </section>
  );
}

function extractMatchedWords(matches: readonly FuseResultMatch[] | undefined, words: string[]): string[] {
  if (!matches) return [];
  const found = new Set<string>();
  for (const match of matches) {
    if (!match.value || !match.indices) continue;
    const lowerValue = match.value.toLowerCase();
    for (const [s, e] of match.indices) {
      const snippet = lowerValue.slice(s, e + 1);
      for (const w of words) {
        if (snippet.includes(w)) found.add(w);
      }
    }
  }
  // Also include any search word that appears directly in matched values.
  for (const match of matches) {
    const lowerValue = (match.value ?? '').toLowerCase();
    for (const w of words) {
      if (lowerValue.includes(w)) found.add(w);
    }
  }
  return Array.from(found);
}
