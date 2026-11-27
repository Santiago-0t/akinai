import { buttonClass } from "../../components/button.ts";
import { stagger } from "../../components/motion.ts";
import styles from "../../components/table.module.css";
import type { Proveedor } from "../domain/proveedor.ts";

type ProveedorTableProps = {
  proveedores: readonly Proveedor[];
  onEdit: (proveedor: Proveedor) => void;
  onDelete: (proveedor: Proveedor) => void;
};

/** Contact person first, then email and phone; whichever of them exist. */
function ContactoCell({ proveedor }: { proveedor: Proveedor }) {
  const [principal, ...resto] = [proveedor.contacto, proveedor.email, proveedor.telefono].filter(Boolean);
  if (!principal) {
    return <span className={styles.muted}>Sin datos</span>;
  }
  return (
    <div>
      <span className={styles.primary}>{principal}</span>
      {resto.map((dato) => (
        <span key={dato} className={styles.secondary}>
          {dato}
        </span>
      ))}
    </div>
  );
}

export function ProveedorTable({ proveedores, onEdit, onDelete }: ProveedorTableProps) {
  return (
    <div className={styles.wrap}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th scope="col">Proveedor</th>
            <th scope="col">Documento</th>
            <th scope="col">Contacto</th>
            <th scope="col">Ciudad</th>
            <th scope="col">
              <span className="visually-hidden">Acciones</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {proveedores.map((proveedor, index) => (
            <tr key={proveedor.id} className="reveal" style={stagger(Math.min(index, 10))}>
              <td data-label="Proveedor">
                <div>
                  <span className={styles.primary}>{proveedor.nombre}</span>
                  {proveedor.notas && <span className={styles.secondary}>{proveedor.notas}</span>}
                </div>
              </td>
              <td data-label="Documento" className={styles.mono}>
                {proveedor.tipoDocumento} {proveedor.numeroDocumento}
              </td>
              <td data-label="Contacto">
                <ContactoCell proveedor={proveedor} />
              </td>
              <td data-label="Ciudad">{proveedor.ciudad || <span className={styles.muted}>—</span>}</td>
              <td className={styles.actions}>
                <button
                  type="button"
                  className={buttonClass({ size: "small" })}
                  onClick={() => onEdit(proveedor)}
                  aria-label={`Editar a ${proveedor.nombre}`}
                >
                  Editar
                </button>
                <button
                  type="button"
                  className={buttonClass({ variant: "danger", size: "small" })}
                  onClick={() => onDelete(proveedor)}
                  aria-label={`Eliminar a ${proveedor.nombre}`}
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
