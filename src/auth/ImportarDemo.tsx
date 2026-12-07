import { useEffect, useState } from "react";
import { borrarDatosDemo, contarDatos, importarDatos, type Conteo } from "../app/importar.ts";
import { repositoriosSupabase } from "../app/repositoriosSupabase.ts";
import { repositoriosLocales } from "../app/servicios.ts";
import { buttonClass } from "../components/button.ts";
import { Dialog } from "../components/Dialog.tsx";
import form from "../components/form.module.css";
import primitives from "../components/primitives.module.css";
import { formatNumber } from "../shared/format.ts";
import { sentence } from "../shared/text.ts";
import { useAuth } from "./AuthProvider.tsx";
import styles from "./ImportarDemo.module.css";
import { supabase } from "./supabaseClient.ts";

const ETIQUETAS: [keyof Omit<Conteo, "total">, string, string][] = [
  ["productos", "producto", "productos"],
  ["clientes", "cliente", "clientes"],
  ["proveedores", "proveedor", "proveedores"],
  ["ventas", "venta", "ventas"],
  ["compras", "compra", "compras"],
];

/** "3 productos, 1 cliente y 2 ventas" (movements go along with them, unmentioned). */
function resumir(conteo: Conteo): string {
  const partes = ETIQUETAS.filter(([c]) => conteo[c] > 0).map(
    ([c, uno, varios]) => `${formatNumber(conteo[c])} ${conteo[c] === 1 ? uno : varios}`,
  );
  return partes.length <= 1 ? (partes[0] ?? "") : `${partes.slice(0, -1).join(", ")} y ${partes.at(-1)}`;
}

/** "Se pasó 1 producto" / "Se pasaron 3 productos y 1 cliente". */
function sePasaron(conteo: Conteo): string {
  const conDatos = ETIQUETAS.filter(([c]) => conteo[c] > 0);
  const singular = conDatos.length === 1 && conteo[conDatos[0][0]] === 1;
  return `${singular ? "Se pasó" : "Se pasaron"} ${resumir(conteo)} a su cuenta`;
}

const clave = (userId: string) => `akinai.importacion.${userId}`;

function leer(userId: string) {
  try {
    return localStorage.getItem(clave(userId));
  } catch {
    return null;
  }
}

function recordar(userId: string, valor: "hecha" | "descartada") {
  try {
    localStorage.setItem(clave(userId), valor);
  } catch {
    // Without storage the offer may simply come back.
  }
}

/**
 * After signing in to an empty account, offers to bring the demo data of this browser
 * into it. The browser's copy is kept; "Ahora no" is remembered for this account here.
 */
export function ImportarDemo() {
  const { estado, recargarDatos } = useAuth();
  const userId = estado.tipo === "cuenta" ? estado.userId : null;
  const [conteo, setConteo] = useState<Conteo | null>(null);
  const [importando, setImportando] = useState(false);
  const [error, setError] = useState("");
  const [hecho, setHecho] = useState("");
  // After a successful import: offer to delete the browser's copy (shared computers).
  const [importado, setImportado] = useState<Conteo | null>(null);

  useEffect(() => {
    setConteo(null);
    setImportado(null);
    setHecho("");
    if (!userId || !supabase || leer(userId)) {
      return;
    }
    const cliente = supabase;
    let vigente = true;
    void (async () => {
      const [demo, cuenta] = await Promise.all([
        contarDatos(repositoriosLocales()),
        contarDatos(repositoriosSupabase(cliente)),
      ]);
      if (vigente && demo.total > 0 && cuenta.total === 0) {
        setConteo(demo);
      }
    })().catch(() => {
      // Not being able to check is not worth bothering the user about.
    });
    return () => {
      vigente = false;
    };
  }, [userId]);

  if (!userId || !supabase) {
    return null;
  }

  const importar = async () => {
    setImportando(true);
    setError("");
    try {
      const resultado = await importarDatos(repositoriosLocales(), repositoriosSupabase(supabase!));
      recordar(userId, "hecha");
      setConteo(null);
      setImportado(resultado);
      recargarDatos();
    } catch {
      setError("No se pudo pasar todo. Inténtelo de nuevo: lo que ya pasó no se duplica.");
    } finally {
      setImportando(false);
    }
  };

  const terminar = (borrar: boolean) => {
    if (!importado) {
      return;
    }
    if (borrar) {
      try {
        borrarDatosDemo();
      } catch {
        // Storage unavailable: the copy simply stays.
      }
    }
    setHecho(
      borrar ? `${sePasaron(importado)} y se borró la copia de este navegador.` : sentence(sePasaron(importado)),
    );
    setImportado(null);
  };

  const ahoraNo = () => {
    recordar(userId, "descartada");
    setConteo(null);
  };

  return (
    <>
      <Dialog open={conteo !== null} title="¿Pasar los datos del modo demo?" onClose={ahoraNo}>
        {conteo && (
          <div className={styles.contenido}>
            {error && (
              <p className={form.alert} role="alert">
                {error}
              </p>
            )}
            <p>
              En este navegador tiene <strong>{resumir(conteo)}</strong> del modo demo. Puede pasarlos a su cuenta para
              tenerlos en cualquier dispositivo. La copia del navegador no se borra.
            </p>
            <div className={primitives.actions}>
              <button type="button" className={buttonClass()} onClick={ahoraNo} disabled={importando}>
                Ahora no
              </button>
              <button
                type="button"
                className={buttonClass({ variant: "primary" })}
                autoFocus
                onClick={() => void importar()}
                disabled={importando}
              >
                {importando ? "Pasando los datos…" : "Pasar a mi cuenta"}
              </button>
            </div>
          </div>
        )}
      </Dialog>
      <Dialog open={importado !== null} title="Datos pasados a su cuenta" onClose={() => terminar(false)}>
        {importado && (
          <div className={styles.contenido}>
            <p className={styles.exito}>{sentence(sePasaron(importado))}</p>
            <p>
              ¿Borrar la copia del modo demo de este navegador? Así, quien use después este navegador no la verá. Sus
              datos siguen en su cuenta.
            </p>
            <div className={primitives.actions}>
              <button type="button" className={buttonClass()} onClick={() => terminar(false)}>
                Conservar la copia
              </button>
              <button type="button" className={buttonClass({ variant: "primary" })} autoFocus onClick={() => terminar(true)}>
                Borrar del navegador
              </button>
            </div>
          </div>
        )}
      </Dialog>
      {hecho && (
        <p className={styles.hecho} role="status">
          {hecho}
        </p>
      )}
    </>
  );
}
