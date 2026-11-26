import { buttonClass } from "../../components/button.ts";
import { stagger } from "../../components/motion.ts";
import type { Cliente } from "../domain/cliente.ts";
import styles from "../../components/table.module.css";

type ClienteTableProps = {
  clientes: readonly Cliente[];
  onEdit: (cliente: Cliente) => void;
  onDelete: (cliente: Cliente) => void;
};

export function ClienteTable({ clientes, onEdit, onDelete }: ClienteTableProps) {
  return (
    <div className={styles.wrap}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th scope="col">Cliente</th>
            <th scope="col">Documento</th>
            <th scope="col">Contacto</th>
            <th scope="col">Ciudad</th>
            <th scope="col">
              <span className="visually-hidden">Acciones</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {clientes.map((cliente, index) => (
            <tr key={cliente.id} className="reveal" style={stagger(Math.min(index, 10))}>
              <td data-label="Cliente">
                <div>
                  <span className={styles.primary}>{cliente.nombre}</span>
                  {cliente.notas && <span className={styles.secondary}>{cliente.notas}</span>}
                </div>
              </td>
              <td data-label="Documento" className={styles.mono}>
                {cliente.tipoDocumento} {cliente.numeroDocumento}
              </td>
              <td data-label="Contacto">
                <div>
                  {cliente.email || cliente.telefono ? (
                    <>
                      {cliente.email && <span className={styles.primary}>{cliente.email}</span>}
                      {cliente.telefono && (
                        <span className={styles.secondary}>{cliente.telefono}</span>
                      )}
                    </>
                  ) : (
                    <span className={styles.muted}>Sin datos</span>
                  )}
                </div>
              </td>
              <td data-label="Ciudad">
                {cliente.ciudad || <span className={styles.muted}>—</span>}
              </td>
              <td className={styles.actions}>
                <button
                  type="button"
                  className={buttonClass({ size: "small" })}
                  onClick={() => onEdit(cliente)}
                  aria-label={`Editar a ${cliente.nombre}`}
                >
                  Editar
                </button>
                <button
                  type="button"
                  className={buttonClass({ variant: "danger", size: "small" })}
                  onClick={() => onDelete(cliente)}
                  aria-label={`Eliminar a ${cliente.nombre}`}
                >
                  Eliminar
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
