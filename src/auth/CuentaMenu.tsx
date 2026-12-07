import { Link } from "react-router";
import { buttonClass } from "../components/button.ts";
import { cx } from "../components/cx.ts";
import { useAuth } from "./AuthProvider.tsx";
import styles from "./CuentaMenu.module.css";

/**
 * Account status in the header (and the phone menu): "Modo demo" with the way to sign in
 * or create an account, or the signed-in email with "Salir".
 */
export function CuentaMenu({ vertical = false }: { vertical?: boolean }) {
  const { estado, disponible, salir } = useAuth();
  if (!disponible) {
    return null;
  }
  if (estado.tipo === "cuenta") {
    return (
      <div className={cx(styles.cuenta, vertical && styles.vertical)}>
        <span className={styles.usuario} title={estado.email}>
          <span className={styles.inicial} aria-hidden="true">
            {estado.email.charAt(0).toUpperCase()}
          </span>
          <span className={styles.email}>{estado.email}</span>
        </span>
        <button type="button" className={buttonClass({ size: "small" })} onClick={() => void salir()}>
          Salir
        </button>
      </div>
    );
  }
  return (
    <div className={cx(styles.cuenta, vertical && styles.vertical)}>
      <span className={styles.demo} title="Sus datos se guardan solo en este navegador">
        Modo demo
      </span>
      <Link to="/login" className={buttonClass({ size: "small" })}>
        Entrar
      </Link>
      <Link to="/registro" className={buttonClass({ variant: "primary", size: "small" })}>
        Crear cuenta
      </Link>
    </div>
  );
}
