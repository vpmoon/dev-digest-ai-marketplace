export function Logo() {
  return (
    <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true">
      <rect x="1" y="1" width="10" height="10" fill="#ffd84d" />
      <circle cx="20" cy="6" r="5" fill="#e9ecf0" />
      <path d="M5 25L10 15H7L2 25Z" fill="#e9ecf0" />
      <circle cx="20" cy="20" r="4" fill="none" stroke="#e9ecf0" strokeWidth="2" />
    </svg>
  );
}

export function ArrowUpRight({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
      <path d="M3 11L11 3M5 3h6v6" />
    </svg>
  );
}

export function ArrowLeft() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
      <path d="M12 7H2M6 3L2 7l4 4" />
    </svg>
  );
}

export function SearchIcon() {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 22 22"
      fill="none"
      stroke="#b4bdc9"
      strokeWidth="2"
      aria-hidden="true"
      style={{ flex: 'none' }}
    >
      <circle cx="9.5" cy="9.5" r="6.5" />
      <path d="M14.5 14.5L20 20" />
    </svg>
  );
}

export function Chevron() {
  return (
    <svg
      className="pl-chev"
      width="12"
      height="12"
      viewBox="0 0 12 12"
      fill="none"
      stroke="#b4bdc9"
      strokeWidth="2"
      aria-hidden="true"
      style={{ flex: 'none', transition: 'transform .15s' }}
    >
      <path d="M4 1.5L8.5 6L4 10.5" />
    </svg>
  );
}

export function WarningIcon({ size = 13 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <path d="M7 1.5L13 12.5H1ZM7 5.5v3.2M7 10.2v1" />
    </svg>
  );
}
