import { ViewTransition, type ReactNode, type Ref } from "react";
import { Link, useLocation } from "react-router";
import { cx } from "../components/cx.ts";
import { SakuraPetals } from "../components/SakuraPetals.tsx";
import styles from "./Auth.module.css";

/**
 * Navigation state for links between account pages: the card morphs into the next one,
 * so its content must not replay the entrance (both animations together look empty).
 */
export const MORPH = { morph: true } as const;

type AuthLayoutProps = {
  titulo: string;
  lead?: string;
  children: ReactNode;
  /** The card, for the shake when the server rejects the form. */
  tarjetaRef?: Ref<HTMLElement>;
};

/**
 * Centred card shared by the account pages. Petals drift behind it, the brand is
 * brushed in, and the card is one shared element across the pages: going from "Entrar"
 * to "Crear cuenta" morphs it instead of cutting.
 */
export function AuthLayout({ titulo, lead, children, tarjetaRef }: AuthLayoutProps) {
  // Arriving from another account page: the card morphs, no entrance on top of it.
  const morph = (useLocation().state as { morph?: boolean } | null)?.morph === true;
  return (
    <div className={cx(styles.pagina, !morph && styles.entrada)}>
      <SakuraPetals />
      <Link to="/" className={styles.marca} aria-label="akinai: qué es y cómo funciona">
        <span className={styles.kanji} aria-hidden="true">
          商い
        </span>{" "}
        akinai
      </Link>
      <ViewTransition name="auth-card">
        <main ref={tarjetaRef} className={styles.tarjeta}>
          <h1 className={styles.titulo}>{titulo}</h1>
          {lead && <p className={styles.lead}>{lead}</p>}
          {children}
        </main>
      </ViewTransition>
      <Link to="/dashboard" className={styles.demo}>
        Seguir sin cuenta (modo demo) →
      </Link>
    </div>
  );
}
