import { useEffect, useMemo, useState } from "react";
import { Dialog } from "../../components/Dialog.tsx";
import { stagger } from "../../components/motion.ts";
import { searchClientes, type ClienteService } from "../application/clienteService.ts";
import { clienteService } from "../composition.ts";
import { emptyClienteInput, type Cliente, type ClienteInput } from "../domain/cliente.ts";
import { ClienteForm } from "./ClienteForm.tsx";
import { ClienteTable } from "./ClienteTable.tsx";
import { useClientes } from "./useClientes.ts";

type Editing = { mode: "create" } | { mode: "edit"; cliente: Cliente } | null;

function toInput({ id: _id, creadoEn: _creadoEn, ...input }: Cliente): ClienteInput {
  return input;
}

export function ClientesPage({ service = clienteService }: { service?: ClienteService }) {
  const { clientes, loading, create, update, remove } = useClientes(service);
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
          ? `Se actualizó a ${result.cliente.nombre}.`
          : `Se registró a ${result.cliente.nombre}.`,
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
    setNotice(`Se eliminó a ${deleting.nombre}.`);
    setDeleting(null);
  };

  return (
    <div className="page">
      <header className="page__header reveal" style={stagger(0)}>
        <div>
          <p className="eyebrow">
            <span aria-hidden="true">客</span> Módulo
          </p>
          <h1 className="page__title">Clientes</h1>
          <p className="page__lead">
            {loading
              ? "Cargando…"
              : clientes.length === 1
                ? "1 cliente registrado."
                : `${clientes.length} clientes registrados.`}
          </p>
        </div>
        <button
          type="button"
          className="button button--primary"
          onClick={() => setEditing({ mode: "create" })}
        >
          Nuevo cliente
        </button>
      </header>

      <p className="notice" role="status" aria-live="polite">
        {notice}
      </p>

      {!loading && clientes.length === 0 ? (
        <div className="card empty reveal" style={stagger(1)}>
          <span className="empty__kanji" aria-hidden="true">
            客
          </span>
          <p className="empty__title">Aún no hay clientes</p>
          <p className="empty__text">Registre el primero para empezar a asociarle ventas.</p>
          <button
            type="button"
            className="button button--primary"
            onClick={() => setEditing({ mode: "create" })}
          >
            Registrar cliente
          </button>
        </div>
      ) : (
        !loading && (
          <>
            <div className="toolbar reveal" style={stagger(1)}>
              <label htmlFor="clientes-search" className="visually-hidden">
                Buscar clientes
              </label>
              <input
                id="clientes-search"
                type="search"
                className="input search"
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
              <p className="card empty empty--compact">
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
          <ClienteForm
            initial={editing.mode === "edit" ? toInput(editing.cliente) : emptyClienteInput()}
            submitLabel={editing.mode === "edit" ? "Guardar cambios" : "Registrar cliente"}
            onSubmit={handleSubmit}
            onCancel={() => setEditing(null)}
          />
        )}
      </Dialog>

      <Dialog open={deleting !== null} title="Eliminar cliente" onClose={() => setDeleting(null)}>
        {deleting && (
          <div className="confirm">
            <p>
              ¿Eliminar a <strong>{deleting.nombre}</strong>? Esta acción no se puede deshacer.
            </p>
            <div className="form__actions">
              <button type="button" className="button" autoFocus onClick={() => setDeleting(null)}>
                Cancelar
              </button>
              <button type="button" className="button button--danger" onClick={handleDelete}>
                Eliminar
              </button>
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
}
