import { NavLink, Outlet } from "react-router";
import { MODULES } from "../modules.ts";
import styles from "./AppShell.module.css";
import { cx } from "./cx.ts";

const linkClass = ({ isActive }: { isActive: boolean }) => cx(styles.link, isActive && styles.active);

export function AppShell() {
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
          <NavLink to="/" end className={linkClass}>
            Inicio
          </NavLink>
          {MODULES.map((module) => (
            <NavLink key={module.path} to={module.path} className={linkClass}>
              {module.label}
            </NavLink>
          ))}
        </nav>
      </header>

      <main className={styles.main}>
        <Outlet />
      </main>
    </div>
  );
}
