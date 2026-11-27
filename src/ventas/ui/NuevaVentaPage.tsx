import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { Link, useBlocker, useNavigate } from "react-router";
import { clienteService } from "../../clientes/composition.ts";
import { buttonClass } from "../../components/button.ts";
import { cx } from "../../components/cx.ts";
import { Dialog } from "../../components/Dialog.tsx";
import form from "../../components/form.module.css";
import { NumberStepper } from "../../components/NumberStepper.tsx";
import page from "../../components/page.module.css";
import primitives from "../../components/primitives.module.css";
import { restrictInput } from "../../components/restrictInput.ts";
import { Select } from "../../components/Select.tsx";
import { useCountUp } from "../../hooks/useCountUp.ts";
import { filterProductos } from "../../productos/application/productoService.ts";
import { productoService } from "../../productos/composition.ts";
import { CHARSETS } from "../../shared/charset.ts";
import { formatNumber, formatPesos } from "../../shared/format.ts";
import type { VentaService } from "../application/ventaService.ts";
import { ventaService } from "../composition.ts";
import { CONSUMIDOR_FINAL, NOTAS_MAX } from "../domain/venta.ts";
import styles from "./NuevaVentaPage.module.css";
import { Totales } from "./Totales.tsx";
import { useVentaDraft } from "./useVentaDraft.ts";
import { useVentas } from "./useVentas.ts";

export type VentasLocationState = { notice?: string } | null;

/**
 * Point-of-sale page: the catalog on the left (tap a product to add one unit) and the
 * ticket on the right. On desktop the page fits the window, so only the ticket's lines
 * and the catalog list scroll; client, totals and the register button stay in view.
 * On phones the ticket is a bottom sheet that opens from a summary bar.
 */
