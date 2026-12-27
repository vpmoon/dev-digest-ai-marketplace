import { useState } from 'react';
import { copyToClipboard } from '../data/install';
import { useToast } from './Toast';
import { t } from '../i18n';

type Props = {
  command: string;
  variant?: 'primary' | 'secondary';
};

export default function CopyBlock({ command, variant = 'secondary' }: Props) {
  const [copied, setCopied] = useState(false);
  const toast = useToast();

  const onCopy = () => {
    copyToClipboard(command);
    toast.show(t.common.copied);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const isPrimary = variant === 'primary';

  return (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: '12px 16px',
        padding: '12px 12px 12px 18px',
        background: '#090b0f',
        border: `1px solid ${isPrimary ? '#ffd84d' : '#2b3340'}`,
        borderRadius: 8,
      }}
    >
      <pre
        tabIndex={0}
        style={{
          flex: '1 1 260px',
          minWidth: 0,
          margin: 0,
          padding: '6px 0',
          whiteSpace: 'pre-wrap',
          overflowWrap: 'anywhere',
          fontFamily: "'JetBrains Mono', monospace",
          fontSize: 14,
          lineHeight: 1.6,
          color: '#e9ecf0',
          background: 'transparent',
          border: 0,
        }}
      >
        {command}
      </pre>
      <button
        type="button"
        className={isPrimary ? 'pl-pri' : 'mk-btn'}
        onClick={onCopy}
        aria-label={t.copyBlock.aria.copyCommand(command)}
        style={{
          flex: 'none',
          minWidth: 92,
          height: 44,
          padding: '0 16px',
          borderRadius: 6,
          font: "700 15px 'Schibsted Grotesk', system-ui, sans-serif",
          border: isPrimary ? 0 : '1px solid #475263',
          background: isPrimary ? '#ffd84d' : '#1c222c',
          color: isPrimary ? '#14171c' : '#e9ecf0',
        }}
      >
        {copied ? t.common.copied : t.common.copy}
      </button>
    </div>
  );
}
