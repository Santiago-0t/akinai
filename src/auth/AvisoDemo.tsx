import { useState } from "react";
import { Link } from "react-router";
import { useAuth } from "./AuthProvider.tsx";
import styles from "./AvisoDemo.module.css";

const CLAVE = "akinai.aviso-demo";

function leerCerrado() {
  try {
    return sessionStorage.getItem(CLAVE) === "cerrado";
  } catch {
    return false;
  }
}

/** A quiet strip on the ERP pages while in demo mode; closing it lasts for the session. */
export function AvisoDemo() {
  const { estado, disponible } = useAuth();
  const [cerrado, setCerrado] = useState(leerCerrado);
  if (!disponible || estado.tipo !== "demo" || cerrado) {
    return null;
  }
  const cerrar = () => {
    setCerrado(true);
    try {
      sessionStorage.setItem(CLAVE, "cerrado");
    } catch {
      // Without storage it simply shows again next time.
    }
  };
  return (
    <aside className={styles.aviso} aria-label="Modo demo">
      <p>
        <strong>Modo demo:</strong> sus datos se guardan solo en este navegador.{" "}
        <Link to="/registro">Cree una cuenta</Link> para guardarlos en la nube y usarlos en cualquier dispositivo.
      </p>
      <button type="button" className={styles.cerrar} onClick={cerrar} aria-label="Cerrar el aviso de modo demo">
        ✕
      </button>
    </aside>
  );
}
