import type { CSSProperties } from "react";
import styles from "./SakuraPetals.module.css";

type Petal = { left: number; size: number; delay: number; duration: number; drift: number };

// Fixed values (not random) so the layout is identical on every render and reload.
const PETALS: readonly Petal[] = [
  { left: 4, size: 12, delay: 0, duration: 11, drift: 60 },
  { left: 14, size: 9, delay: 3.5, duration: 13, drift: -40 },
  { left: 26, size: 14, delay: 7, duration: 12, drift: 80 },
  { left: 37, size: 8, delay: 1.5, duration: 14, drift: 30 },
  { left: 48, size: 11, delay: 5, duration: 10, drift: -70 },
  { left: 59, size: 13, delay: 9, duration: 13, drift: 50 },
  { left: 68, size: 9, delay: 2.5, duration: 11, drift: -30 },
  { left: 77, size: 12, delay: 6.5, duration: 14, drift: 70 },
  { left: 86, size: 10, delay: 4, duration: 12, drift: -60 },
  { left: 95, size: 8, delay: 8, duration: 10, drift: 40 },
];

export function SakuraPetals() {
  return (
    <div className={styles.petals} aria-hidden="true">
      {PETALS.map((petal) => (
        <span
          key={petal.left}
          className={styles.petal}
          style={
            {
              "--left": `${petal.left}%`,
              "--size": `${petal.size}px`,
              "--delay": `${petal.delay}s`,
              "--duration": `${petal.duration}s`,
              "--drift": `${petal.drift}px`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}