export function NuevaVentaPage({ service = ventaService }: { service?: VentaService }) {
  const { productos, clientes, loading, registrar } = useVentas(service, productoService, clienteService);
  const draft = useVentaDraft(productos);
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [saving, setSaving] = useState(false);
  const [conNota, setConNota] = useState(false);
  const [ticketAbierto, setTicketAbierto] = useState(false);
  const pagina = useRef<HTMLDivElement>(null);
  const totalAnimado = useCountUp(draft.totales.total, 450);
  // Set just before leaving after a successful sale, so that navigation is not blocked.
  const registrada = useRef(false);
  const conProductos = draft.lineas.length > 0;

  // Leaving the page (a link, Cancelar, Back) with products in the ticket asks first.
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      conProductos && !registrada.current && currentLocation.pathname !== nextLocation.pathname,
  );

  // Reloading or closing the tab with products in the ticket gets the browser's own warning.
  useEffect(() => {
    if (!conProductos) {
      return;
    }
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    addEventListener("beforeunload", warn);
    return () => removeEventListener("beforeunload", warn);
  }, [conProductos]);

  const visibles = useMemo(
    () => filterProductos(productos, { query, soloStockBajo: false }),
    [productos, query],
  );
  const unidades = draft.lineas.reduce((sum, linea) => sum + draft.cantidadEn(linea.productoId), 0);
  const sinStock = (id: string, stock: number) => draft.cantidadEn(id) >= stock;

  // The page fills the window below wherever it starts (header + main padding).
  useLayoutEffect(() => {
    const element = pagina.current;
    if (!element) {
      return;
    }
    const measure = () => {
      const top = element.getBoundingClientRect().top + window.scrollY;
      element.style.setProperty("--caja-top", `${Math.round(top)}px`);
    };
    measure();
    addEventListener("resize", measure);
    return () => removeEventListener("resize", measure);
  }, [loading]);

  // Enter in the search adds the first product that can still be sold, then clears it.
  const onSearchKey = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== "Enter") {
      return;
    }
    event.preventDefault();
    const primero = visibles.find((p) => !sinStock(p.id, p.stock));
    if (primero) {
      draft.agregar(primero.id);
      setQuery("");
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    const result = await registrar(draft.toInput());
    setSaving(false);
    if (!result.ok) {
      draft.setErrors(result.errors);
      setTicketAbierto(true);
      return;
    }
    const notice = `Se registró la venta #${result.venta.numero} por ${formatPesos(result.venta.total)}.`;
    registrada.current = true;
    void navigate("/ventas", { state: { notice } satisfies VentasLocationState });
  };

  if (!loading && productos.length === 0) {
    return (
      <div className={page.page}>
        <div className={page.empty}>
          <span className={page.emptyKanji} aria-hidden="true">
            売
          </span>
          <p className={page.emptyTitle}>No hay productos para vender</p>
          <p className={page.emptyText}>Registre productos en el catálogo antes de vender.</p>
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
          <Link to="/ventas" className={styles.volver} aria-label="Volver a Ventas">
            ←
          </Link>
          <h1 className={styles.titulo}>Nueva venta</h1>
        </div>
        <p className={styles.ayuda}>Toque un producto para agregarlo al ticket, o búsquelo y pulse Enter.</p>
      </header>

      <div className={styles.caja}>
        <section className={styles.catalogo} aria-label="Catálogo">
          <label htmlFor="venta-buscar" className="visually-hidden">
            Buscar producto
          </label>
          <input
            id="venta-buscar"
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
                const enTicket = draft.cantidadEn(producto.id);
                const agotado = producto.stock === 0;
                const tope = !agotado && sinStock(producto.id, producto.stock);
                return (
                  <li key={producto.id}>
                    <button
                      type="button"
                      className={styles.producto}
                      data-producto={producto.id}
                      disabled={agotado || tope}
                      onClick={() => draft.agregar(producto.id)}
                      aria-label={`Agregar ${producto.nombre}, ${formatPesos(producto.precio)}`}
                    >
                      <span className={styles.productoNombre}>{producto.nombre}</span>
                      <span className={styles.productoPrecio}>{formatPesos(producto.precio)}</span>
                      <span className={styles.productoStock}>
                        {agotado
                          ? "Agotado"
                          : tope
                            ? "Todo en el ticket"
                            : `${formatNumber(producto.stock - enTicket)} disp.`}
                      </span>
                      {enTicket > 0 && (
                        <span className={styles.enTicket} aria-hidden="true">
                          ×{formatNumber(enTicket)}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {ticketAbierto && (
          <div className={styles.fondo} aria-hidden="true" onClick={() => setTicketAbierto(false)} />
        )}

        <form
          className={styles.ticket}
          data-open={ticketAbierto || undefined}
          aria-label="Ticket de venta"
          noValidate
          onSubmit={handleSubmit}
        >
          <button
            type="button"
            className={styles.barra}
            aria-expanded={ticketAbierto}
            aria-controls="venta-ticket"
            onClick={() => setTicketAbierto((open) => !open)}
          >
            <span>
              Ticket · {unidades === 1 ? "1 unidad" : `${formatNumber(unidades)} unidades`}
            </span>
            <strong>{formatPesos(draft.totales.total)}</strong>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="m6 15 6-6 6 6" />
            </svg>
          </button>

          <div id="venta-ticket" className={styles.ticketCuerpo}>
            <div className={cx(form.field, styles.cliente)}>
              <label htmlFor="venta-cliente">Cliente</label>
              <Select
                id="venta-cliente"
                name="cliente"
                value={draft.clienteId}
                options={[
                  { value: "", label: CONSUMIDOR_FINAL },
                  ...clientes.map((cliente) => ({
                    value: cliente.id,
                    label: cliente.nombre,
                    hint: `${cliente.tipoDocumento} ${cliente.numeroDocumento}`,
                  })),
                ]}
                onChange={draft.setClienteId}
                aria-invalid={draft.errors.cliente ? true : undefined}
                aria-describedby={draft.errors.cliente ? "venta-cliente-error" : undefined}
              />
              {draft.errors.cliente && (
                <p id="venta-cliente-error" className={form.error}>
                  {draft.errors.cliente}
                </p>
              )}
            </div>

            {draft.lineas.length === 0 ? (
              <p className={styles.sinLineas}>El ticket está vacío. Toque un producto del catálogo.</p>
            ) : (
              <ul className={styles.lineas} aria-label="Productos del ticket">
                {draft.lineas.map((linea) => {
                  const producto = draft.catalog.get(linea.productoId);
                  const nombre = producto?.nombre ?? "Producto eliminado";
                  const error = draft.lineError(linea);
                  const descError = draft.discountError(linea);
                  const preview = draft.preview(linea);
                  const cantidadId = `venta-cantidad-${linea.productoId}`;
                  const descId = `venta-descuento-${linea.productoId}`;
                  return (
                    <li key={linea.productoId} className={styles.linea}>
                      <div className={styles.lineaArriba}>
                        <div className={styles.lineaNombre}>
                          <span>{nombre}</span>
                          {producto && <span className={styles.muted}>{formatPesos(producto.precio)} c/u</span>}
                        </div>
                        <div className={styles.lineaImporte}>
                          <span>{formatPesos(preview?.subtotal ?? 0)}</span>
                          {preview && preview.descuentoValor > 0 && (
                            <span className={styles.ahorro}>− {formatPesos(preview.descuentoValor)}</span>
                          )}
                        </div>
                        <button
                          type="button"
                          className={styles.quitar}
                          onClick={() => draft.quitar(linea.productoId)}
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
                            onChange={(value) => draft.setLinea(linea.productoId, { cantidad: value })}
                            min={1}
                            // The + button stops at the available stock.
                            max={producto?.stock}
                            aria-invalid={error ? true : undefined}
                            aria-describedby={error ? `${cantidadId}-error` : undefined}
                          />
                        </div>
                        <label htmlFor={descId} className={styles.descLabel}>
                          Desc.
                        </label>
                        <div className={styles.descuento}>
                          <input
                            id={descId}
                            name={descId}
                            className={primitives.input}
                            inputMode="numeric"
                            autoComplete="off"
                            placeholder="0"
                            maxLength={3}
                            value={linea.descuento}
                            {...restrictInput(CHARSETS.entero, (value) =>
                              draft.setLinea(linea.productoId, { descuento: value }),
                            )}
                            aria-invalid={descError ? true : undefined}
                            aria-describedby={descError ? `${descId}-error` : undefined}
                          />
                          <span aria-hidden="true">%</span>
                        </div>
                      </div>
                      {error && (
                        <p id={`${cantidadId}-error`} className={form.error}>
                          {error}
                        </p>
                      )}
                      {descError && (
                        <p id={`${descId}-error`} className={form.error}>
                          {descError}
                        </p>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}

            <div className={styles.pie}>
              {conNota || draft.notas ? (
                <div className={form.field}>
                  <label htmlFor="venta-notas">Notas</label>
                  <textarea
                    id="venta-notas"
                    name="notas"
                    className={primitives.input}
                    rows={2}
                    maxLength={NOTAS_MAX}
                    autoFocus={conNota && !draft.notas}
                    value={draft.notas}
                    onChange={(e) => draft.setNotas(e.target.value)}
                  />
                  {draft.errors.notas && <p className={form.error}>{draft.errors.notas}</p>}
                </div>
              ) : (
                <button type="button" className={styles.agregarNota} onClick={() => setConNota(true)}>
                  + Agregar nota
                </button>
              )}

              <Totales totales={draft.totales} totalShown={totalAnimado} ivaPlegable />

              {draft.errors.general && (
                <p className={form.alert} role="alert">
                  {draft.errors.general}
                </p>
              )}

              <div className={styles.acciones}>
                <Link to="/ventas" className={buttonClass()}>
                  Cancelar
                </Link>
                <button
                  type="submit"
                  className={buttonClass({ variant: "primary" })}
                  disabled={saving || draft.lineas.length === 0 || draft.hasLineErrors}
                >
                  {saving ? "Registrando…" : `Registrar venta · ${formatPesos(draft.totales.total)}`}
                </button>
              </div>
            </div>
          </div>
        </form>
      </div>

      <Dialog
        open={blocker.state === "blocked"}
        title="¿Descartar el ticket?"
        onClose={() => blocker.reset?.()}
      >
        <div className={styles.confirmar}>
          <p>
            El ticket tiene{" "}
            <strong>{draft.lineas.length === 1 ? "1 producto" : `${draft.lineas.length} productos`}</strong>{" "}
            por {formatPesos(draft.totales.total)}. Si sale ahora, la venta no se registra y el ticket se
            pierde.
          </p>
          <div className={primitives.actions}>
            <button type="button" className={buttonClass()} autoFocus onClick={() => blocker.reset?.()}>
              Seguir vendiendo
            </button>
            <button
              type="button"
              className={buttonClass({ variant: "dangerSolid" })}
              onClick={() => blocker.proceed?.()}
            >
              Salir y descartar
            </button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
