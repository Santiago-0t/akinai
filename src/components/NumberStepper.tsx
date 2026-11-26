import { useEffect, useRef, type KeyboardEvent, type PointerEvent } from "react";
import { CHARSETS } from "../shared/charset.ts";
import styles from "./NumberStepper.module.css";
import { cx } from "./cx.ts";
import primitives from "./primitives.module.css";
import { restrictInput } from "./restrictInput.ts";

type NumberStepperProps = {
  id: string;
  name: string;
  /** Whole number as text; empty means 0, which the placeholder shows. */
  value: string;
  onChange: (value: string) => void;
  /** Used in the buttons' accessible names: "Aumentar {label}". */
  label: string;
  min?: number;
  max?: number;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
};

const HOLD_DELAY_MS = 400;
const REPEAT_MS = 70;

/** Typed whole number without leading zeros ("007" → "7"). */
const normalize = (text: string) => text.replace(/^0+(?=\d)/, "");

/**
 * Whole-number field with − and + buttons (hold to repeat) and arrow keys.
 * Empty shows "0" as a placeholder, so typing never has to delete a 0 first.
 */
export function NumberStepper({
  id,
  name,
  value,
  onChange,
  label,
  min = 0,
  max = Number.MAX_SAFE_INTEGER,
  ...aria
}: NumberStepperProps) {
  const current = value === "" ? 0 : Number(value);
  // The latest value, read by the hold-to-repeat timer between renders.
  const latest = useRef(current);
  useEffect(() => {
    latest.current = current;
  }, [current]);
  const timers = useRef<{ delay?: number; repeat?: number }>({});

  const step = (delta: number) => {
    const next = Math.min(max, Math.max(min, latest.current + delta));
    latest.current = next;
    onChange(String(next));
  };

  const stopHold = () => {
    clearTimeout(timers.current.delay);
    clearInterval(timers.current.repeat);
  };

  const startHold = (delta: number) => {
    step(delta);
    stopHold();
    timers.current.delay = window.setTimeout(() => {
      timers.current.repeat = window.setInterval(() => step(delta), REPEAT_MS);
    }, HOLD_DELAY_MS);
  };

  useEffect(() => stopHold, []);

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      event.preventDefault();
      step(event.key === "ArrowUp" ? 1 : -1);
    }
  };

  const holdProps = (delta: number) => ({
    onPointerDown: (event: PointerEvent) => {
      if (event.button === 0) {
        startHold(delta);
      }
    },
    onPointerUp: stopHold,
    onPointerLeave: stopHold,
    onPointerCancel: stopHold,
    // Keyboard activation (Enter/Space on the button) gives a single step.
    onKeyDown: (event: KeyboardEvent) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        step(delta);
      }
    },
  });

  return (
    <div className={styles.stepper}>
      <button
        type="button"
        className={styles.button}
        aria-label={`Disminuir ${label}`}
        disabled={current <= min}
        {...holdProps(-1)}
      >
        −
      </button>
      <input
        id={id}
        name={name}
        className={cx(primitives.input, styles.input)}
        inputMode="numeric"
        autoComplete="off"
        placeholder={String(min)}
        value={value}
        onKeyDown={onKeyDown}
        {...restrictInput(CHARSETS.entero, (text) => onChange(normalize(text)))}
        {...aria}
      />
      <button
        type="button"
        className={styles.button}
        aria-label={`Aumentar ${label}`}
        disabled={current >= max}
        {...holdProps(1)}
      >
        +
      </button>
    </div>
  );
}
