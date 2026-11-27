import { useEffect, useMemo, useState } from "react";
import { buttonClass } from "../../components/button.ts";
import { cx } from "../../components/cx.ts";
import { Dialog } from "../../components/Dialog.tsx";
import { stagger } from "../../components/motion.ts";
import page from "../../components/page.module.css";
import primitives from "../../components/primitives.module.css";
import type { InventarioService } from "../../inventario/application/inventarioService.ts";
import { inventarioService } from "../../inventario/composition.ts";
import { InventarioPanel } from "../../inventario/ui/InventarioPanel.tsx";
import { sentence } from "../../shared/text.ts";
import { useCrud } from "../../shared/useCrud.ts";
import {
  categoriasDe,
  filterProductos,
  resumenInventario,
  type ProductoService,
} from "../application/productoService.ts";
import { productoService } from "../composition.ts";
import { emptyProductoInput, toProductoInput, type Producto } from "../domain/producto.ts";
import { ProductoForm } from "./ProductoForm.tsx";
import { ProductoTable } from "./ProductoTable.tsx";
import styles from "./ProductosPage.module.css";

type Editing = { mode: "create" } | { mode: "edit"; producto: Producto } | null;

function describeInventario(total: number, stockBajo: number): string {
  const productos = total === 1 ? "1 producto" : `${total} productos`;
  if (stockBajo === 0) {
    return `${productos} en el catálogo.`;
  }
  return `${productos} en el catálogo; ${stockBajo} por reponer.`;
}

type ProductosPageProps = { service?: ProductoService; inventario?: InventarioService };

export function ProductosPage({ service = productoService, inventario = inventarioService }: ProductosPageProps) {
  const { items: productos, loading, create, update, remove, refresh } = useCrud(service);
  // Kept by id so the panel shows the fresh product after each movement.
  const [inventarioId, setInventarioId] = useState<string | null>(null);
  const enInventario = productos.find((p) => p.id === inventarioId);
  const [query, setQuery] = useState("");
  const [soloStockBajo, setSoloStockBajo] = useState(false);
  const [editing, setEditing] = useState<Editing>(null);
  const [deleting, setDeleting] = useState<Producto | null>(null);
  const [notice, setNotice] = useState("");

  const visible = useMemo(
    () => filterProductos(productos, { query, soloStockBajo }),
    [productos, query, soloStockBajo],
  );
  const resumen = useMemo(() => resumenInventario(productos), [productos]);
  const categorias = useMemo(() => categoriasDe(productos), [productos]);

  useEffect(() => {
    if (!notice) {
      return;
    }
    const timer = setTimeout(() => setNotice(""), 3500);
    return () => clearTimeout(timer);
  }, [notice]);

  const handleSubmit = async (input: Parameters<typeof create>[0]) => {
    const result =
      editing?.mode === "edit" ? await update(editing.producto.id, input) : await create(input);
    if (result.ok) {
      setNotice(
        editing?.mode === "edit"
          ? sentence(`Se actualizó ${result.producto.nombre}`)
          : sentence(`Se registró ${result.producto.nombre}`),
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
    setNotice(sentence(`Se eliminó ${deleting.nombre}`));
    setDeleting(null);
  };

  const openCreate = () => setEditing({ mode: "create" });

  return (
    <div className={page.page}>
      <header className={cx(page.header, "reveal")} style={stagger(0)}>
        <div>
          <p className={primitives.eyebrow}>
            <span aria-hidden="true">品</span> Módulo
          </p>
          <h1 className={page.title}>Productos</h1>
          <p className={page.lead}>
            {loading ? "Cargando…" : describeInventario(resumen.total, resumen.stockBajo)}
          </p>
        </div>
        <button type="button" className={buttonClass({ variant: "primary" })} onClick={openCreate}>
          Nuevo producto
        </button>
      </header>

      <p className={page.notice} role="status" aria-live="polite">
        {notice && <span key={notice}>{notice}</span>}
      </p>

      {!loading && productos.length === 0 ? (
        <div className={cx(page.empty, "reveal")} style={stagger(1)}>
          <span className={page.emptyKanji} aria-hidden="true">
            品
          </span>
          <p className={page.emptyTitle}>Aún no hay productos</p>
          <p className={page.emptyText}>
            Registre su catálogo con precios y existencias para empezar a vender.
          </p>
          <button
            type="button"
            className={buttonClass({ variant: "primary" })}
            onClick={openCreate}
          >
            Registrar producto
          </button>
        </div>
      ) : (
        !loading && (
          <>
            <div className={cx(page.toolbar, styles.toolbar, "reveal")} style={stagger(1)}>
              <label htmlFor="productos-search" className="visually-hidden">
                Buscar productos
              </label>
              <input
                id="productos-search"
                type="search"
                className={cx(primitives.input, styles.search)}
                placeholder="Buscar por nombre, código o categoría"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <label className={styles.filter}>
                <input
                  type="checkbox"
                  checked={soloStockBajo}
                  onChange={(e) => setSoloStockBajo(e.target.checked)}
                />
                Solo stock bajo
                {resumen.stockBajo > 0 && (
                  <span className={styles.warning}>({resumen.stockBajo})</span>
                )}
              </label>
            </div>
            {visible.length > 0 ? (
              <ProductoTable
                productos={visible}
                onInventario={(producto) => setInventarioId(producto.id)}
                onEdit={(producto) => setEditing({ mode: "edit", producto })}
                onDelete={setDeleting}
              />
            ) : (
              <p className={cx(page.empty, page.emptyCompact)}>
                {soloStockBajo && !query.trim()
                  ? "Ningún producto necesita reposición."
                  : `Ningún producto coincide con «${query.trim()}»${soloStockBajo ? " entre los de stock bajo" : ""}.`}
              </p>
            )}
          </>
        )
      )}

      <Dialog
        open={editing !== null}
        title={editing?.mode === "edit" ? "Editar producto" : "Nuevo producto"}
        onClose={() => setEditing(null)}
      >
        {editing && (
          <ProductoForm
            initial={
              editing.mode === "edit" ? toProductoInput(editing.producto) : emptyProductoInput()
            }
            categorias={categorias}
            submitLabel={editing.mode === "edit" ? "Guardar cambios" : "Registrar producto"}
            stockEditable={editing.mode === "create"}
            onSubmit={handleSubmit}
            onCancel={() => setEditing(null)}
          />
        )}
      </Dialog>

      <Dialog
        open={enInventario !== undefined}
        title={enInventario ? `Inventario · ${enInventario.nombre}` : "Inventario"}
        onClose={() => setInventarioId(null)}
        wide
      >
        {enInventario && (
          <InventarioPanel
            producto={enInventario}
            service={inventario}
            onChange={refresh}
            onClose={() => setInventarioId(null)}
          />
        )}
      </Dialog>

      <Dialog open={deleting !== null} title="Eliminar producto" onClose={() => setDeleting(null)}>
        {deleting && (
          <div className={styles.confirm}>
            <p>
              ¿Eliminar <strong>{deleting.nombre}</strong> ({deleting.codigo})? Esta acción no se
              puede deshacer.
            </p>
            <div className={primitives.actions}>
              <button
                type="button"
                className={buttonClass()}
                autoFocus
                onClick={() => setDeleting(null)}
              >
                Cancelar
              </button>
              <button
                type="button"
                className={buttonClass({ variant: "dangerSolid" })}
                onClick={handleDelete}
              >
                Eliminar
              </button>
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
}
