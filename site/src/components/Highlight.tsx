type Props = {
  text: string;
  words: string[];
};

function escapeRegExp(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export default function Highlight({ text, words }: Props) {
  if (!words.length) return <>{text}</>;
  const re = new RegExp(`(${words.map(escapeRegExp).join('|')})`, 'ig');
  const parts = text.split(re).filter(Boolean);
  const lowered = new Set(words.map((w) => w.toLowerCase()));
  return (
    <>
      {parts.map((part, i) =>
        lowered.has(part.toLowerCase()) ? (
          <span key={i} className="mk-hit">
            {part}
          </span>
        ) : (
          <span key={i}>{part}</span>
        ),
      )}
    </>
  );
}
