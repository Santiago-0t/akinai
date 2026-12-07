import { buttonClass } from "../components/button.ts";
import { cx } from "../components/cx.ts";
import styles from "./Auth.module.css";

type BotonEnviarProps = { texto: string; enviando: boolean; textoEnviando: string; exito: boolean };

/** Submit button: its label, a spinner while sending, then a ✓ with "¡Listo!". */
export function BotonEnviar({ texto, enviando, textoEnviando, exito }: BotonEnviarProps) {
  return (
    <button
      type="submit"
      className={cx(buttonClass({ variant: "primary" }), styles.enviar, exito && styles.listo)}
      disabled={enviando || exito}
      aria-live="polite"
    >
      {exito ? (
        <>
          <svg className={styles.check} viewBox="0 0 24 24" aria-hidden="true">
            <path d="m5 12.5 4.5 4.5L19 7.5" />
          </svg>
          ¡Listo!
        </>
      ) : enviando ? (
        <>
          <span className={styles.spinner} aria-hidden="true" />
          {textoEnviando}
        </>
      ) : (
        texto
      )}
    </button>
  );
}
