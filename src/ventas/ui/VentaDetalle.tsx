import { useState } from "react";
import { createPortal } from "react-dom";
import type { Cliente } from "../../clientes/domain/cliente.ts";
import { buttonClass } from "../../components/button.ts";
import { cx } from "../../components/cx.ts";
import form from "../../components/form.module.css";
import primitives from "../../components/primitives.module.css";
import table from "../../components/table.module.css";
import { formatDateTime, formatNumber, formatPesos } from "../../shared/format.ts";
import type { AnularResult } from "../application/ventaService.ts";
import type { Venta } from "../domain/venta.ts";
import { Comprobante } from "./Comprobante.tsx";
import { Totales } from "./Totales.tsx";
import styles from "./VentasPage.module.css";

type VentaDetalleProps = {
  venta: Venta;
  /** The sale's client, if it still exists, for the receipt. */
  cliente?: Cliente;
  onAnular: (id: string) => Promise<AnularResult>;
  onClose: () => void;
};

export function VentaDetalle({ venta, cliente, onAnular, onClose }: VentaDetalleProps) {
  const [confirmando, setConfirmando] = useState(false);
  const [anulando, setAnulando] = useState(false);
  const [error, setError] = useState("");
  const anulada = venta.estado === "anulada";
  const conDescuento = venta.lineas.some((linea) => linea.descuentoValor > 0);

  const anular = async () => {
    setAnulando(true);
    const result = await onAnular(venta.id);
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
          <dd>{formatDateTime(venta.fecha)}</dd>
        </div>
        <div>
          <dt>Cliente</dt>
          <dd>{venta.clienteNombre}</dd>
        </div>
        <div>
          <dt>Estado</dt>
          <dd>
            {anulada ? (
              <span className={primitives.badge} data-tone="danger">
                Anulada el {formatDateTime(venta.anuladaEn!)}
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
                Precio
              </th>
              <th scope="col" className={table.numeric}>
                Cantidad
              </th>
              {conDescuento && (
                <th scope="col" className={table.numeric}>
                  Descuento
                </th>
              )}
              <th scope="col" className={table.numeric}>
                Subtotal
              </th>
            </tr>
          </thead>
          <tbody>
            {venta.lineas.map((linea) => (
              <tr key={linea.productoId}>
                <td data-label="Producto">
                  <div>
                    <span className={table.primary}>{linea.nombre}</span>
                    <span className={table.secondary}>{linea.codigo}</span>
                  </div>
                </td>
                <td data-label="Precio" className={cx(table.mono, table.numeric)}>
                  {formatPesos(linea.precioUnitario)}
                </td>
                <td data-label="Cantidad" className={cx(table.mono, table.numeric)}>
                  {formatNumber(linea.cantidad)} {linea.unidad}
                </td>
                {conDescuento && (
                  <td data-label="Descuento" className={cx(table.mono, table.numeric)}>
                    {linea.descuento > 0
                      ? `${linea.descuento} % · − ${formatPesos(linea.descuentoValor)}`
                      : "—"}
                  </td>
                )}
                <td data-label="Subtotal" className={cx(table.mono, table.numeric)}>
                  {formatPesos(linea.subtotal)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Totales totales={venta} tachado={anulada} />

      {venta.notas && <p className={styles.notas}>{venta.notas}</p>}

      {confirmando && !anulada ? (
        <div className={styles.confirmBox} role="alertdialog" aria-labelledby="anular-pregunta">
          <p id="anular-pregunta">
            ¿Anular la venta <strong>#{venta.numero}</strong>? Sus productos vuelven al stock y la
            venta queda en el historial como anulada.
          </p>
          <div className={primitives.actions}>
            <button
              type="button"
              className={buttonClass()}
              autoFocus
              onClick={() => setConfirmando(false)}
            >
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
          <button type="button" className={buttonClass()} onClick={() => window.print()}>
            Imprimir comprobante
          </button>
          {!anulada && (
            <button
              type="button"
              className={buttonClass({ variant: "danger" })}
              onClick={() => setConfirmando(true)}
            >
              Anular venta
            </button>
          )}
          <button type="button" className={buttonClass({ variant: "primary" })} onClick={onClose}>
            Cerrar
          </button>
        </div>
      )}
      {/* Hidden on screen; the only thing that prints (see index.css). */}
      {createPortal(
        <div className="print-root">
          <Comprobante venta={venta} cliente={cliente} />
        </div>,
        document.body,
      )}
    </div>
  );
}
