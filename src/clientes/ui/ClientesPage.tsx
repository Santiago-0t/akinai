import { useEffect, useMemo, useState } from "react";
import { buttonClass } from "../../components/button.ts";
import { cx } from "../../components/cx.ts";
import { Dialog } from "../../components/Dialog.tsx";
import { stagger } from "../../components/motion.ts";
import page from "../../components/page.module.css";
import primitives from "../../components/primitives.module.css";
import { searchClientes, type ClienteService } from "../application/clienteService.ts";
import { clienteService } from "../composition.ts";
import { emptyClienteInput, type Cliente, type ClienteInput } from "../domain/cliente.ts";
import { TerceroForm } from "./TerceroForm.tsx";
import { ClienteTable } from "./ClienteTable.tsx";
import styles from "./ClientesPage.module.css";
import { sentence } from "../../shared/text.ts";
import { useCrud } from "../../shared/useCrud.ts";

type Editing = { mode: "create" } | { mode: "edit"; cliente: Cliente } | null;

function toInput({ id: _id, creadoEn: _creadoEn, ...input }: Cliente): ClienteInput {
  return input;
}

export function ClientesPage({ service = clienteService }: { service?: ClienteService }) {
  const { items: clientes, loading, create, update, remove } = useCrud(service);
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<Editing>(null);
  const [deleting, setDeleting] = useState<Cliente | null>(null);
  const [notice, setNotice] = useState("");

  const visible = useMemo(() => searchClientes(clientes, query), [clientes, query]);

  useEffect(() => {
    if (!notice) {
      return;
    }
    const timer = setTimeout(() => setNotice(""), 3500);
    return () => clearTimeout(timer);
  }, [notice]);

  const handleSubmit = async (input: ClienteInput) => {
    const result =
      editing?.mode === "edit" ? await update(editing.cliente.id, input) : await create(input);
    if (result.ok) {
      setNotice(
        editing?.mode === "edit"
          ? sentence(`Se actualizó a ${result.cliente.nombre}`)
          : sentence(`Se registró a ${result.cliente.nombre}`),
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

  return (
    <div className={page.page}>
      <header className={cx(page.header, "reveal")} style={stagger(0)}>
        <div>
          <p className={primitives.eyebrow}>
            <span aria-hidden="true">客</span> Módulo
          </p>
          <h1 className={page.title}>Clientes</h1>
          <p className={page.lead}>
            {loading
              ? "Cargando…"
              : clientes.length === 1
                ? "1 cliente registrado."
                : `${clientes.length} clientes registrados.`}
          </p>
        </div>
        <button
          type="button"
          className={buttonClass({ variant: "primary" })}
          onClick={() => setEditing({ mode: "create" })}
        >
          Nuevo cliente
        </button>
      </header>

      <p className={page.notice} role="status" aria-live="polite">
        {notice && <span key={notice}>{notice}</span>}
      </p>

      {!loading && clientes.length === 0 ? (
        <div className={cx(page.empty, "reveal")} style={stagger(1)}>
          <span className={page.emptyKanji} aria-hidden="true">
            客
          </span>
          <p className={page.emptyTitle}>Aún no hay clientes</p>
          <p className={page.emptyText}>Registre el primero para empezar a asociarle ventas.</p>
          <button
            type="button"
            className={buttonClass({ variant: "primary" })}
            onClick={() => setEditing({ mode: "create" })}
          >
            Registrar cliente
          </button>
        </div>
      ) : (
        !loading && (
          <>
            <div className={cx(page.toolbar, "reveal")} style={stagger(1)}>
              <label htmlFor="clientes-search" className="visually-hidden">
                Buscar clientes
              </label>
              <input
                id="clientes-search"
                type="search"
                className={cx(primitives.input, styles.search)}
                placeholder="Buscar por nombre, documento, email o ciudad"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
            {visible.length > 0 ? (
              <ClienteTable
                clientes={visible}
                onEdit={(cliente) => setEditing({ mode: "edit", cliente })}
                onDelete={setDeleting}
              />
            ) : (
              <p className={cx(page.empty, page.emptyCompact)}>
                Ningún cliente coincide con «{query.trim()}».
              </p>
            )}
          </>
        )
      )}

      <Dialog
        open={editing !== null}
        title={editing?.mode === "edit" ? "Editar cliente" : "Nuevo cliente"}
        onClose={() => setEditing(null)}
      >
        {editing && (
          <TerceroForm
            idPrefix="cliente"
            initial={editing.mode === "edit" ? toInput(editing.cliente) : emptyClienteInput()}
            submitLabel={editing.mode === "edit" ? "Guardar cambios" : "Registrar cliente"}
            onSubmit={handleSubmit}
            onCancel={() => setEditing(null)}
          />
        )}
      </Dialog>

      <Dialog open={deleting !== null} title="Eliminar cliente" onClose={() => setDeleting(null)}>
        {deleting && (
          <div className={styles.confirm}>
            <p>
              ¿Eliminar a <strong>{deleting.nombre}</strong>? Esta acción no se puede deshacer.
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
