import { ViewTransition, type ReactNode } from "react";
import { NavLink, Outlet } from "react-router";
import { useSpotlight } from "../hooks/useSpotlight.ts";
import { MODULES } from "../modules.ts";
import styles from "./AppShell.module.css";
import { ThemeToggle } from "./ThemeToggle.tsx";
import { MobileNav } from "./MobileNav.tsx";
import { cx } from "./cx.ts";

const linkClass = ({ isActive }: { isActive: boolean }) => cx(styles.link, isActive && styles.active);

/**
 * Only the active link renders the pill; sharing one name makes it glide between links.
 * Each label gets its own transition name too, so it is painted above the moving pill.
 */
function NavItem({ to, end, children }: { to: string; end?: boolean; children: ReactNode }) {
  return (
    <NavLink to={to} end={end} className={linkClass}>
      {({ isActive }) => (
        <>
          {isActive && (
            <ViewTransition name="nav-pill" share="nav-pill">
              <span className={styles.pill} aria-hidden="true" />
            </ViewTransition>
          )}
          <ViewTransition name={`nav-label-${to === "/" ? "inicio" : to.slice(1)}`} default="nav-label">
            <span className={styles.label}>{children}</span>
          </ViewTransition>
        </>
      )}
    </NavLink>
  );
}

export function AppShell() {
  useSpotlight();

  return (
    <div>
      <header className={styles.header}>
        <NavLink to="/" className={styles.brand} aria-label="akinai, inicio">
          <span className={styles.brandKanji} aria-hidden="true">
            商い
          </span>
          <span className={styles.brandName}>akinai</span>
        </NavLink>

        <nav className={styles.nav} aria-label="Módulos">
          <NavItem to="/" end>
            Inicio
          </NavItem>
          {MODULES.map((module) => (
            <NavItem key={module.path} to={module.path}>
              {module.label}
            </NavItem>
          ))}
        </nav>

        <div className={styles.desktopTheme}>
          <ThemeToggle />
        </div>
        <MobileNav />
      </header>

      {/* Persistent boundary: React animates the outlet on every navigation. */}
      <ViewTransition default="page">
        <main className={styles.main}>
          <Outlet />
        </main>
      </ViewTransition>
    </div>
  );
}
