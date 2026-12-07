import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Link, NavLink, useLocation } from "react-router";
import { MODULES } from "../modules.ts";
import { cx } from "./cx.ts";
import styles from "./MobileNav.module.css";
import { CuentaMenu } from "../auth/CuentaMenu.tsx";
import { ThemeToggle } from "./ThemeToggle.tsx";

const LINKS = MODULES.map((module) => ({ path: module.path, label: module.label, kanji: module.kanji }));

/**
 * Phone navigation: a ☰ button opens a side drawer (a native modal <dialog>, so focus is
 * trapped and Escape closes it) that slides in from the left. Picking a link, tapping the
 * backdrop or the ✕ button closes it; the page behind does not scroll while it is open.
 */
export function MobileNav() {
  const drawer = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const dialog = drawer.current;
    if (!dialog) {
      return;
    }
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  // Any navigation (a link here, or Back/Forward) closes the drawer.
  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  return (
    <>
      <button
        type="button"
        className={styles.toggle}
        aria-label="Abrir menú"
        aria-expanded={open}
        aria-controls="mobile-nav"
        onClick={() => setOpen(true)}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 7h16M4 12h16M4 17h16" />
        </svg>
      </button>

      <dialog
        ref={drawer}
        id="mobile-nav"
        className={styles.drawer}
        aria-label="Menú"
        onClose={() => setOpen(false)}
        // A click on the dialog box itself (outside the panel) is a click on the backdrop.
        onClick={(event) => event.target === event.currentTarget && setOpen(false)}
      >
        <div className={styles.panel}>
          <div className={styles.top}>
            {/* The brand leads to the homepage that explains the system, as in the header. */}
            <Link to="/" className={styles.brand} onClick={() => setOpen(false)} aria-label="akinai: qué es y cómo funciona">
              <span className={styles.brandKanji} aria-hidden="true">
                商い
              </span>
              akinai
            </Link>
            <button
              type="button"
              className={styles.close}
              aria-label="Cerrar menú"
              onClick={() => setOpen(false)}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M6 6l12 12M18 6 6 18" />
              </svg>
            </button>
          </div>

          <nav className={styles.links} aria-label="Menú de módulos">
            {LINKS.map((link, index) => (
              <NavLink
                key={link.path}
                to={link.path}
                className={({ isActive }) => cx(styles.link, isActive && styles.active)}
                style={{ "--n": index } as CSSProperties}
                onClick={() => setOpen(false)}
              >
                <span className={styles.kanji} aria-hidden="true">
                  {link.kanji}
                </span>
                {link.label}
              </NavLink>
            ))}
          </nav>

          <div className={styles.footer}>
            <div className={styles.footerFila}>
              <span className={styles.footerLabel}>Tema</span>
              <ThemeToggle />
            </div>
            <CuentaMenu vertical />
          </div>
        </div>
      </dialog>
    </>
  );
}
