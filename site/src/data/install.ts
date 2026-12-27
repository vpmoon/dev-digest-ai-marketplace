export const installCommand = (name: string) => `claude plugin install ${name}@dev-digest-ai-marketplace`;

export const marketplaceCommand = 'claude plugin marketplace add vpmoon/dev-digest-ai-marketplace';

export function copyToClipboard(text: string): Promise<void> {
  if (navigator.clipboard?.writeText) {
    return navigator.clipboard.writeText(text).catch(() => fallback(text));
  }
  return Promise.resolve(fallback(text));
}

function fallback(text: string) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  try {
    document.execCommand('copy');
  } catch {
    /* ignore */
  }
  document.body.removeChild(ta);
}

export function repoUrl(name: string) {
  return `https://github.com/vpmoon/dev-digest-ai-marketplace/tree/main/plugins/${name}`;
}

export function blobUrl(path: string) {
  return `https://github.com/vpmoon/dev-digest-ai-marketplace/blob/main/${path}`;
}
