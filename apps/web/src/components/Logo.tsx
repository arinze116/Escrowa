export function Logo({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect x="2" y="2" width="28" height="28" rx="7" fill="var(--brand)" />
      <path
        d="M9 12.5 16 9l7 3.5v7L16 23l-7-3.5v-7Z"
        fill="none"
        stroke="var(--on-brand)"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M9 12.5 16 16l7-3.5M16 16v7"
        fill="none"
        stroke="var(--on-brand)"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}
