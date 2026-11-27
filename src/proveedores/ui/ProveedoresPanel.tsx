import { useEffect, useMemo, useState } from "react";
import { TerceroForm } from "../../clientes/ui/TerceroForm.tsx";
import { buttonClass } from "../../components/button.ts";
import { cx } from "../../components/cx.ts";
import { Dialog } from "../../components/Dialog.tsx";
import { stagger } from "../../components/motion.ts";
import page from "../../components/page.module.css";
import primitives from "../../components/primitives.module.css";
import { restrictInput } from "../../components/restrictInput.ts";
import { CHARSETS } from "../../shared/charset.ts";
import { sentence } from "../../shared/text.ts";
import { useCrud } from "../../shared/useCrud.ts";
import { searchProveedores, type ProveedorService } from "../application/proveedorService.ts";
import { proveedorService } from "../composition.ts";
import { emptyProveedorInput, type Proveedor, type ProveedorInput } from "../domain/proveedor.ts";
import { ProveedorTable } from "./ProveedorTable.tsx";
import styles from "./ProveedoresPanel.module.css";

type Editing = { mode: "create" } | { mode: "edit"; proveedor: Proveedor } | null;

function toInput({ id: _id, creadoEn: _creadoEn, ...input }: Proveedor): ProveedorInput {
  return input;
}

/** The Proveedores tab of Compras: list, search, create, edit and delete suppliers. */
export function ProveedoresPanel({ service = proveedorService }: { service?: ProveedorService }) {
  const { items: proveedores, loading, create, update, remove } = useCrud(service);
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<Editing>(null);
  const [deleting, setDeleting] = useState<Proveedor | null>(null);
  const [notice, setNotice] = useState("");

  const visible = useMemo(() => searchProveedores(proveedores, query), [proveedores, query]);

  useEffect(() => {
    if (!notice) {
      return;
    }
    const timer = setTimeout(() => setNotice(""), 3500);
    return () => clearTimeout(timer);
  }, [notice]);

  const handleSubmit = async (input: ProveedorInput) => {
    const result =
      editing?.mode === "edit" ? await update(editing.proveedor.id, input) : await create(input);
    if (result.ok) {
      setNotice(
        editing?.mode === "edit"
          ? sentence(`Se actualizó a ${result.proveedor.nombre}`)
          : sentence(`Se registró a ${result.proveedor.nombre}`),
      );
      setEditing(null);
    }
    return result;
  };

  const handleDelete = async () => {
    if (!deleting) {
      return;
    }
    await remove(deleting.id);
    setNotice(sentence(`Se eliminó a ${deleting.nombre}`));
    setDeleting(null);
  };

  const nuevo = (
    <button type="button" className={buttonClass({ variant: "primary" })} onClick={() => setEditing({ mode: "create" })}>
      Nuevo proveedor
    </button>
  );

  return (
    <div className={page.page}>
      <p className={page.notice} role="status" aria-live="polite">
        {notice && <span key={notice}>{notice}</span>}
      </p>

      {!loading && proveedores.length === 0 ? (
        <div className={cx(page.empty, "reveal")} style={stagger(1)}>
          <span className={page.emptyKanji} aria-hidden="true">
            仕
          </span>
          <p className={page.emptyTitle}>Aún no hay proveedores</p>
          <p className={page.emptyText}>Registre a quién le compra para asociarle sus compras.</p>
          <button type="button" className={buttonClass({ variant: "primary" })} onClick={() => setEditing({ mode: "create" })}>
            Registrar proveedor
          </button>
        </div>
      ) : (
        !loading && (
          <>
            <div className={cx(page.toolbar, styles.toolbar, "reveal")} style={stagger(1)}>
              <label htmlFor="proveedores-search" className="visually-hidden">
                Buscar proveedores
              </label>
              <input
                id="proveedores-search"
                type="search"
                className={cx(primitives.input, styles.search)}
                placeholder="Buscar por nombre, documento, contacto o ciudad"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              {nuevo}
            </div>
            {visible.length > 0 ? (
              <ProveedorTable
                proveedores={visible}
                onEdit={(proveedor) => setEditing({ mode: "edit", proveedor })}
                onDelete={setDeleting}
              />
            ) : (
              <p className={cx(page.empty, page.emptyCompact)}>Ningún proveedor coincide con «{query.trim()}».</p>
            )}
          </>
        )
      )}

      <Dialog
        open={editing !== null}
        title={editing?.mode === "edit" ? "Editar proveedor" : "Nuevo proveedor"}
        onClose={() => setEditing(null)}
      >
        {editing && (
          <TerceroForm
            idPrefix="proveedor"
            initial={editing.mode === "edit" ? toInput(editing.proveedor) : emptyProveedorInput()}
            submitLabel={editing.mode === "edit" ? "Guardar cambios" : "Registrar proveedor"}
            onSubmit={handleSubmit}
            onCancel={() => setEditing(null)}
            extra={({ set, field, error }) => (
              <div className={cx(styles.field, styles.wide)}>
                <label htmlFor="proveedor-contacto">Persona de contacto</label>
                <input
                  {...field("contacto")}
                  autoComplete="name"
                  {...restrictInput(CHARSETS.nombre, (value) => set("contacto", value))}
                />
                {error("contacto")}
              </div>
            )}
          />
        )}
      </Dialog>

      <Dialog open={deleting !== null} title="Eliminar proveedor" onClose={() => setDeleting(null)}>
        {deleting && (
          <div className={styles.confirm}>
            <p>
              ¿Eliminar a <strong>{deleting.nombre}</strong>? Sus compras ya registradas se conservan. Esta acción
              no se puede deshacer.
            </p>
            <div className={primitives.actions}>
              <button type="button" className={buttonClass()} autoFocus onClick={() => setDeleting(null)}>
                Cancelar
              </button>
              <button type="button" className={buttonClass({ variant: "dangerSolid" })} onClick={handleDelete}>
                Eliminar
              </button>
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
}
