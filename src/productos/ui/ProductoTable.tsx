import { buttonClass } from "../../components/button.ts";
import { stagger } from "../../components/motion.ts";
import primitives from "../../components/primitives.module.css";
import table from "../../components/table.module.css";
import { formatNumber, formatPesos } from "../../shared/format.ts";
import { estadoStock, margen, type EstadoStock, type Producto } from "../domain/producto.ts";
import styles from "./ProductosPage.module.css";

const ESTADO_LABEL: Record<Exclude<EstadoStock, "ok">, string> = {
  agotado: "Agotado",
  bajo: "Stock bajo",
};

/** "Costo $ 8.925 · margen 25 %", or "Sin costo" until a purchase sets it. */
function describirCosto(producto: Producto): string {
  const porcentaje = margen(producto);
  if (porcentaje === null) {
    return "Sin costo";
  }
  return `Costo ${formatPesos(producto.costo)} · margen ${porcentaje.toLocaleString("es-CO")} %`;
}

type ProductoTableProps = {
  productos: readonly Producto[];
  onInventario: (producto: Producto) => void;
  onEdit: (producto: Producto) => void;
  onDelete: (producto: Producto) => void;
};

export function ProductoTable({ productos, onInventario, onEdit, onDelete }: ProductoTableProps) {
  return (
    <div className={table.wrap}>
      <table className={table.table}>
        <thead>
          <tr>
            <th scope="col">Producto</th>
            <th scope="col">Código</th>
            <th scope="col" className={table.numeric}>
              Precio
            </th>
            <th scope="col" className={table.numeric}>
              Stock
            </th>
            <th scope="col">
              <span className="visually-hidden">Acciones</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {productos.map((producto, index) => {
            const estado = estadoStock(producto);
            return (
              <tr key={producto.id} className="reveal" style={stagger(Math.min(index, 10))}>
                <td data-label="Producto">
                  <div>
                    <span className={table.primary}>{producto.nombre}</span>
                    {producto.categoria && (
                      <span className={table.secondary}>{producto.categoria}</span>
                    )}
                  </div>
                </td>
                <td data-label="Código" className={table.mono}>
                  {producto.codigo}
                </td>
                <td data-label="Precio" className={table.numeric}>
                  <div className={styles.precio}>
                    <span className={table.mono}>{formatPesos(producto.precio)}</span>
                    <span className={table.secondary}>
                      {producto.tarifaIva === 0 ? "Exento de IVA" : `IVA ${producto.tarifaIva} % incl.`}
                    </span>
                    <span className={table.secondary}>{describirCosto(producto)}</span>
                  </div>
                </td>
                <td data-label="Stock" className={table.numeric}>
                  <div className={styles.stock}>
                    <span className={table.mono}>
                      {formatNumber(producto.stock)} {producto.unidad}
                    </span>
                    {estado !== "ok" && (
                      <span
                        className={primitives.badge}
                        data-tone={estado === "agotado" ? "danger" : "warning"}
                      >
                        {ESTADO_LABEL[estado]}
                      </span>
                    )}
                  </div>
                </td>
                <td className={table.actions}>
                  <button
                    type="button"
                    className={buttonClass({ size: "small" })}
                    onClick={() => onInventario(producto)}
                    aria-label={`Inventario de ${producto.nombre}`}
                  >
                    Inventario
                  </button>
                  <button
                    type="button"
                    className={buttonClass({ size: "small" })}
                    onClick={() => onEdit(producto)}
                    aria-label={`Editar ${producto.nombre}`}
                  >
                    Editar
                  </button>
                  <button
                    type="button"
                    className={buttonClass({ variant: "danger", size: "small" })}
                    onClick={() => onDelete(producto)}
                    aria-label={`Eliminar ${producto.nombre}`}
                  >
                    Eliminar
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
