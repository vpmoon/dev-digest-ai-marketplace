import { Link, useParams } from 'react-router-dom';
import { t } from '../i18n';

export default function NotFoundPage({ pluginName }: { pluginName?: string }) {
  const params = useParams<{ name?: string }>();
  const name = pluginName ?? params.name ?? '';

  return (
    <main
      style={{
        width: '100%',
        maxWidth: 1240,
        margin: '0 auto',
        padding: '112px 24px',
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-start',
        gap: 20,
      }}
    >
      <h1
        style={{
          margin: 0,
          maxWidth: 820,
          fontSize: 'clamp(28px, 4vw, 44px)',
          lineHeight: 1.2,
          letterSpacing: '-0.025em',
          textWrap: 'balance' as 'balance',
        }}
      >
        {name ? (
          <>
            {t.notFoundPage.pluginPrefix}{' '}
            <span
              style={{
                fontFamily: "'JetBrains Mono', monospace",
                fontSize: '0.86em',
                letterSpacing: '-0.04em',
                overflowWrap: 'anywhere',
              }}
            >
              {name}
            </span>{' '}
            {t.notFoundPage.pluginSuffix}
          </>
        ) : (
          t.notFoundPage.pageNotFound
        )}
      </h1>
      <p style={{ margin: 0, fontSize: 18, color: '#d3d8df' }}>{t.notFoundPage.body}</p>
      <Link
        to="/"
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
        {t.notFoundPage.backToSearch}
      </Link>
    </main>
  );
}
