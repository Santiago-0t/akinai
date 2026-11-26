import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { foldText } from "../shared/text.ts";
import { cx } from "./cx.ts";
import primitives from "./primitives.module.css";
import styles from "./Select.module.css";

export type SelectOption<T extends string> = {
  value: T;
  label: string;
  /** Secondary text on the right, e.g. price and stock. */
  hint?: string;
  disabled?: boolean;
};

type SelectProps<T extends string> = {
  id: string;
  name: string;
  value: T | "";
  options: readonly SelectOption<T>[];
  onChange: (value: T) => void;
  placeholder?: string;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
};

const GAP = 6;
const MAX_HEIGHT = 288;

/**
 * Select-only combobox (WAI-ARIA 1.2) with its own list, drawn by the page instead of the
 * browser's native popup: it opens below the field, or above when there is no room, inside
 * the top layer (Popover API), so neither the screen edge nor a dialog can cut it off.
 * Keys: ↑/↓, Home/End, Enter/Space, Escape, and typing a letter jumps to matching options.
 */
export function Select<T extends string>({
  id,
  name,
  value,
  options,
  onChange,
  placeholder = "Elija una opción…",
  ...aria
}: SelectProps<T>) {
  const listId = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const typed = useRef({ text: "", at: 0 });
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [placeAbove, setPlaceAbove] = useState(false);

  const selected = options.find((option) => option.value === value);
  const optionId = (index: number) => `${listId}-${index}`;
  const enabledIndexes = options.flatMap((option, index) => (option.disabled ? [] : [index]));

  const position = useCallback(() => {
    const button = trigger.current;
    const popup = list.current;
    if (!button || !popup) {
      return;
    }
    const rect = button.getBoundingClientRect();
    const height = Math.min(popup.scrollHeight, MAX_HEIGHT);
    const below = innerHeight - rect.bottom - GAP;
    const above = rect.top - GAP;
    const flip = below < height && above > below;
    setPlaceAbove(flip);
    popup.style.left = `${rect.left}px`;
    popup.style.width = `${rect.width}px`;
    popup.style.maxHeight = `${Math.max(120, Math.min(MAX_HEIGHT, flip ? above : below) - GAP)}px`;
    popup.style.top = flip ? "" : `${rect.bottom + GAP}px`;
    popup.style.bottom = flip ? `${innerHeight - rect.top + GAP}px` : "";
  }, []);

  const openList = (startAt?: number) => {
    setOpen(true);
    const current = options.findIndex((option) => option.value === value);
    setActive(startAt ?? (current >= 0 ? current : (enabledIndexes[0] ?? -1)));
  };

  const close = () => setOpen(false);

  const choose = (index: number) => {
    const option = options[index];
    if (option && !option.disabled) {
      onChange(option.value);
      close();
    }
  };

  // Show or hide the popover, and keep it glued to the field while open.
  useLayoutEffect(() => {
    const popup = list.current;
    if (!popup) {
      return;
    }
    if (open) {
      if (!popup.matches(":popover-open")) {
        popup.showPopover();
      }
      position();
      addEventListener("resize", position);
      addEventListener("scroll", position, true);
      return () => {
        removeEventListener("resize", position);
        removeEventListener("scroll", position, true);
      };
    }
    if (popup.matches(":popover-open")) {
      popup.hidePopover();
    }
    return undefined;
  }, [open, position]);

  // A press outside the field and its list closes it.
  useEffect(() => {
    if (!open) {
      return;
    }
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!trigger.current?.contains(target) && !list.current?.contains(target)) {
        close();
      }
    };
    document.addEventListener("pointerdown", onPointerDown, true);
    return () => document.removeEventListener("pointerdown", onPointerDown, true);
  }, [open]);

  useEffect(() => {
    if (open && active >= 0) {
      document.getElementById(optionId(active))?.scrollIntoView({ block: "nearest" });
    }
  });

  const move = (step: 1 | -1) => {
    const position = enabledIndexes.indexOf(active);
    const next = enabledIndexes[Math.min(enabledIndexes.length - 1, Math.max(0, position + step))];
    setActive(next ?? active);
  };

  // Typing letters jumps to the next option starting with them ("ca" → Caja).
  const typeAhead = (char: string) => {
    const now = Date.now();
    const text = now - typed.current.at < 700 ? typed.current.text + char : char;
    typed.current = { text, at: now };
    const needle = foldText(text);
    const start = text.length === 1 ? active + 1 : Math.max(active, 0);
    const order = [...enabledIndexes.filter((i) => i >= start), ...enabledIndexes.filter((i) => i < start)];
    const match = order.find((i) => foldText(options[i].label).startsWith(needle));
    if (match !== undefined) {
      if (open) {
        setActive(match);
      } else {
        onChange(options[match].value);
      }
    }
  };

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const { key } = event;
    if (key === "ArrowDown" || key === "ArrowUp") {
      event.preventDefault();
      if (open) {
        move(key === "ArrowDown" ? 1 : -1);
      } else {
        openList();
      }
    } else if (key === "Home" || key === "End") {
      event.preventDefault();
      if (!open) {
        openList();
      }
      setActive(key === "Home" ? (enabledIndexes[0] ?? -1) : (enabledIndexes.at(-1) ?? -1));
    } else if (key === "Enter" || key === " ") {
      event.preventDefault();
      if (open) {
        choose(active);
      } else {
        openList();
      }
    } else if (key === "Escape" && open) {
      // Close the list, not the dialog around it.
      event.preventDefault();
      close();
    } else if (key === "Tab") {
      close();
    } else if (key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      typeAhead(key);
    }
  };

  return (
    <div className={styles.wrap}>
      <button
        ref={trigger}
        id={id}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open && active >= 0 ? optionId(active) : undefined}
        className={cx(primitives.input, styles.trigger)}
        data-value={value}
        onClick={() => (open ? close() : openList())}
        onKeyDown={onKeyDown}
        {...aria}
      >
        <span className={cx(styles.value, !selected && styles.placeholder)}>
          {selected?.label ?? placeholder}
        </span>
        <svg className={styles.chevron} viewBox="0 0 24 24" aria-hidden="true">
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
      {/* Keeps the value readable by name, like a native field. */}
      <input type="hidden" name={name} value={value} />
      <ul
        ref={list}
        id={listId}
        role="listbox"
        popover="manual"
        className={cx(styles.list, placeAbove && styles.above)}
        // Keep focus on the field while picking with the mouse.
        onMouseDown={(event) => event.preventDefault()}
      >
        {options.map((option, index) => (
          <li
            key={option.value}
            id={optionId(index)}
            role="option"
            aria-selected={option.value === value}
            aria-disabled={option.disabled || undefined}
            data-value={option.value}
            data-active={index === active || undefined}
            className={styles.option}
            onClick={() => choose(index)}
            onMouseMove={() => !option.disabled && setActive(index)}
          >
            <span className={styles.label}>{option.label}</span>
            {option.hint && <span className={styles.hint}>{option.hint}</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}
