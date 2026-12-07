import { ViewTransition, type ReactNode } from "react";
import { NavLink, Outlet, useLocation } from "react-router";
import { useSpotlight } from "../hooks/useSpotlight.ts";
import { MODULES } from "../modules.ts";
import styles from "./AppShell.module.css";
import { AvisoDemo } from "../auth/AvisoDemo.tsx";
import { CuentaMenu } from "../auth/CuentaMenu.tsx";
import { ImportarDemo } from "../auth/ImportarDemo.tsx";
import { Footer } from "./Footer.tsx";
import { ThemeToggle } from "./ThemeToggle.tsx";
import { MobileNav } from "./MobileNav.tsx";
import { cx } from "./cx.ts";

const linkClass = ({ isActive }: { isActive: boolean }) => cx(styles.link, isActive && styles.active);

/**
 * Only the active link renders the pill; sharing one name makes it glide between links.
 * Each label gets its own transition name too, so it is painted above the moving pill.
 */
function NavItem({ to, children }: { to: string; children: ReactNode }) {
  return (
    <NavLink to={to} className={linkClass}>
      {({ isActive }) => (
        <>
          {isActive && (
            <ViewTransition name="nav-pill" share="nav-pill">
              <span className={styles.pill} aria-hidden="true" />
            </ViewTransition>
          )}
          <ViewTransition name={`nav-label-${to.slice(1)}`} default="nav-label">
            <span className={styles.label}>{children}</span>
          </ViewTransition>
        </>
      )}
    </NavLink>
  );
}

/** The sale and purchase pages fill the window exactly; a footer there would add page scroll. */
const PAGINAS_DE_CAJA = /^\/(ventas|compras)\/nueva\/?$/;

export function AppShell() {
  useSpotlight();
  const { pathname } = useLocation();

  return (
    <div>
      <header className={styles.header}>
        <NavLink to="/" className={styles.brand} aria-label="akinai: qué es y cómo funciona">
          <span className={styles.brandKanji} aria-hidden="true">
            商い
          </span>
          <span className={styles.brandName}>akinai</span>
        </NavLink>

        <nav className={styles.nav} aria-label="Módulos">
          {MODULES.map((module) => (
            <NavItem key={module.path} to={module.path}>
              {module.label}
            </NavItem>
          ))}
        </nav>

        <div className={styles.desktopTheme}>
          <ThemeToggle />
        </div>
        <div className={styles.desktopCuenta}>
          <CuentaMenu />
        </div>
        <MobileNav />
      </header>

      {pathname !== "/" && <AvisoDemo />}
      <ImportarDemo />

      {/* Persistent boundary: React animates the outlet on every navigation. */}
      <ViewTransition default="page">
        <main className={styles.main}>
          <Outlet />
        </main>
      </ViewTransition>
      {!PAGINAS_DE_CAJA.test(pathname) && <Footer />}
    </div>
  );
}
