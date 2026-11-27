import { useMemo, useState, type FormEvent } from "react";
import type { Cliente } from "../../clientes/domain/cliente.ts";
import { Select } from "../../components/Select.tsx";
import { buttonClass } from "../../components/button.ts";
import { cx } from "../../components/cx.ts";
import form from "../../components/form.module.css";
import primitives from "../../components/primitives.module.css";
import table from "../../components/table.module.css";
import { NumberStepper } from "../../components/NumberStepper.tsx";
import type { Producto } from "../../productos/domain/producto.ts";
import { restrictInput } from "../../components/restrictInput.ts";
import { useCountUp } from "../../hooks/useCountUp.ts";
import { CHARSETS } from "../../shared/charset.ts";
import { formatNumber, formatPesos } from "../../shared/format.ts";
import type { RegistrarResult } from "../application/ventaService.ts";
import {
  CONSUMIDOR_FINAL,
  NOTAS_MAX,
  calcularTotales,
  crearLinea,
  validateCantidad,
  validateDescuento,
  type LineaVenta,
  type VentaErrors,
  type VentaInput,
} from "../domain/venta.ts";
import { Totales } from "./Totales.tsx";
import styles from "./VentasPage.module.css";

/** Quantity and discount as typed; an empty discount means 0. */
type LineaDraft = { productoId: string; cantidad: string; descuento: string };

type VentaFormProps = {
  productos: readonly Producto[];
  clientes: readonly Cliente[];
  onSubmit: (input: VentaInput) => Promise<RegistrarResult>;
  onCancel: () => void;
};

const parseCantidad = (text: string) => (text.trim() === "" ? Number.NaN : Number(text));
const parseDescuento = (text: string) => (text.trim() === "" ? 0 : Number(text));

