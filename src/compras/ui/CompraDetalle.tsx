import { useState } from "react";
import { buttonClass } from "../../components/button.ts";
import { cx } from "../../components/cx.ts";
import form from "../../components/form.module.css";
import primitives from "../../components/primitives.module.css";
import table from "../../components/table.module.css";
import { formatDateTime, formatNumber, formatPesos } from "../../shared/format.ts";
import type { AnularCompraResult } from "../application/compraService.ts";
import type { Compra } from "../domain/compra.ts";
import styles from "./Compras.module.css";

type CompraDetalleProps = {
  compra: Compra;
  onAnular: (id: string) => Promise<AnularCompraResult>;
  onClose: () => void;
};

export function CompraDetalle({ compra, onAnular, onClose }: CompraDetalleProps) {
  const [confirmando, setConfirmando] = useState(false);
  const [anulando, setAnulando] = useState(false);
  const [error, setError] = useState("");
  const anulada = compra.estado === "anulada";

  const anular = async () => {
    setAnulando(true);
    const result = await onAnular(compra.id);
    setAnulando(false);
    setConfirmando(false);
    if (!result.ok) {
      setError(result.error);
    }
  };

  return (
    <div className={styles.detalle}>
      {error && (
        <p className={form.alert} role="alert">
          {error}
        </p>
      )}

      <dl className={styles.meta}>
        <div>
          <dt>Fecha</dt>
          <dd>{formatDateTime(compra.fecha)}</dd>
        </div>
        <div>
          <dt>Proveedor</dt>
          <dd>{compra.proveedorNombre}</dd>
        </div>
        <div>
          <dt>Factura del proveedor</dt>
          <dd>{compra.facturaProveedor || "—"}</dd>
        </div>
        <div>
          <dt>Estado</dt>
          <dd>
            {anulada ? (
              <span className={primitives.badge} data-tone="danger">
                Anulada el {formatDateTime(compra.anuladaEn!)}
              </span>
            ) : (
              "Registrada"
            )}
          </dd>
        </div>
      </dl>

      <div className={table.wrap}>
        <table className={table.table}>
          <thead>
            <tr>
              <th scope="col">Producto</th>
              <th scope="col" className={table.numeric}>
                Cantidad
              </th>
              <th scope="col" className={table.numeric}>
                Costo unitario
              </th>
              <th scope="col" className={table.numeric}>
                Subtotal
              </th>
            </tr>
          </thead>
          <tbody>
            {compra.lineas.map((linea) => (
              <tr key={linea.productoId}>
                <td data-label="Producto">
                  <div>
                    <span className={table.primary}>{linea.nombre}</span>
                    <span className={table.secondary}>{linea.codigo}</span>
                  </div>
                </td>
                <td data-label="Cantidad" className={cx(table.mono, table.numeric)}>
                  {formatNumber(linea.cantidad)} {linea.unidad}
                </td>
                <td data-label="Costo unitario" className={cx(table.mono, table.numeric)}>
                  {formatPesos(linea.costoUnitario)}
                </td>
                <td data-label="Subtotal" className={cx(table.mono, table.numeric)}>
                  {formatPesos(linea.subtotal)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className={styles.total}>
        <span>Total</span>
        <strong className={cx(anulada && styles.tachado)}>{formatPesos(compra.total)}</strong>
      </p>

      {compra.notas && <p className={styles.notas}>{compra.notas}</p>}

      {confirmando && !anulada ? (
        <div className={styles.confirmBox} role="alertdialog" aria-labelledby="anular-compra-pregunta">
          <p id="anular-compra-pregunta">
            ¿Anular la compra <strong>#{compra.numero}</strong>? Sus unidades salen del stock, cada producto
            recupera el costo que tenía antes de esta compra (si otra compra posterior no lo cambió) y la compra queda en el historial como anulada.
          </p>
          <div className={primitives.actions}>
            <button type="button" className={buttonClass()} autoFocus onClick={() => setConfirmando(false)}>
              No, volver
            </button>
            <button
              type="button"
              className={buttonClass({ variant: "dangerSolid" })}
              onClick={anular}
              disabled={anulando}
            >
              {anulando ? "Anulando…" : "Sí, anular"}
            </button>
          </div>
        </div>
      ) : (
        <div className={primitives.actions}>
          {!anulada && (
            <button type="button" className={buttonClass({ variant: "danger" })} onClick={() => setConfirmando(true)}>
              Anular compra
            </button>
          )}
          <button type="button" className={buttonClass({ variant: "primary" })} onClick={onClose}>
            Cerrar
          </button>
        </div>
      )}
    </div>
  );
}
