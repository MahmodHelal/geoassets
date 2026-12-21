import type { AssetStatus } from "@geoassets/shared";
import { useTranslation } from "react-i18next";
import s from "./ui.module.css";

/** DS §2.2: status is shape + colour + text, never colour alone (DEC-37, DEC-45). */
const colour: Record<AssetStatus, string> = {
  good: "var(--good)",
  needs_maintenance: "var(--maint)",
  out_of_service: "var(--out)",
};

export function StatusIcon({ status, size = 14 }: { status: AssetStatus; size?: number }) {
  const c = size / 2;
  const h = size / 2 - 1;
  const common = { fill: colour[status], stroke: "#fff", strokeWidth: 1.5 };
  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      aria-hidden="true"
      focusable="false"
    >
      {status === "good" && <circle cx={c} cy={c} r={h} {...common} />}
      {status === "needs_maintenance" && (
        <path
          data-shape="triangle"
          d={`M${c} ${c - h}L${c + h} ${c + h * 0.8}L${c - h} ${c + h * 0.8}Z`}
          {...common}
        />
      )}
      {status === "out_of_service" && (
        <rect x={c - h * 0.85} y={c - h * 0.85} width={h * 1.7} height={h * 1.7} {...common} />
      )}
    </svg>
  );
}

export function StatusBadge({ status }: { status: AssetStatus }) {
  const { t } = useTranslation();
  return (
    <span className={s.badge}>
      <StatusIcon status={status} />
      {t(`status.${status}`)}
    </span>
  );
}
