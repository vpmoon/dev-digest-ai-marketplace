import { useMemo } from 'react';
import { marked } from 'marked';
import DOMPurify from 'dompurify';

marked.setOptions({
  gfm: true,
  breaks: false,
});

export default function Markdown({ source, className }: { source: string; className?: string }) {
  const html = useMemo(() => {
    const rendered = marked.parse(source || '', { async: false }) as string;
    return DOMPurify.sanitize(rendered);
  }, [source]);

  return <div className={className ?? 'prose'} dangerouslySetInnerHTML={{ __html: html }} />;
}
