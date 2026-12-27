import { Link } from 'react-router-dom';
import type { Plugin } from '../data/types';
import { copyToClipboard, installCommand, repoUrl } from '../data/install';
import { useToast } from './Toast';
import Highlight from './Highlight';
import { ArrowUpRight } from './Icons';
import { useState } from 'react';
import { t } from '../i18n';

type Props = {
  plugin: Plugin;
  matchedWords: string[];
  via?: { kind: string; name: string };
};

const KIND_CLASS: Record<string, string> = {
  skill: 'g',
  agent: 'g g-a',
  command: 'g g-c',
  hook: 'g g-h',
};

function countsLine(p: Plugin): string {
  const labels = t.pluginPage.stats.labels;
  return t.pluginPage.stats.sentence([
    { count: p.stats.skillsCount, label: labels.skill },
    { count: p.stats.agentsCount, label: labels.agent },
    { count: p.stats.commandsCount, label: labels.command },
    { count: p.stats.hooksCount, label: labels.hook },
  ]);
}

function glyphs(p: Plugin): Array<{ cls: string }> {
  const arr: Array<{ cls: string }> = [];
  const pairs: Array<[number, string]> = [
    [p.stats.skillsCount, KIND_CLASS.skill],
    [p.stats.agentsCount, KIND_CLASS.agent],
    [p.stats.commandsCount, KIND_CLASS.command],
    [p.stats.hooksCount, KIND_CLASS.hook],
  ];
  for (const [count, cls] of pairs) {
    for (let i = 0; i < count; i++) arr.push({ cls });
  }
  return arr;
}

export default function PluginCard({ plugin, matchedWords, via }: Props) {
  const toast = useToast();
  const [copied, setCopied] = useState(false);

  const handleCopy = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    copyToClipboard(installCommand(plugin.name));
    toast.show(t.common.copied);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <article
      className="mk-card"
      style={{
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        gap: 14,
        padding: 20,
        background: '#141921',
        border: '1px solid #2b3340',
        borderRadius: 10,
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'baseline',
          justifyContent: 'space-between',
          gap: 12,
          paddingBottom: 12,
          borderBottom: '1px solid #2b3340',
        }}
      >
        <h2
          style={{
            margin: 0,
            minWidth: 0,
            font: "700 17px/1.35 'JetBrains Mono', monospace",
            letterSpacing: '-0.02em',
            overflowWrap: 'anywhere',
          }}
        >
          <Link
            className="mk-open"
            to={`/plugin/${plugin.name}`}
            style={{ textDecoration: 'none' }}
          >
            <Highlight text={plugin.name} words={matchedWords} />
          </Link>
        </h2>
        <span style={{ flex: 'none', color: '#a3adba', font: "400 13px 'JetBrains Mono', monospace" }}>
          v{plugin.version}
        </span>
      </div>
      <p
        style={{
          margin: 0,
          minHeight: 48,
          color: '#d3d8df',
          display: '-webkit-box',
          WebkitBoxOrient: 'vertical',
          WebkitLineClamp: 2,
          overflow: 'hidden',
        }}
      >
        <Highlight text={plugin.description} words={matchedWords} />
      </p>
      {via ? (
        <p
          style={{
            margin: 0,
            padding: '8px 12px',
            background: '#1f2530',
            borderRadius: 6,
            fontSize: 14,
            color: '#d3d8df',
          }}
        >
          {t.pluginCard.foundInPrefix} {via.kind}{' '}
          <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 13 }}>{via.name}</span>
        </p>
      ) : null}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {plugin.keywords.slice(0, 5).map((k) => (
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
            <Highlight text={k} words={matchedWords} />
          </span>
        ))}
      </div>
      <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: 6, paddingTop: 4 }}>
        <div aria-hidden="true" style={{ display: 'flex', alignItems: 'center', gap: 4, height: 12 }}>
          {glyphs(plugin).map((g, i) => (
            <span key={i} className={g.cls} />
          ))}
        </div>
        <span style={{ fontSize: 14, color: '#d3d8df' }}>{countsLine(plugin)}</span>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <span style={{ flex: 1, minWidth: 0, fontSize: 14, color: '#a3adba' }}>
          {plugin.license} · {plugin.author.name}
        </span>
        <button
          type="button"
          className="mk-btn"
          onClick={handleCopy}
          aria-label={t.pluginCard.aria.copyInstall(plugin.name)}
          style={{
            position: 'relative',
            zIndex: 1,
            minWidth: 116,
            height: 44,
            padding: '0 14px',
            border: '1px solid #475263',
            borderRadius: 6,
            background: '#1c222c',
            color: '#e9ecf0',
            font: "600 14px 'Schibsted Grotesk', system-ui, sans-serif",
          }}
        >
          {copied ? t.common.copied : t.pluginCard.copyInstall}
        </button>
        <a
          className="mk-btn"
          href={repoUrl(plugin.name)}
          target="_blank"
          rel="noopener"
          onClick={(e) => e.stopPropagation()}
          aria-label={t.pluginCard.aria.openGithub(plugin.name)}
          style={{
            position: 'relative',
            zIndex: 1,
            display: 'grid',
            placeItems: 'center',
            width: 44,
            height: 44,
            border: '1px solid #475263',
            borderRadius: 6,
            background: '#1c222c',
            color: '#e9ecf0',
          }}
        >
          <ArrowUpRight />
        </a>
      </div>
    </article>
  );
}
