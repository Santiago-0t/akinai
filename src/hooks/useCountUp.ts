import { useEffect, useRef, useState } from "react";

function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Tweens a number towards `target` with an ease-out curve. The first run counts up
 * from 0; later changes continue from the value currently shown, so a running total
 * glides instead of restarting. Under reduced motion it jumps straight to the target.
 */
export function useCountUp(target: number, durationMs = 1400, delayMs = 0): number {
  const [value, setValue] = useState(() => (prefersReducedMotion() ? target : 0));
  const shown = useRef(value);

  useEffect(() => {
    if (prefersReducedMotion()) {
      shown.current = target;
      setValue(target);
      return;
    }

    const from = shown.current;
    let frame = 0;
    let start: number | undefined;

    const tick = (now: number) => {
      start ??= now + delayMs;
      const elapsed = now - start;
      if (elapsed >= 0) {
        const progress = Math.min(elapsed / durationMs, 1);
        const eased = 1 - (1 - progress) ** 3;
        const next = Math.round(from + (target - from) * eased);
        shown.current = next;
        setValue(next);
        if (progress === 1) {
          return;
        }
      }
      frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, durationMs, delayMs]);

  return value;
}
