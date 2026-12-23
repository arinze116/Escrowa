export function Logo({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true" fill="none">
      <path
        d="M14.2 4.4 5.8 7.8v8c0 5.4 3.2 9.6 8.1 11.6"
        stroke="var(--brand)"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M17.8 4.4 26.2 7.8v8c0 5.4-3.2 9.6-8.1 11.6"
        stroke="var(--brand)"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="16" cy="16" r="2.5" fill="var(--brand)" />
    </svg>
  );
}
