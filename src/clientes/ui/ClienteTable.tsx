import { stagger } from "../../components/motion.ts";
import type { Cliente } from "../domain/cliente.ts";

type ClienteTableProps = {
  clientes: readonly Cliente[];
  onEdit: (cliente: Cliente) => void;
  onDelete: (cliente: Cliente) => void;
};

export function ClienteTable({ clientes, onEdit, onDelete }: ClienteTableProps) {
  return (
    <div className="card table-wrap">
      <table className="table">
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
                  <span className="table__primary">{cliente.nombre}</span>
                  {cliente.notas && <span className="table__secondary">{cliente.notas}</span>}
                </div>
              </td>
              <td data-label="Documento" className="table__mono">
                {cliente.tipoDocumento} {cliente.numeroDocumento}
              </td>
              <td data-label="Contacto">
                <div>
                  {cliente.email || cliente.telefono ? (
                    <>
                      {cliente.email && <span className="table__primary">{cliente.email}</span>}
                      {cliente.telefono && (
                        <span className="table__secondary">{cliente.telefono}</span>
                      )}
                    </>
                  ) : (
                    <span className="table__empty">Sin datos</span>
                  )}
                </div>
              </td>
              <td data-label="Ciudad">
                {cliente.ciudad || <span className="table__empty">—</span>}
              </td>
              <td className="table__actions">
                <button
                  type="button"
                  className="button button--small"
                  onClick={() => onEdit(cliente)}
                  aria-label={`Editar a ${cliente.nombre}`}
                >
                  Editar
                </button>
                <button
                  type="button"
                  className="button button--small button--danger"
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
