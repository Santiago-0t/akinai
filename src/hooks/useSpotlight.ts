import { useEffect } from "react";

const MAX_TILT_DEG = 4;

/**
 * One delegated pointer listener for every [data-spotlight] element: it writes the
 * cursor position (--mx, --my) and a tilt (--rx, --ry) that motion.css and the
 * component styles read. Tilt is only applied by CSS when motion is allowed.
 */
export function useSpotlight(): void {
  useEffect(() => {
    let frame = 0;
    let last: PointerEvent | null = null;

    const update = () => {
      frame = 0;
      const event = last;
      if (!event || !(event.target instanceof Element)) {
        return;
      }
      const element = event.target.closest<HTMLElement>("[data-spotlight]");
      if (!element) {
        return;
      }
      const rect = element.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      element.style.setProperty("--mx", `${x}px`);
      element.style.setProperty("--my", `${y}px`);
      element.style.setProperty("--ry", `${((x / rect.width) * 2 - 1) * MAX_TILT_DEG}deg`);
      element.style.setProperty("--rx", `${((y / rect.height) * 2 - 1) * -MAX_TILT_DEG}deg`);
    };

    // Coalesce pointer events into one style write per frame.
    const onMove = (event: PointerEvent) => {
      last = event;
      if (!frame) {
        frame = requestAnimationFrame(update);
      }
    };

    document.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      document.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(frame);
    };
  }, []);
}
