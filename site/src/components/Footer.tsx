import { t } from '../i18n';

export default function Footer() {
  return (
    <footer style={{ borderTop: '1px solid #262d38' }}>
      <div
        style={{
          maxWidth: 1240,
          margin: '0 auto',
          padding: '20px 24px',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: '4px 28px',
          fontSize: 14,
          color: '#a3adba',
        }}
      >
        <span>{t.brand.license}</span>
        <a
          href="https://github.com/vpmoon/dev-digest-ai-marketplace"
          target="_blank"
          rel="noopener"
          style={{ display: 'inline-flex', alignItems: 'center', minHeight: 44 }}
        >
          {t.brand.repository}
        </a>
        <span>{t.brand.specVersion}</span>
      </div>
    </footer>
  );
}
