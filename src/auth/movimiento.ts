import { useCallback, useEffect, useRef, useState } from "react";

const reducido = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** How long the ✓ shows before moving on; none with reduced motion. */
export const PAUSA_EXITO_MS = 550;

/**
 * The success moment of a form: `celebrar(siguiente)` shows the ✓ state, then runs
 * `siguiente` (usually a navigation) after a short pause, or at once with reduced motion.
 */
export function useExito() {
  const [exito, setExito] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const celebrar = useCallback((siguiente: () => void) => {
    setExito(true);
    timer.current = window.setTimeout(siguiente, reducido() ? 0 : PAUSA_EXITO_MS);
  }, []);
  return { exito, celebrar };
}

/** A short "no" shake for the card when the server rejects the form. */
export function sacudir(elemento: HTMLElement | null) {
  if (!elemento || reducido()) {
    return;
  }
  elemento.animate(
    [
      { transform: "translateX(0)" },
      { transform: "translateX(-9px)" },
      { transform: "translateX(7px)" },
      { transform: "translateX(-4px)" },
      { transform: "translateX(2px)" },
      { transform: "translateX(0)" },
    ],
    { duration: 420, easing: "ease-out" },
  );
}
