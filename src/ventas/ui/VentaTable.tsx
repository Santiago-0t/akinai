import { buttonClass } from "../../components/button.ts";
import { cx } from "../../components/cx.ts";
import { stagger } from "../../components/motion.ts";
import primitives from "../../components/primitives.module.css";
import table from "../../components/table.module.css";
import { formatDateTime, formatPesos } from "../../shared/format.ts";
import type { Venta } from "../domain/venta.ts";
import styles from "./VentasPage.module.css";

type VentaTableProps = {
  ventas: readonly Venta[];
  onOpen: (venta: Venta) => void;
};

const describeLineas = (venta: Venta) =>
  venta.lineas.length === 1 ? "1 producto" : `${venta.lineas.length} productos`;

export function VentaTable({ ventas, onOpen }: VentaTableProps) {
  return (
    <div className={table.wrap}>
      <table className={table.table}>
        <thead>
          <tr>
            <th scope="col">Venta</th>
            <th scope="col">Cliente</th>
            <th scope="col" className={table.numeric}>
              Total
            </th>
            <th scope="col">
              <span className="visually-hidden">Acciones</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {ventas.map((venta, index) => {
            const anulada = venta.estado === "anulada";
            return (
              <tr
                key={venta.id}
                className={cx("reveal", anulada && styles.anulada)}
                style={stagger(Math.min(index, 10))}
              >
                <td data-label="Venta">
                  <div>
                    <span className={cx(table.primary, table.mono)}>#{venta.numero}</span>
                    <span className={table.secondary}>{formatDateTime(venta.fecha)}</span>
                  </div>
                </td>
                <td data-label="Cliente">
                  <div>
                    <span className={table.primary}>{venta.clienteNombre}</span>
                    <span className={table.secondary}>{describeLineas(venta)}</span>
                  </div>
                </td>
                <td data-label="Total" className={table.numeric}>
                  <div className={styles.totalCell}>
                    <span className={cx(table.mono, styles.amount)}>{formatPesos(venta.total)}</span>
                    {anulada && (
                      <span className={primitives.badge} data-tone="danger">
                        Anulada
                      </span>
                    )}
                  </div>
                </td>
                <td className={table.actions}>
                  <button
                    type="button"
                    className={buttonClass({ size: "small" })}
                    onClick={() => onOpen(venta)}
                    aria-label={`Ver la venta #${venta.numero}`}
                  >
                    Ver detalle
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
