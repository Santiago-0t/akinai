import { useEffect, useState, type MouseEvent, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { THEMES, THEME_EVENT, applyTheme, readTheme, type ThemeId } from "../theme/colorTheme.ts";
import styles from "./ThemeToggle.module.css";

const ICONS: Record<ThemeId, ReactNode> = {
  system: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="3" y="4" width="18" height="12" rx="2" />
      <path d="M8 20h8M12 16v4" />
    </svg>
  ),
  light: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </svg>
  ),
  dark: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />
    </svg>
  ),
};

const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Three-way theme switch. The change is revealed as a circle growing from the
 * clicked button (View Transitions API); without support or with reduced motion
 * it simply switches.
 */
export function ThemeToggle() {
  const [theme, setTheme] = useState<ThemeId>(readTheme);

  // Another switch on the page (header or mobile menu) may change the theme.
  useEffect(() => {
    const sync = (event: Event) => setTheme((event as CustomEvent<ThemeId>).detail);
    window.addEventListener(THEME_EVENT, sync);
    return () => window.removeEventListener(THEME_EVENT, sync);
  }, []);

  const choose = (next: ThemeId, event: MouseEvent<HTMLButtonElement>) => {
    if (next === theme) {
      return;
    }
    const update = () => {
      applyTheme(next);
      // Commit the pressed state synchronously so the new snapshot already shows it.
      flushSync(() => setTheme(next));
    };

    if (!document.startViewTransition || prefersReducedMotion()) {
      update();
      return;
    }

    const rect = event.currentTarget.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const root = document.documentElement;

    root.classList.add("theme-switch");
    const transition = document.startViewTransition(update);
    void transition.ready.then(() => {
      root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        {
          duration: 650,
          easing: "cubic-bezier(0.4, 0, 0.2, 1)",
          pseudoElement: "::view-transition-new(root)",
        },
      );
    });
    void transition.finished.finally(() => root.classList.remove("theme-switch"));
  };

  return (
    <div className={styles.toggle} role="group" aria-label="Tema de color">
      {THEMES.map((option) => (
        <button
          key={option.id}
          type="button"
          className={styles.option}
          aria-pressed={option.id === theme}
          aria-label={option.label}
          title={option.label}
          onClick={(event) => choose(option.id, event)}
        >
          {ICONS[option.id]}
        </button>
      ))}
    </div>
  );
}