export function VentaForm({ productos, clientes, onSubmit, onCancel }: VentaFormProps) {
  const [clienteId, setClienteId] = useState("");
  const [lineas, setLineas] = useState<LineaDraft[]>([]);
  const [notas, setNotas] = useState("");
  const [seleccion, setSeleccion] = useState("");
  const [errors, setErrors] = useState<VentaErrors>({});
  const [saving, setSaving] = useState(false);

  const catalog = useMemo(() => new Map(productos.map((p) => [p.id, p])), [productos]);

  // Quantity problems show while typing; the service re-checks on submit.
  const lineError = (linea: LineaDraft) => {
    const producto = catalog.get(linea.productoId);
    return (
      errors.lineas?.[linea.productoId] ??
      (producto ? validateCantidad(parseCantidad(linea.cantidad), producto.stock) : undefined)
    );
  };

  const discountError = (linea: LineaDraft) =>
    errors.descuentos?.[linea.productoId] ?? validateDescuento(parseDescuento(linea.descuento));

  // Preview of each line as the sale will store it; an invalid quantity or discount counts as 0.
  const preview = (linea: LineaDraft): LineaVenta | undefined => {
    const producto = catalog.get(linea.productoId);
    if (!producto) {
      return undefined;
    }
    const cantidad = parseCantidad(linea.cantidad);
    const descuento = parseDescuento(linea.descuento);
    return crearLinea(
      producto,
      Number.isInteger(cantidad) && cantidad > 0 ? cantidad : 0,
      validateDescuento(descuento) ? 0 : descuento,
    );
  };

  const totales = calcularTotales(lineas.flatMap((linea) => preview(linea) ?? []));
  const totalAnimado = useCountUp(totales.total, 450);
  const hasLineErrors = lineas.some(
    (linea) => lineError(linea) !== undefined || discountError(linea) !== undefined,
  );

  const clearLineError = (productoId: string) =>
    setErrors(({ lineas: lineErrors, descuentos, general: _general, ...rest }) => {
      const without = (messages?: Record<string, string>) => {
        if (!messages) {
          return undefined;
        }
        const { [productoId]: _cleared, ...others } = messages;
        return Object.keys(others).length > 0 ? others : undefined;
      };
      const remaining = { lineas: without(lineErrors), descuentos: without(descuentos) };
      return {
        ...rest,
        ...(remaining.lineas && { lineas: remaining.lineas }),
        ...(remaining.descuentos && { descuentos: remaining.descuentos }),
      };
    });

  const agregar = () => {
    if (!seleccion) {
      return;
    }
    setLineas((current) =>
      current.some((l) => l.productoId === seleccion)
        ? current.map((l) =>
            l.productoId === seleccion
              ? { ...l, cantidad: String((parseCantidad(l.cantidad) || 0) + 1) }
              : l,
          )
        : [...current, { productoId: seleccion, cantidad: "1", descuento: "" }],
    );
    clearLineError(seleccion);
    setSeleccion("");
  };

  const setLinea = (productoId: string, change: Partial<LineaDraft>) => {
    setLineas((current) => current.map((l) => (l.productoId === productoId ? { ...l, ...change } : l)));
    clearLineError(productoId);
  };

  const quitar = (productoId: string) => {
    setLineas((current) => current.filter((l) => l.productoId !== productoId));
    clearLineError(productoId);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    const result = await onSubmit({
      clienteId: clienteId || null,
      lineas: lineas.map((l) => ({
        productoId: l.productoId,
        cantidad: parseCantidad(l.cantidad),
        descuento: parseDescuento(l.descuento),
      })),
      notas,
    });
    setSaving(false);
    if (!result.ok) {
      setErrors(result.errors);
    }
  };

  return (
    <form className={form.form} noValidate onSubmit={handleSubmit}>
      {errors.general && (
        <p className={form.alert} role="alert">
          {errors.general}
        </p>
      )}

      <div className={cx(form.field, form.wide)}>
        <label htmlFor="venta-cliente">Cliente</label>
        <Select
          id="venta-cliente"
          name="cliente"
          value={clienteId}
          options={[
            { value: "", label: CONSUMIDOR_FINAL },
            ...clientes.map((cliente) => ({
              value: cliente.id,
              label: cliente.nombre,
              hint: `${cliente.tipoDocumento} ${cliente.numeroDocumento}`,
            })),
          ]}
          onChange={(id) => {
            setClienteId(id);
            setErrors(({ cliente: _cleared, ...rest }) => rest);
          }}
          aria-invalid={errors.cliente ? true : undefined}
          aria-describedby={errors.cliente ? "venta-cliente-error" : undefined}
        />
        {errors.cliente && (
          <p id="venta-cliente-error" className={form.error}>
            {errors.cliente}
          </p>
        )}
      </div>

      <div className={cx(form.field, form.wide)}>
        <label htmlFor="venta-producto">Agregar producto</label>
        <div className={styles.picker}>
          <Select
            id="venta-producto"
            name="producto"
            value={seleccion}
            placeholder="Elija un producto…"
            options={productos.map((producto) => ({
              value: producto.id,
              label: producto.nombre,
              hint: `${formatPesos(producto.precio)} · ${
                producto.stock === 0 ? "agotado" : `${formatNumber(producto.stock)} disp.`
              }`,
              disabled: producto.stock === 0,
            }))}
            onChange={setSeleccion}
          />
          <button type="button" className={buttonClass()} onClick={agregar} disabled={!seleccion}>
            Agregar
          </button>
        </div>
      </div>

      <div className={form.wide}>
        {lineas.length === 0 ? (
          <p className={styles.noLines}>Todavía no hay productos en esta venta.</p>
        ) : (
          <div className={table.wrap}>
            <table className={cx(table.table, styles.lineas)}>
              <thead>
                <tr>
                  <th scope="col">Producto</th>
                  <th scope="col" className={table.numeric}>
                    Precio
                  </th>
                  <th scope="col">Cantidad</th>
                  <th scope="col">Descuento</th>
                  <th scope="col" className={table.numeric}>
                    Subtotal
                  </th>
                  <th scope="col">
                    <span className="visually-hidden">Quitar</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {lineas.map((linea) => {
                  const producto = catalog.get(linea.productoId);
                  const error = lineError(linea);
                  const descError = discountError(linea);
                  const linePreview = preview(linea);
                  const inputId = `venta-cantidad-${linea.productoId}`;
                  const descId = `venta-descuento-${linea.productoId}`;
                  return (
                    <tr key={linea.productoId} className={styles.lineaNueva}>
                      <td data-label="Producto">
                        <div>
                          <span className={table.primary}>{producto?.nombre ?? "Producto eliminado"}</span>
                          {producto && (
                            <span className={table.secondary}>
                              {producto.codigo} · {formatNumber(producto.stock)} disp.
                            </span>
                          )}
                        </div>
                      </td>
                      <td data-label="Precio" className={cx(table.mono, table.numeric)}>
                        {producto ? formatPesos(producto.precio) : "—"}
                      </td>
                      <td data-label="Cantidad" className={styles.stacked}>
                        <div>
                          <label htmlFor={inputId} className="visually-hidden">
                            Cantidad de {producto?.nombre}
                          </label>
                          <div className={styles.cantidad}>
                            <NumberStepper
                              id={inputId}
                              name={inputId}
                              label={`cantidad de ${producto?.nombre ?? "producto"}`}
                              value={linea.cantidad}
                              onChange={(value) => setLinea(linea.productoId, { cantidad: value })}
                              min={1}
                              // The + button stops at the available stock.
                              max={producto?.stock}
                              aria-invalid={error ? true : undefined}
                              aria-describedby={error ? `${inputId}-error` : undefined}
                            />
                          </div>
                          {error && (
                            <p id={`${inputId}-error`} className={form.error}>
                              {error}
                            </p>
                          )}
                        </div>
                      </td>
                      <td data-label="Descuento" className={styles.stacked}>
                        <div>
                          <label htmlFor={descId} className="visually-hidden">
                            Descuento de {producto?.nombre} en porcentaje
                          </label>
                          <div className={cx(styles.descuento, styles.descuentoWrap)}>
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
                                setLinea(linea.productoId, { descuento: value }),
                              )}
                              aria-invalid={descError ? true : undefined}
                              aria-describedby={descError ? `${descId}-error` : undefined}
                            />
                            <span aria-hidden="true">%</span>
                          </div>
                          {descError && (
                            <p id={`${descId}-error`} className={form.error}>
                              {descError}
                            </p>
                          )}
                        </div>
                      </td>
                      <td data-label="Subtotal" className={table.numeric}>
                        <div className={styles.totalCell}>
                          <span className={table.mono}>{formatPesos(linePreview?.subtotal ?? 0)}</span>
                          {linePreview && linePreview.descuentoValor > 0 && (
                            <span className={cx(table.secondary, styles.ahorro)}>
                              − {formatPesos(linePreview.descuentoValor)}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className={table.actions}>
                        <button
                          type="button"
                          className={buttonClass({ variant: "danger", size: "small" })}
                          onClick={() => quitar(linea.productoId)}
                          aria-label={`Quitar ${producto?.nombre ?? "producto"}`}
                        >
                          Quitar
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <Totales totales={totales} totalShown={totalAnimado} />
      </div>

      <div className={cx(form.field, form.wide)}>
        <label htmlFor="venta-notas">Notas</label>
        <textarea
          id="venta-notas"
          name="notas"
          className={primitives.input}
          rows={2}
          maxLength={NOTAS_MAX}
          value={notas}
          onChange={(e) => setNotas(e.target.value)}
        />
        {errors.notas && <p className={form.error}>{errors.notas}</p>}
      </div>

      <div className={form.actions}>
        <button type="button" className={buttonClass()} onClick={onCancel}>
          Cancelar
        </button>
        <button
          type="submit"
          className={buttonClass({ variant: "primary" })}
          disabled={saving || lineas.length === 0 || hasLineErrors}
        >
          {saving ? "Registrando…" : `Registrar venta · ${formatPesos(totales.total)}`}
        </button>
      </div>
    </form>
  );
}
