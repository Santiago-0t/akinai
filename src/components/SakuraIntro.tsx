import { useEffect, useRef, useState, type AnimationEvent, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import styles from "./SakuraIntro.module.css";

const SEEN_KEY = "akinai.intro";
/** How long the petals and the kanji play before the reveal starts. */
const HOLD_MS = 2100;
/** Safety net in case animationend never fires (e.g. animations disabled mid-way). */
const FALLBACK_MS = 4000;

/** Plays once per browser session, never under reduced motion. */
export function shouldPlayIntro(): boolean {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return false;
  }
  try {
    return sessionStorage.getItem(SEEN_KEY) === null;
  } catch {
    return false;
  }
}

function markIntroSeen(): void {
  try {
    sessionStorage.setItem(SEEN_KEY, "visto");
  } catch {
    // Without storage the intro may replay; that is harmless.
  }
}

type Petal = {
  top: number;
  size: number;
  delay: number;
  duration: number;
  drift: number;
  spin: number;
  flip: number;
};

// Seeded generator: the gust looks random but is identical on every visit.
function createPetals(count: number): Petal[] {
  let seed = 20261126;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  return Array.from({ length: count }, () => ({
    top: -10 + random() * 90,
    size: 9 + random() * 13,
    delay: random() * 1.5,
    duration: 2.1 + random() * 1.4,
    drift: 10 + random() * 35,
    spin: 300 + random() * 600,
    flip: 1 + Math.floor(random() * 3),
  }));
}

const PETALS = createPetals(42);
const LETTERS = [..."akinai"];

type Phase = "hold" | "reveal";

/**
 * Full-screen entrance: a gust of sakura petals while 商い is brushed in, then a
 * circle opens from the centre to reveal the page. Click, any key or "Saltar" skips.
 */
type SakuraIntroProps = {
  /** The circle starts opening: the page underneath should start its own entrance. */
  onReveal: () => void;
  /** The overlay is gone and can be unmounted. */
  onDone: () => void;
};

export function SakuraIntro({ onReveal, onDone }: SakuraIntroProps) {
  const [phase, setPhase] = useState<Phase>("hold");
  // A ref keeps the timers below from restarting if the caller passes a new callback.
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  });

  const revealed = useRef(onReveal);
  useEffect(() => {
    revealed.current = onReveal;
  });

  useEffect(() => {
    if (phase === "reveal") {
      revealed.current();
    }
  }, [phase]);

  useEffect(() => {
    markIntroSeen();
    const root = document.documentElement;
    const previousOverflow = root.style.overflow;
    root.style.overflow = "hidden";

    const hold = setTimeout(() => setPhase("reveal"), HOLD_MS);
    const fallback = setTimeout(() => done.current(), FALLBACK_MS);
    const skip = () => setPhase("reveal");
    window.addEventListener("keydown", skip);

    return () => {
      root.style.overflow = previousOverflow;
      clearTimeout(hold);
      clearTimeout(fallback);
      window.removeEventListener("keydown", skip);
    };
  }, []);

  const handleAnimationEnd = (event: AnimationEvent<HTMLDivElement>) => {
    // Only the overlay's own reveal ends the intro, not a petal or letter finishing.
    if (event.target === event.currentTarget && phase === "reveal") {
      done.current();
    }
  };

  return createPortal(
    <div
      className={styles.overlay}
      data-phase={phase}
      onClick={() => setPhase("reveal")}
      onAnimationEnd={handleAnimationEnd}
    >
      <div className={styles.gust} aria-hidden="true">
        {PETALS.map((petal, index) => (
          <span
            key={index}
            className={styles.petal}
            style={
              {
                "--top": `${petal.top}vh`,
                "--size": `${petal.size}px`,
                "--delay": `${petal.delay}s`,
                "--duration": `${petal.duration}s`,
                "--drift": `${petal.drift}vh`,
                "--spin": `${petal.spin}deg`,
                "--flip": petal.flip,
              } as CSSProperties
            }
          />
        ))}
      </div>

      <div className={styles.center} aria-hidden="true">
        <span className={styles.kanji}>商い</span>
        <span className={styles.name}>
          {LETTERS.map((letter, index) => (
            <span key={index} style={{ "--l": index } as CSSProperties}>
              {letter}
            </span>
          ))}
        </span>
      </div>

      <button
        type="button"
        className={styles.skip}
        onClick={(event) => {
          event.stopPropagation();
          setPhase("reveal");
        }}
      >
        Saltar
      </button>
    </div>,
    document.body,
  );
}
