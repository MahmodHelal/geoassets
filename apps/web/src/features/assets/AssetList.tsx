import { useVirtualizer } from "@tanstack/react-virtual";
import { useEffect, useRef, type KeyboardEvent } from "react";
import { useTranslation } from "react-i18next";
import { StatusBadge } from "../../components/Status.tsx";
import { formatDate } from "../../shared/format.ts";
import type { AssetItem } from "./data.ts";
import s from "./assets.module.css";

/** D-03 list (FD F-09): virtualized rows; arrow keys move between rows; Enter selects. */
export function AssetList({
  items,
  selectedId,
  onSelect,
  categoryName,
}: {
  items: AssetItem[];
  selectedId?: string;
  onSelect: (id: string) => void;
  categoryName: (id: string) => string;
}) {
  const { t } = useTranslation();
  const scroller = useRef<HTMLDivElement>(null);
  // eslint-disable-next-line react-hooks/incompatible-library -- TanStack Virtual is not memoized by the compiler; nothing here depends on that
  const virtual = useVirtualizer({
    count: items.length,
    getScrollElement: () => scroller.current,
    estimateSize: () => 72,
    overscan: 8,
  });
  const selectedIndex = items.findIndex((a) => a.id === selectedId);

  useEffect(() => {
    if (selectedIndex >= 0) virtual.scrollToIndex(selectedIndex, { align: "auto" });
  }, [selectedIndex, virtual]);

  function onKey(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const next = Math.min(
      items.length - 1,
      Math.max(0, selectedIndex + (e.key === "ArrowDown" ? 1 : -1)),
    );
    if (items[next]) onSelect(items[next].id);
  }

  return (
    <div
      ref={scroller}
      className={s.listScroll}
      role="listbox"
      aria-label={t("assets.listLabel")}
      data-testid="asset-list"
      tabIndex={0}
      onKeyDown={onKey}
      aria-activedescendant={selectedId ? `asset-${selectedId}` : undefined}
    >
      <div style={{ blockSize: virtual.getTotalSize(), position: "relative" }}>
        {virtual.getVirtualItems().map((v) => {
          const a = items[v.index]!;
          return (
            <div
              key={a.id}
              id={`asset-${a.id}`}
              role="option"
              aria-selected={a.id === selectedId}
              className={s.row}
              style={{
                position: "absolute",
                insetBlockStart: 0,
                insetInlineStart: 0,
                inlineSize: "100%",
                transform: `translateY(${v.start}px)`,
              }}
              data-index={v.index}
              ref={virtual.measureElement}
              onClick={() => onSelect(a.id)}
            >
              <span className={s.name}>
                <span className="num">{a.number}</span> · <bdi>{a.name}</bdi>
              </span>
              <StatusBadge status={a.status} />
              <span className={s.meta}>
                {categoryName(a.categoryId)} ·{" "}
                <span className="num">{formatDate(a.registeredAt)}</span>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
