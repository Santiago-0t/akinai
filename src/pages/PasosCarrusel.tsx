import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { Link } from "react-router";
import { cx } from "../components/cx.ts";
import type { Accent } from "../modules.ts";
import styles from "./PasosCarrusel.module.css";

export type Paso = {
  kanji: string;
  accent: Accent;
  titulo: string;
  texto: string;
  puntos: readonly string[];
  enlace: { to: string; label: string };
};

/** Time each step stays before the carousel moves on by itself. */
export const INTERVALO_MS = 5000;
/** Pixels a drag must travel to change step (or a quick flick, see VELOCIDAD). */
const UMBRAL_PX = 60;
const VELOCIDAD = 0.5; // px per ms

const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * The "how it works" steps, one at a time, moving on by themselves every few seconds.
 * The track is moved by transform, so dragging works the same with a mouse or a finger;
 * arrows, numbered dots and ←/→ also move it. It pauses while hovered, focused, dragged
 * or hidden, and has a pause button (WCAG 2.2.2); with reduced motion it starts paused.
 */
export function PasosCarrusel({ pasos }: { pasos: readonly Paso[] }) {
  const viewport = useRef<HTMLDivElement>(null);
  const pista = useRef<HTMLOListElement>(null);
  const [activo, setActivo] = useState(0);
  const [pausado, setPausado] = useState(prefersReducedMotion);
  const [encima, setEncima] = useState(false);
  const [enfocado, setEnfocado] = useState(false);
  const [oculto, setOculto] = useState(() => document.hidden);
  const [arrastre, setArrastre] = useState<number | null>(null); // current drag offset in px
  const [medidas, setMedidas] = useState({ ancho: 0, slide: 0, gap: 0 });
  const inicio = useRef<{ x: number; t: number; id: number } | null>(null);
  const movido = useRef(false);

  const total = pasos.length;
  const ir = useCallback((indice: number) => setActivo(((indice % total) + total) % total), [total]);
  const enMarcha = !pausado && !encima && !enfocado && !oculto && arrastre === null;

  // Slide width and gap decide where the track goes; re-measured when the size changes.
  useLayoutEffect(() => {
    const medir = () => {
      const vp = viewport.current;
      const lista = pista.current;
      const primero = lista?.firstElementChild as HTMLElement | null;
      if (!vp || !lista || !primero) {
        return;
      }
      setMedidas({
        ancho: vp.clientWidth,
        slide: primero.offsetWidth,
        gap: parseFloat(getComputedStyle(lista).columnGap) || 0,
      });
    };
    medir();
    const observer = new ResizeObserver(medir);
    if (viewport.current) {
      observer.observe(viewport.current);
    }
    return () => observer.disconnect();
  }, []);

  // Moves on by itself; any change of step (manual too) restarts the wait.
  useEffect(() => {
    if (!enMarcha) {
      return;
    }
    const timer = setTimeout(() => ir(activo + 1), INTERVALO_MS);
    return () => clearTimeout(timer);
  }, [enMarcha, activo, ir]);

  useEffect(() => {
    const cambio = () => setOculto(document.hidden);
    document.addEventListener("visibilitychange", cambio);
    return () => document.removeEventListener("visibilitychange", cambio);
  }, []);

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) {
      return;
    }
    inicio.current = { x: event.clientX, t: performance.now(), id: event.pointerId };
    movido.current = false;
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const start = inicio.current;
    if (!start || start.id !== event.pointerId) {
      return;
    }
    const dx = event.clientX - start.x;
    if (!movido.current && Math.abs(dx) > 6) {
      movido.current = true;
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    if (movido.current) {
      setArrastre(dx);
    }
  };

  const terminar = (event: PointerEvent<HTMLDivElement>) => {
    const start = inicio.current;
    inicio.current = null;
    if (!start || !movido.current) {
      setArrastre(null);
      return;
    }
    const dx = event.clientX - start.x;
    const velocidad = Math.abs(dx) / Math.max(1, performance.now() - start.t);
    if (Math.abs(dx) > UMBRAL_PX || velocidad > VELOCIDAD) {
      ir(activo + (dx < 0 ? 1 : -1));
    }
    setArrastre(null);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      event.preventDefault();
      ir(activo + (event.key === "ArrowRight" ? 1 : -1));
    }
  };

  // Centre the active step: (viewport − slide) / 2, minus the steps before it.
  const desplazamiento =
    (medidas.ancho - medidas.slide) / 2 - activo * (medidas.slide + medidas.gap) + (arrastre ?? 0);

  return (
    <div
      className={styles.carrusel}
      role="region"
      aria-roledescription="carrusel"
      aria-label="Cómo funciona, paso a paso"
      onKeyDown={onKeyDown}
      onPointerEnter={(e) => e.pointerType === "mouse" && setEncima(true)}
      onPointerLeave={() => setEncima(false)}
      // Keyboard focus pauses it; a mouse click on a control (Play included) does not.
      onFocus={(e) => setEnfocado(e.target.matches(":focus-visible"))}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setEnfocado(false)}
    >
      <div
        ref={viewport}
        className={styles.viewport}
        data-arrastrando={arrastre !== null || undefined}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={terminar}
        onPointerCancel={terminar}
        // A drag that ends over a link must not follow it.
        onClickCapture={(e) => {
          if (movido.current) {
            e.preventDefault();
            e.stopPropagation();
            movido.current = false;
          }
        }}
      >
        <ol ref={pista} className={styles.pista} style={{ transform: `translateX(${desplazamiento}px)` }}>
          {pasos.map((paso, index) => (
            <li
              key={paso.titulo}
              className={styles.slide}
              data-accent={paso.accent}
              data-activo={index === activo || undefined}
              aria-roledescription="paso"
              aria-label={`Paso ${index + 1} de ${total}: ${paso.titulo}`}
              aria-hidden={index === activo ? undefined : true}
              // Tapping a neighbouring step brings it to the centre.
              onClick={index === activo ? undefined : () => ir(index)}
            >
              <div className={styles.cabecera}>
                <span className={styles.kanji} aria-hidden="true">
                  {paso.kanji}
                </span>
                <span className={styles.numero}>
                  Paso {index + 1} <span>de {total}</span>
                </span>
              </div>
              <h3 className={styles.titulo}>{paso.titulo}</h3>
              <p className={styles.texto}>{paso.texto}</p>
              <ul className={styles.puntos}>
                {paso.puntos.map((punto) => (
                  <li key={punto}>{punto}</li>
                ))}
              </ul>
              <Link
                to={paso.enlace.to}
                className={styles.enlace}
                tabIndex={index === activo ? 0 : -1}
                draggable={false}
              >
                {paso.enlace.label} <span aria-hidden="true">→</span>
              </Link>
            </li>
          ))}
        </ol>
      </div>

      <div className={styles.controles}>
        <button type="button" className={styles.flecha} onClick={() => ir(activo - 1)} aria-label="Paso anterior">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="m15 6-6 6 6 6" />
          </svg>
        </button>
        <div className={styles.puntosNav}>
          {pasos.map((paso, index) => (
            <button
              key={paso.titulo}
              type="button"
              className={cx(styles.punto, index === activo && styles.puntoActivo)}
              data-accent={paso.accent}
              aria-label={`Ir al paso ${index + 1}: ${paso.titulo}`}
              aria-current={index === activo ? "step" : undefined}
              onClick={() => ir(index)}
            >
              {index + 1}
            </button>
          ))}
        </div>
        <button type="button" className={styles.flecha} onClick={() => ir(activo + 1)} aria-label="Paso siguiente">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="m9 6 6 6-6 6" />
          </svg>
        </button>
        <button
          type="button"
          className={styles.pausa}
          onClick={() => setPausado((p) => !p)}
          aria-label={pausado ? "Reproducir el carrusel" : "Pausar el carrusel"}
          aria-pressed={pausado}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            {pausado ? <path d="M8 5v14l11-7z" /> : <path d="M8 5v14M16 5v14" />}
          </svg>
        </button>
      </div>

      {/* Fills over the time left on this step; restarts with each step. */}
      <div className={styles.progreso} aria-hidden="true">
        <span
          key={activo}
          data-en-marcha={enMarcha || undefined}
          data-pausado={pausado || undefined}
          style={{ animationDuration: `${INTERVALO_MS}ms` }}
        />
      </div>
      <p className="visually-hidden" aria-live={enMarcha ? "off" : "polite"}>
        Paso {activo + 1} de {total}: {pasos[activo].titulo}
      </p>
    </div>
  );
}
