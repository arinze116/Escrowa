export const buttonBase =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium transition-[background-color,border-color,color,transform,opacity] duration-150 ease-out active:scale-[0.97] disabled:pointer-events-none disabled:opacity-45 sm:min-h-11";

export const buttonPrimary = `${buttonBase} border border-mist bg-mist text-iron hover:bg-white`;

export const buttonSecondary = `${buttonBase} border border-line bg-transparent text-mist hover:border-[#4b4c4e] hover:bg-white/[0.04] hover:text-white`;

export const buttonQuiet =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-2 py-2 text-sm font-medium text-muted transition-colors duration-150 hover:text-ink disabled:pointer-events-none disabled:opacity-45 sm:min-h-11";

export const buttonDanger = `${buttonBase} border border-brand/35 bg-ember text-[#ffc9c9] hover:border-brand/60 hover:bg-[#552a2b] hover:text-white`;

export const cardClass = "card-surface";

export const inputClass =
  "input-well min-h-12 w-full rounded-lg px-3.5 py-2.5 text-base text-ink outline-none transition-colors duration-150 placeholder:text-muted focus-visible:border-mist/70 focus-visible:ring-2 focus-visible:ring-white/10 sm:min-h-11";

export const labelClass = "block text-sm font-medium text-mist";

export const helperClass = "mt-2 text-pretty text-[13px] leading-5 text-muted";

export const errorTextClass = "mt-2 text-pretty text-[13px] font-medium leading-5 text-danger";

export const linkClass =
  "font-medium text-mist underline decoration-line underline-offset-4 transition-colors duration-150 hover:text-white";
