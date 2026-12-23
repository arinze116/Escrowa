export function Logo({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true" fill="none">
      <path
        d="M12.4 7.2C8.1 10.5 8.1 21.5 12.4 24.8"
        stroke="var(--brand)"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <path
        d="M19.6 7.2C23.9 10.5 23.9 21.5 19.6 24.8"
        stroke="var(--brand)"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <circle cx="16" cy="16" r="3" fill="var(--brand)" />
    </svg>
  );
}
