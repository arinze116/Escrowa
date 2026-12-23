export function Logo({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true" fill="none">
      <path
        d="M13.2 6.8C7.6 10.5 7.6 21.5 13.2 25.2"
        stroke="var(--brand)"
        strokeWidth="3.4"
        strokeLinecap="round"
      />
      <path
        d="M18.8 6.8C24.4 10.5 24.4 21.5 18.8 25.2"
        stroke="var(--brand)"
        strokeWidth="3.4"
        strokeLinecap="round"
      />
      <circle cx="16" cy="16" r="3.4" fill="var(--brand)" />
    </svg>
  );
}
