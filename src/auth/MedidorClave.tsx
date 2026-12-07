import { fuerzaClave } from "./credenciales.ts";
import styles from "./MedidorClave.module.css";

/** Four segments that fill and change colour as the new password gets stronger. */
export function MedidorClave({ password }: { password: string }) {
  const { nivel, etiqueta } = fuerzaClave(password);
  return (
    <div className={styles.medidor} data-nivel={nivel}>
      <div className={styles.barras} aria-hidden="true">
        {[1, 2, 3, 4].map((n) => (
          <span key={n} className={styles.barra} data-llena={n <= nivel || undefined} />
        ))}
      </div>
      <span className={styles.etiqueta} aria-live="polite">
        {etiqueta && `Fuerza: ${etiqueta}`}
      </span>
    </div>
  );
}
