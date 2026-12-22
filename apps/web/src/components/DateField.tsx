import { useRef, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { formatDay, parseDay } from "../shared/format.ts";
import { Field, TextInput } from "./Field.tsx";
import s from "./ui.module.css";

/**
 * AC-13.4 / B-26: a day typed and shown as DD/MM/YYYY. A bare <input type="date"> follows the
 * browser's own format instead, so it is kept only for its calendar, opened by the button.
 * `value` and `onChange` use YYYY-MM-DD; "" means no usable day.
 */
export function DateField({
  label,
  value,
  onChange,
  error,
}: {
  label: string;
  value: string;
  onChange: (day: string) => void;
  error?: ReactNode;
}) {
  const { t } = useTranslation();
  const [text, setText] = useState(formatDay(value));
  const [left, setLeft] = useState(true);
  const [known, setKnown] = useState(value);
  const calendar = useRef<HTMLInputElement>(null);
  // Changed from outside (a removed filter): follow it. Text still being typed stays as it is.
  if (value !== known) {
    setKnown(value);
    if ((parseDay(text) ?? "") !== value) setText(formatDay(value));
  }
  const refused = left && text.trim() !== "" && parseDay(text) === null;

  return (
    <Field label={label} error={refused ? t("errors.date_format") : error}>
      {(p) => (
        <div className={s.date}>
          <TextInput
            {...p}
            dir="ltr"
            inputMode="numeric"
            autoComplete="off"
            placeholder="DD/MM/YYYY"
            value={text}
            onFocus={() => setLeft(false)}
            onChange={(e) => {
              setText(e.target.value);
              onChange(parseDay(e.target.value) ?? "");
            }}
            onBlur={() => {
              setLeft(true);
              const day = parseDay(text);
              if (day) setText(formatDay(day));
            }}
          />
          <input
            ref={calendar}
            className={s.dateCalendar}
            type="date"
            tabIndex={-1}
            aria-hidden="true"
            value={value}
            onChange={(e) => {
              setText(formatDay(e.target.value));
              onChange(e.target.value);
            }}
          />
          <button
            type="button"
            className={s.dateButton}
            aria-label={t("common.openCalendar", { label })}
            onClick={() => calendar.current?.showPicker()}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
              <path
                d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>
      )}
    </Field>
  );
}
