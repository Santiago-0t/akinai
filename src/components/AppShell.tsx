import { NavLink, Outlet } from "react-router";
import { MODULES } from "../modules.ts";

export function AppShell() {
  return (
    <div className="shell">
      <header className="shell__header">
        <NavLink to="/" className="brand" aria-label="akinai, inicio">
          <span className="brand__kanji" aria-hidden="true">商い</span>
          <span className="brand__name">akinai</span>
        </NavLink>

        <nav className="shell__nav" aria-label="Módulos">
          <NavLink to="/" end className="shell__link">
            Inicio
          </NavLink>
          {MODULES.map((module) => (
            <NavLink key={module.path} to={module.path} className="shell__link">
              {module.label}
            </NavLink>
          ))}
        </nav>
      </header>

      <main className="shell__main">
        <Outlet />
      </main>
    </div>
  );
}
