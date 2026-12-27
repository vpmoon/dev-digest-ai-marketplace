import { Link } from 'react-router-dom';
import { ArrowUpRight, Logo } from './Icons';
import { t } from '../i18n';

export default function Header() {
  return (
    <header style={{ borderBottom: '1px solid #262d38' }}>
      <div
        style={{
          maxWidth: 1240,
          margin: '0 auto',
          padding: '14px 24px',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '8px 12px',
        }}
      >
        <Link
          to="/"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            minHeight: 44,
            fontFamily: "'JetBrains Mono', monospace",
            fontWeight: 700,
            fontSize: 14,
            textDecoration: 'none',
          }}
        >
          <Logo />
          <span>{t.brand.name}</span>
        </Link>
        <a
          href="https://github.com/vpmoon/dev-digest-ai-marketplace"
          target="_blank"
          rel="noopener"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            minHeight: 44,
            fontWeight: 500,
            textDecoration: 'none',
          }}
        >
          {t.brand.github} <ArrowUpRight />
        </a>
      </div>
    </header>
  );
}
