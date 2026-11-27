import { buttonClass } from "../../components/button.ts";
import { cx } from "../../components/cx.ts";
import { stagger } from "../../components/motion.ts";
import primitives from "../../components/primitives.module.css";
import table from "../../components/table.module.css";
import { formatDateTime, formatPesos } from "../../shared/format.ts";
import type { Compra } from "../domain/compra.ts";
import styles from "./Compras.module.css";

type CompraTableProps = {
  compras: readonly Compra[];
  onOpen: (compra: Compra) => void;
};

const describeLineas = (compra: Compra) =>
  compra.lineas.length === 1 ? "1 producto" : `${compra.lineas.length} productos`;

export function CompraTable({ compras, onOpen }: CompraTableProps) {
  return (
    <div className={table.wrap}>
      <table className={table.table}>
        <thead>
          <tr>
            <th scope="col">Compra</th>
            <th scope="col">Proveedor</th>
            <th scope="col" className={table.numeric}>
              Total
            </th>
            <th scope="col">
              <span className="visually-hidden">Acciones</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {compras.map((compra, index) => {
            const anulada = compra.estado === "anulada";
            return (
              <tr key={compra.id} className={cx("reveal", anulada && styles.anulada)} style={stagger(Math.min(index, 10))}>
                <td data-label="Compra">
                  <div>
                    <span className={cx(table.primary, table.mono)}>#{compra.numero}</span>
                    <span className={table.secondary}>{formatDateTime(compra.fecha)}</span>
                  </div>
                </td>
                <td data-label="Proveedor">
                  <div>
                    <span className={table.primary}>{compra.proveedorNombre}</span>
                    <span className={table.secondary}>
                      {compra.facturaProveedor ? `Factura ${compra.facturaProveedor} · ` : ""}
                      {describeLineas(compra)}
                    </span>
                  </div>
                </td>
                <td data-label="Total" className={table.numeric}>
                  <div className={styles.totalCell}>
                    <span className={table.mono}>{formatPesos(compra.total)}</span>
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
                    onClick={() => onOpen(compra)}
                    aria-label={`Ver la compra #${compra.numero}`}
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
