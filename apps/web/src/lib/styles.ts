export const buttonBase =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50";

export const buttonPrimary = `${buttonBase} bg-brand text-on-brand hover:bg-brand-strong`;

export const buttonSecondary = `${buttonBase} border border-line bg-surface text-ink hover:bg-surface-2`;

export const buttonQuiet =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-brand transition-colors hover:bg-brand-soft disabled:cursor-not-allowed disabled:opacity-50";

export const buttonDanger = `${buttonBase} bg-danger text-canvas hover:opacity-90`;

export const cardClass = "rounded-lg border border-line bg-surface";

export const inputClass =
  "min-h-11 w-full rounded border border-line bg-surface px-3 py-2 text-base text-ink placeholder:text-muted/70 focus-visible:border-brand";

export const labelClass = "block text-sm font-semibold text-ink";

export const helperClass = "mt-1 text-sm text-muted";

export const errorTextClass = "mt-1 text-sm font-medium text-danger";
