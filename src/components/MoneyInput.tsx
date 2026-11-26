import {
  useLayoutEffect,
  useRef,
  type ChangeEvent,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { formatNumber } from "../shared/format.ts";
import styles from "./MoneyInput.module.css";
import { cx } from "./cx.ts";
import primitives from "./primitives.module.css";

/** Whole pesos up to 1.000.000.000.000 (13 digits), the domain's limit. */
const MAX_DIGITS = 13;

type MoneyInputProps = {
  id: string;
  name: string;
  /** Formatted value, e.g. "12.500" (what the domain validates). */
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
};

/** Digits only, without leading zeros, formatted with Colombian thousands dots. */
function formatPesosInput(text: string): string {
  const digits = text.replace(/\D/g, "").replace(/^0+(?=\d)/, "").slice(0, MAX_DIGITS);
  return digits ? formatNumber(Number(digits)) : "";
}

/**
 * Colombian peso field: shows "$" and inserts thousands dots while typing. The caret
 * keeps its place counted in digits from the right, so reformatting never moves it.
 */
export function MoneyInput({ id, name, value, onChange, placeholder, ...aria }: MoneyInputProps) {
  const input = useRef<HTMLInputElement>(null);
  const digitsAfterCaret = useRef<number | null>(null);

  useLayoutEffect(() => {
    const element = input.current;
    const keep = digitsAfterCaret.current;
    if (!element || keep === null || document.activeElement !== element) {
      return;
    }
    digitsAfterCaret.current = null;
    let position = element.value.length;
    for (let seen = 0; position > 0 && seen < keep; position--) {
      if (/\d/.test(element.value[position - 1])) {
        seen++;
      }
    }
    element.setSelectionRange(position, position);
  }, [value]);

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const { value: raw, selectionStart } = event.target;
    digitsAfterCaret.current = raw.slice(selectionStart ?? raw.length).replace(/\D/g, "").length;
    onChange(formatPesosInput(raw));
  };

  // Only digits can be typed; the dots are inserted by the formatting.
  const onBeforeInput = (event: FormEvent<HTMLInputElement>) => {
    const data = (event.nativeEvent as InputEvent).data;
    if (data?.length === 1 && !/\d/.test(data)) {
      event.preventDefault();
    }
  };

  // Backspace or Delete next to a dot removes the digit beyond it instead.
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    const element = event.currentTarget;
    const { selectionStart: start, selectionEnd: end, value: text } = element;
    if (start === null || start !== end) {
      return;
    }
    if (event.key === "Backspace" && text[start - 1] === ".") {
      element.setSelectionRange(start - 1, start - 1);
    } else if (event.key === "Delete" && text[start] === ".") {
      element.setSelectionRange(start + 1, start + 1);
    }
  };

  return (
    <div className={styles.wrap}>
      <span className={styles.symbol} aria-hidden="true">
        $
      </span>
      <input
        ref={input}
        id={id}
        name={name}
        className={cx(primitives.input, styles.input)}
        inputMode="numeric"
        autoComplete="off"
        value={value}
        placeholder={placeholder}
        onBeforeInput={onBeforeInput}
        onKeyDown={onKeyDown}
        onChange={handleChange}
        {...aria}
      />
      <span className={styles.currency} aria-hidden="true">
        COP
      </span>
    </div>
  );
}
