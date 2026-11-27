import { useLayoutEffect, type RefObject } from "react";

/**
 * Sets --caja-top on the page element (its distance from the top of the document), so
 * caja.module.css can make the point-of-sale page fill the window below the header.
 * `ready` re-measures once the page's content has loaded.
 */
export function useCajaHeight(pagina: RefObject<HTMLElement | null>, ready: unknown) {
  useLayoutEffect(() => {
    const element = pagina.current;
    if (!element) {
      return;
    }
    const measure = () => {
      const top = element.getBoundingClientRect().top + window.scrollY;
      element.style.setProperty("--caja-top", `${Math.round(top)}px`);
    };
    measure();
    addEventListener("resize", measure);
    return () => removeEventListener("resize", measure);
  }, [pagina, ready]);
}
