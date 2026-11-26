import { useEffect, useId, useMemo, useState, type KeyboardEvent, type ReactNode } from "react";
import type { Charset } from "../shared/charset.ts";
import { foldText } from "../shared/text.ts";
import styles from "./Autocomplete.module.css";
import { cx } from "./cx.ts";
import primitives from "./primitives.module.css";
import { restrictInput } from "./restrictInput.ts";

export type Suggestions = {
  /** Everything that can be suggested. */
  all: readonly string[];
  /** Shown when the field is empty (e.g. capitals). */
  initial: readonly string[];
};

type AutocompleteProps = {
  id: string;
  name: string;
  value: string;
  onChange: (value: string) => void;
  /** Loaded on first focus, so large lists stay out of the main bundle. */
  loadSuggestions: () => Promise<Suggestions>;
  charset?: Charset;
  placeholder?: string;
  maxResults?: number;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
};

/** Starts-with first, then word starts, then anywhere; all ignoring case and accents. */
function rank(options: readonly string[], query: string, limit: number): string[] {
  const needle = foldText(query.trim());
  const scored: [number, string][] = [];
  for (const option of options) {
    const folded = foldText(option);
    const at = folded.indexOf(needle);
    if (at === -1) {
      continue;
    }
    scored.push([at === 0 ? 0 : folded[at - 1] === " " ? 1 : 2, option]);
  }
  return scored
    .sort((a, b) => a[0] - b[0])
    .slice(0, limit)
    .map(([, option]) => option);
}

/** Bolds the matched part; folding keeps indexes because names arrive in NFC. */
function highlight(text: string, query: string): ReactNode {
  const needle = foldText(query.trim());
  const at = needle ? foldText(text).indexOf(needle) : -1;
  if (at === -1) {
    return text;
  }
  return (
    <>
      {text.slice(0, at)}
      <mark className={styles.mark}>{text.slice(at, at + needle.length)}</mark>
      {text.slice(at + needle.length)}
    </>
  );
}

/**
 * Combobox (WAI-ARIA 1.2 pattern): type to filter, arrows to move, Enter to pick,
 * Escape to close. Free text is still allowed; suggestions only help.
 */
export function Autocomplete({
  id,
  name,
  value,
  onChange,
  loadSuggestions,
  charset,
  placeholder,
  maxResults = 50,
  ...aria
}: AutocompleteProps) {
  const listId = useId();
  const [suggestions, setSuggestions] = useState<Suggestions | null>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);

  const results = useMemo(() => {
    if (!suggestions) {
      return [];
    }
    return value.trim() ? rank(suggestions.all, value, maxResults) : [...suggestions.initial];
  }, [suggestions, value, maxResults]);

  const loading = open && suggestions === null;
  const expanded = open && (loading || results.length > 0);
  const optionId = (index: number) => `${listId}-${index}`;

  useEffect(() => {
    if (expanded && active >= 0) {
      document.getElementById(optionId(active))?.scrollIntoView({ block: "nearest" });
    }
  });

  const ensureLoaded = () => {
    if (!suggestions) {
      void loadSuggestions().then(setSuggestions);
    }
  };

  const pick = (option: string) => {
    onChange(option);
    setOpen(false);
    setActive(-1);
  };

  const handleChange = (next: string) => {
    onChange(next);
    setOpen(true);
    setActive(-1);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      ensureLoaded();
      setOpen(true);
      setActive((current) => Math.min(current + 1, results.length - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((current) => Math.max(current - 1, 0));
    } else if (event.key === "Enter" && expanded && active >= 0) {
      event.preventDefault();
      pick(results[active]);
    } else if (event.key === "Escape" && expanded) {
      // Close the list without closing the dialog around it.
      event.preventDefault();
      setOpen(false);
    } else if (event.key === "Tab") {
      setOpen(false);
    }
  };

  const changeProps = charset
    ? restrictInput(charset, handleChange)
    : { onChange: (e: { target: { value: string } }) => handleChange(e.target.value) };

  return (
    <div className={styles.wrap}>
      <input
        id={id}
        name={name}
        className={primitives.input}
        value={value}
        placeholder={placeholder}
        autoComplete="off"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={expanded}
        aria-controls={listId}
        aria-activedescendant={expanded && active >= 0 ? optionId(active) : undefined}
        onFocus={() => {
          ensureLoaded();
          setOpen(true);
        }}
        onBlur={() => setOpen(false)}
        onKeyDown={onKeyDown}
        {...changeProps}
        {...aria}
      />
      <ul
        id={listId}
        role="listbox"
        className={cx(styles.list, expanded && styles.open)}
        // Keep focus in the input while clicking an option.
        onMouseDown={(event) => event.preventDefault()}
      >
        {loading && (
          <li className={styles.status} role="option" aria-disabled="true" aria-selected="false">
            Cargando…
          </li>
        )}
        {expanded &&
          !loading &&
          results.map((option, index) => {
            const [primary, ...rest] = option.split(", ");
            return (
              <li
                key={option}
                id={optionId(index)}
                role="option"
                aria-selected={index === active}
                className={styles.option}
                onClick={() => pick(option)}
                onMouseMove={() => setActive(index)}
              >
                <span>{highlight(primary, value)}</span>
                {rest.length > 0 && <span className={styles.secondary}>{rest.join(", ")}</span>}
              </li>
            );
          })}
      </ul>
    </div>
  );
}
