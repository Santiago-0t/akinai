export const THEMES = [
  { id: "system", label: "Tema del sistema" },
  { id: "light", label: "Tema claro" },
  { id: "dark", label: "Tema oscuro" },
] as const;

export type ThemeId = (typeof THEMES)[number]["id"];

/** Also read by the inline script in index.html, which applies the theme before first paint. */
export const THEME_KEY = "akinai.theme";

/** Fired on window after every change, so every theme switch on the page stays in sync. */
export const THEME_EVENT = "akinai:theme";

export function readTheme(): ThemeId {
  try {
    const stored = localStorage.getItem(THEME_KEY);
    return stored === "light" || stored === "dark" ? stored : "system";
  } catch {
    return "system";
  }
}

/** "system" removes data-theme so light-dark() follows the OS; the others force a side. */
export function applyTheme(theme: ThemeId): void {
  const root = document.documentElement;
  if (theme === "system") {
    delete root.dataset.theme;
  } else {
    root.dataset.theme = theme;
  }
  try {
    if (theme === "system") {
      localStorage.removeItem(THEME_KEY);
    } else {
      localStorage.setItem(THEME_KEY, theme);
    }
  } catch {
    // Without storage the choice lasts until the page reloads.
  }
  window.dispatchEvent(new CustomEvent<ThemeId>(THEME_EVENT, { detail: theme }));
}
