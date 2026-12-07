import type { ReactNode } from "react";
import { Link } from "react-router";
import styles from "./Auth.module.css";

/** Centred card shared by the account pages, with the brand leading back home. */
export function AuthLayout({ titulo, lead, children }: { titulo: string; lead?: string; children: ReactNode }) {
  return (
    <div className={styles.pagina}>
      <Link to="/" className={styles.marca} aria-label="akinai: qué es y cómo funciona">
        <span aria-hidden="true">商い</span> akinai
      </Link>
      <main className={styles.tarjeta}>
        <h1 className={styles.titulo}>{titulo}</h1>
        {lead && <p className={styles.lead}>{lead}</p>}
        {children}
      </main>
      <Link to="/dashboard" className={styles.demo}>
        Seguir sin cuenta (modo demo) →
      </Link>
    </div>
  );
}
