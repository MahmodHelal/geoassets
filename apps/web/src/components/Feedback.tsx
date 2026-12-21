import type { ReactNode } from "react";
import s from "./ui.module.css";

/** DS §6: loading, empty and error states. */
export function Skeleton({ rows = 3, label }: { rows?: number; label: string }) {
  return (
    <div role="status" aria-label={label}>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className={s.skeleton} />
      ))}
    </div>
  );
}

export function EmptyState({
  title,
  hint,
  action,
}: {
  title: ReactNode;
  hint?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className={s.empty}>
      <strong>{title}</strong>
      {hint && <div>{hint}</div>}
      {action && <div style={{ marginBlockStart: 12 }}>{action}</div>}
    </div>
  );
}

export function Alert({
  kind,
  title,
  children,
}: {
  kind: "info" | "warn" | "err" | "ok";
  title?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div
      className={`${s.alert} ${s[kind]}`}
      role={kind === "err" || kind === "warn" ? "alert" : "status"}
    >
      {title && <h3>{title}</h3>}
      {children}
    </div>
  );
}
