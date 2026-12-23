import type { ReactNode } from "react";

type AlertKind = "error" | "warning" | "info" | "success";

const STYLES: Record<AlertKind, string> = {
  error: "border-brand/30 bg-ember/70 text-[#ffd1d1]",
  warning: "border-warning/25 bg-warning-soft text-warning",
  info: "border-info/20 bg-info-soft text-info",
  success: "border-success/20 bg-success-soft text-success",
};

export function ErrorAlert({
  kind = "error",
  title,
  children,
  action,
  className = "",
}: {
  kind?: AlertKind;
  title?: string;
  children: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  const role = kind === "error" || kind === "warning" ? "alert" : "status";

  return (
    <div
      role={role}
      className={`rounded-lg border px-4 py-3.5 text-[13px] leading-5 ${STYLES[kind]} ${className}`}
    >
      <div className="min-w-0 flex-1">
        {title ? <p className="font-medium">{title}</p> : null}
        <div className={title ? "mt-0.5 opacity-90" : ""}>{children}</div>
        {action ? <div className="mt-3">{action}</div> : null}
      </div>
    </div>
  );
}
