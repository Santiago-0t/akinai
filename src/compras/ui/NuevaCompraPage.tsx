import { useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { Link, useNavigate } from "react-router";
import { buttonClass } from "../../components/button.ts";
import styles from "../../components/caja.module.css";
import { cx } from "../../components/cx.ts";
import form from "../../components/form.module.css";
import { LeaveDialog, useLeaveGuard } from "../../components/LeaveGuard.tsx";
import { MoneyInput } from "../../components/MoneyInput.tsx";
import { NumberStepper } from "../../components/NumberStepper.tsx";
import page from "../../components/page.module.css";
import primitives from "../../components/primitives.module.css";
import { restrictInput } from "../../components/restrictInput.ts";
import { Select } from "../../components/Select.tsx";
import { useCajaHeight } from "../../components/useCajaHeight.ts";
import { filterProductos } from "../../productos/application/productoService.ts";
import { productoService } from "../../productos/composition.ts";
import { proveedorService } from "../../proveedores/composition.ts";
import { CHARSETS } from "../../shared/charset.ts";
import { formatNumber, formatPesos } from "../../shared/format.ts";
import type { CompraService } from "../application/compraService.ts";
import { compraService } from "../composition.ts";
import {
  FACTURA_MAX,
  NOTAS_MAX,
  validateCantidadCompra,
  validateCosto,
  type CompraErrors,
} from "../domain/compra.ts";
import type { ComprasLocationState } from "./ComprasPanel.tsx";
import compra from "./NuevaCompraPage.module.css";
import { useCompras } from "./useCompras.ts";

/** Quantity and unit cost as typed: "12" and "1.250". */
type LineaDraft = { productoId: string; cantidad: string; costo: string };

const parseCantidad = (text: string) => (text.trim() === "" ? Number.NaN : Number(text));
const parseCosto = (text: string) => (text.trim() === "" ? Number.NaN : Number(text.replaceAll(".", "")));

/**
 * Purchase page, laid out like the sale page: the catalog on the left (tap a product to
 * add it, with its current cost prefilled) and the purchase on the right with supplier,
 * invoice number, quantities and unit costs.
 */
export function NuevaCompraPage({ service = compraService }: { service?: CompraService }) {
  const { productos, proveedores, loading, registrar } = useCompras(service, productoService, proveedorService);
  const navigate = useNavigate();
  const pagina = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("");
  const [proveedorId, setProveedorId] = useState("");
  const [factura, setFactura] = useState("");
  const [lineas, setLineas] = useState<LineaDraft[]>([]);
  const [notas, setNotas] = useState("");
  const [conNota, setConNota] = useState(false);
  const [errors, setErrors] = useState<CompraErrors>({});
  const [saving, setSaving] = useState(false);
  const [abierto, setAbierto] = useState(false);
  const guard = useLeaveGuard(lineas.length > 0);
  useCajaHeight(pagina, loading);

  const catalog = useMemo(() => new Map(productos.map((p) => [p.id, p])), [productos]);
  const visibles = useMemo(() => filterProductos(productos, { query, soloStockBajo: false }), [productos, query]);

  const cantidadError = (l: LineaDraft) => errors.cantidades?.[l.productoId] ?? validateCantidadCompra(parseCantidad(l.cantidad));
  const costoError = (l: LineaDraft) => errors.costos?.[l.productoId] ?? validateCosto(parseCosto(l.costo));
  const subtotal = (l: LineaDraft) =>
    cantidadError(l) || costoError(l) ? 0 : parseCantidad(l.cantidad) * parseCosto(l.costo);
  const total = lineas.reduce((sum, l) => sum + subtotal(l), 0);
  const unidades = lineas.reduce((sum, l) => sum + (cantidadError(l) ? 0 : parseCantidad(l.cantidad)), 0);
  const hayErrores = lineas.some((l) => cantidadError(l) || costoError(l));

  const limpiarError = (productoId: string) =>
    setErrors(({ cantidades, costos, general: _general, ...rest }) => {
      const sin = (m?: Record<string, string>) => {
        if (!m) {
          return undefined;
        }
        const { [productoId]: _x, ...otros } = m;
        return Object.keys(otros).length > 0 ? otros : undefined;
      };
      const c = sin(cantidades);
      const k = sin(costos);
      return { ...rest, ...(c && { cantidades: c }), ...(k && { costos: k }) };
    });

  /** Adds one unit, prefilling the product's current cost when it has one. */
  const agregar = (productoId: string) => {
    const producto = catalog.get(productoId);
    setLineas((current) =>
      current.some((l) => l.productoId === productoId)
        ? current.map((l) =>
            l.productoId === productoId ? { ...l, cantidad: String((parseCantidad(l.cantidad) || 0) + 1) } : l,
          )
        : [
            ...current,
            { productoId, cantidad: "1", costo: producto && producto.costo > 0 ? formatNumber(producto.costo) : "" },
          ],
    );
    limpiarError(productoId);
  };

  const setLinea = (productoId: string, change: Partial<LineaDraft>) => {
    setLineas((current) => current.map((l) => (l.productoId === productoId ? { ...l, ...change } : l)));
    limpiarError(productoId);
  };

  const onSearchKey = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      if (visibles[0]) {
        agregar(visibles[0].id);
        setQuery("");
      }
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    const result = await registrar({
      proveedorId,
      facturaProveedor: factura,
      lineas: lineas.map((l) => ({
        productoId: l.productoId,
        cantidad: parseCantidad(l.cantidad),
        costoUnitario: parseCosto(l.costo),
      })),
      notas,
    });
    setSaving(false);
    if (!result.ok) {
      setErrors(result.errors);
      setAbierto(true);
      return;
    }
    guard.allow();
    const notice = `Se registró la compra #${result.compra.numero} por ${formatPesos(result.compra.total)}.`;
    void navigate("/compras", { state: { notice } satisfies ComprasLocationState });
  };

  if (!loading && productos.length === 0) {
    return (
      <div className={page.page}>
        <div className={page.empty}>
          <span className={page.emptyKanji} aria-hidden="true">
            仕
          </span>
          <p className={page.emptyTitle}>No hay productos para comprar</p>
          <p className={page.emptyText}>Registre productos en el catálogo antes de comprar.</p>
          <Link to="/productos" className={buttonClass({ variant: "primary" })}>
            Ir a Productos
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div ref={pagina} className={styles.pagina}>
      <header className={cx(styles.cabecera, "reveal")}>
        <div className={styles.tituloFila}>
          <Link to="/compras" className={styles.volver} aria-label="Volver a Compras">
            ←
          </Link>
          <h1 className={styles.titulo}>Nueva compra</h1>
        </div>
        <p className={styles.ayuda}>Toque un producto para agregarlo, o búsquelo y pulse Enter. El costo es por unidad, con IVA.</p>
      </header>

      <div className={styles.caja}>
        <section className={styles.catalogo} aria-label="Catálogo">
          <label htmlFor="compra-buscar" className="visually-hidden">
            Buscar producto
          </label>
          <input
            id="compra-buscar"
            type="search"
            className={primitives.input}
            placeholder="Buscar por nombre, código o categoría"
            autoComplete="off"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={onSearchKey}
          />
          {visibles.length === 0 ? (
            <p className={styles.vacio}>Ningún producto coincide con «{query.trim()}».</p>
          ) : (
            <ul className={styles.productos}>
              {visibles.map((producto) => {
                const enCompra = lineas.find((l) => l.productoId === producto.id);
                return (
                  <li key={producto.id}>
                    <button
                      type="button"
                      className={styles.producto}
                      data-producto={producto.id}
                      onClick={() => agregar(producto.id)}
                      aria-label={`Agregar ${producto.nombre} a la compra`}
                    >
                      <span className={styles.productoNombre}>{producto.nombre}</span>
                      <span className={styles.productoPrecio}>
                        {producto.costo > 0 ? `Costo ${formatPesos(producto.costo)}` : "Sin costo"}
                      </span>
                      <span className={styles.productoStock}>
                        {formatNumber(producto.stock)} {producto.unidad} en stock
                      </span>
                      {enCompra && (
                        <span className={styles.enTicket} aria-hidden="true">
                          +{enCompra.cantidad || 0}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {abierto && <div className={styles.fondo} aria-hidden="true" onClick={() => setAbierto(false)} />}

        <form
          className={styles.ticket}
          data-open={abierto || undefined}
          aria-label="Compra"
          noValidate
          onSubmit={handleSubmit}
        >
          <button
            type="button"
            className={styles.barra}
            aria-expanded={abierto}
            aria-controls="compra-detalle"
            onClick={() => setAbierto((open) => !open)}
          >
            <span>Compra · {unidades === 1 ? "1 unidad" : `${formatNumber(unidades)} unidades`}</span>
            <strong>{formatPesos(total)}</strong>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="m6 15 6-6 6 6" />
            </svg>
          </button>

          <div id="compra-detalle" className={styles.ticketCuerpo}>
            <div className={compra.cabeceraCompra}>
              <div className={cx(form.field, styles.cliente)}>
                <label htmlFor="compra-proveedor">Proveedor</label>
                <Select
                  id="compra-proveedor"
                  name="proveedor"
                  value={proveedorId}
                  placeholder={proveedores.length === 0 ? "No hay proveedores" : "Elija el proveedor…"}
                  options={proveedores.map((p) => ({
                    value: p.id,
                    label: p.nombre,
                    hint: `${p.tipoDocumento} ${p.numeroDocumento}`,
                  }))}
                  onChange={(id) => {
                    setProveedorId(id);
                    setErrors(({ proveedor: _x, ...rest }) => rest);
                  }}
                  aria-invalid={errors.proveedor ? true : undefined}
                  aria-describedby={errors.proveedor ? "compra-proveedor-error" : undefined}
                />
                {errors.proveedor && (
                  <p id="compra-proveedor-error" className={form.error}>
                    {errors.proveedor}
                  </p>
                )}
                {proveedores.length === 0 && (
                  <p className={form.hint}>
                    <Link to="/compras?vista=proveedores">Registre un proveedor</Link> para poder comprar.
                  </p>
                )}
              </div>
              <div className={cx(form.field, styles.cliente)}>
                <label htmlFor="compra-factura">Factura n.º</label>
                <input
                  id="compra-factura"
                  name="facturaProveedor"
                  className={primitives.input}
                  autoComplete="off"
                  maxLength={FACTURA_MAX}
                  placeholder="Opcional, p. ej. FE-1234"
                  value={factura}
                  {...restrictInput(CHARSETS.codigo, (value) => {
                    setFactura(value);
                    setErrors(({ facturaProveedor: _x, ...rest }) => rest);
                  })}
                  aria-invalid={errors.facturaProveedor ? true : undefined}
                  aria-describedby={errors.facturaProveedor ? "compra-factura-error" : undefined}
                />
                {errors.facturaProveedor && (
                  <p id="compra-factura-error" className={form.error}>
                    {errors.facturaProveedor}
                  </p>
                )}
              </div>
            </div>

            {lineas.length === 0 ? (
              <p className={styles.sinLineas}>La compra está vacía. Toque un producto del catálogo.</p>
            ) : (
              <ul className={styles.lineas} aria-label="Productos de la compra">
                {lineas.map((linea) => {
                  const producto = catalog.get(linea.productoId);
                  const nombre = producto?.nombre ?? "Producto eliminado";
                  const cError = cantidadError(linea);
                  const kError = costoError(linea);
                  const cantidadId = `compra-cantidad-${linea.productoId}`;
                  const costoId = `compra-costo-${linea.productoId}`;
                  return (
                    <li key={linea.productoId} className={styles.linea}>
                      <div className={styles.lineaArriba}>
                        <div className={styles.lineaNombre}>
                          <span>{nombre}</span>
                          {producto && (
                            <span className={styles.muted}>
                              {producto.costo > 0 ? `Costo actual ${formatPesos(producto.costo)}` : "Sin costo registrado"}
                            </span>
                          )}
                        </div>
                        <div className={styles.lineaImporte}>
                          <span>{formatPesos(subtotal(linea))}</span>
                        </div>
                        <button
                          type="button"
                          className={styles.quitar}
                          onClick={() => {
                            setLineas((current) => current.filter((l) => l.productoId !== linea.productoId));
                            limpiarError(linea.productoId);
                          }}
                          aria-label={`Quitar ${nombre}`}
                          title="Quitar"
                        >
                          <svg viewBox="0 0 24 24" aria-hidden="true">
                            <path d="M6 6l12 12M18 6 6 18" />
                          </svg>
                        </button>
                      </div>
                      <div className={styles.lineaControles}>
                        <label htmlFor={cantidadId} className="visually-hidden">
                          Cantidad de {nombre}
                        </label>
                        <div className={styles.cantidad}>
                          <NumberStepper
                            id={cantidadId}
                            name={cantidadId}
                            label={`cantidad de ${nombre}`}
                            value={linea.cantidad}
                            onChange={(value) => setLinea(linea.productoId, { cantidad: value })}
                            min={1}
                            aria-invalid={cError ? true : undefined}
                            aria-describedby={cError ? `${cantidadId}-error` : undefined}
                          />
                        </div>
                        <label htmlFor={costoId} className={styles.descLabel}>
                          c/u
                        </label>
                        <div className={compra.costo}>
                          <MoneyInput
                            id={costoId}
                            name={costoId}
                            value={linea.costo}
                            onChange={(value) => setLinea(linea.productoId, { costo: value })}
                            placeholder="0"
                            aria-invalid={kError ? true : undefined}
                            aria-describedby={kError ? `${costoId}-error` : undefined}
                          />
                        </div>
                      </div>
                      {cError && (
                        <p id={`${cantidadId}-error`} className={form.error}>
                          {cError}
                        </p>
                      )}
                      {kError && linea.costo !== "" && (
                        <p id={`${costoId}-error`} className={form.error}>
                          {kError}
                        </p>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}

            <div className={styles.pie}>
              {conNota || notas ? (
                <div className={form.field}>
                  <label htmlFor="compra-notas">Notas</label>
                  <textarea
                    id="compra-notas"
                    name="notas"
                    className={primitives.input}
                    rows={2}
                    maxLength={NOTAS_MAX}
                    autoFocus={conNota && !notas}
                    value={notas}
                    onChange={(e) => setNotas(e.target.value)}
                  />
                  {errors.notas && <p className={form.error}>{errors.notas}</p>}
                </div>
              ) : (
                <button type="button" className={styles.agregarNota} onClick={() => setConNota(true)}>
                  + Agregar nota
                </button>
              )}

              <p className={compra.total}>
                <span>Total</span>
                <strong>{formatPesos(total)}</strong>
              </p>

              {errors.general && (
                <p className={form.alert} role="alert">
                  {errors.general}
                </p>
              )}

              <div className={styles.acciones}>
                <Link to="/compras" className={buttonClass()}>
                  Cancelar
                </Link>
                <button
                  type="submit"
                  className={buttonClass({ variant: "primary" })}
                  disabled={saving || lineas.length === 0 || hayErrores}
                >
                  {saving ? "Registrando…" : `Registrar compra · ${formatPesos(total)}`}
                </button>
              </div>
            </div>
          </div>
        </form>
      </div>

      <LeaveDialog
        blocker={guard.blocker}
        title="¿Descartar la compra?"
        stayLabel="Seguir con la compra"
        leaveLabel="Salir y descartar"
      >
        La compra tiene <strong>{lineas.length === 1 ? "1 producto" : `${lineas.length} productos`}</strong> por{" "}
        {formatPesos(total)}. Si sale ahora, no se registra y el stock no cambia.
      </LeaveDialog>
    </div>
  );
}
