import { useMemo, useState, type FormEvent } from "react";
import type { Cliente } from "../../clientes/domain/cliente.ts";
import { buttonClass } from "../../components/button.ts";
import { cx } from "../../components/cx.ts";
import form from "../../components/form.module.css";
import primitives from "../../components/primitives.module.css";
import table from "../../components/table.module.css";
import { NumberStepper } from "../../components/NumberStepper.tsx";
import type { Producto } from "../../productos/domain/producto.ts";
import { useCountUp } from "../../hooks/useCountUp.ts";
import { formatNumber, formatPesos } from "../../shared/format.ts";
import type { RegistrarResult } from "../application/ventaService.ts";
import {
  CONSUMIDOR_FINAL,
  NOTAS_MAX,
  validateCantidad,
  type VentaErrors,
  type VentaInput,
} from "../domain/venta.ts";
import styles from "./VentasPage.module.css";

type LineaDraft = { productoId: string; cantidad: string };

type VentaFormProps = {
  productos: readonly Producto[];
  clientes: readonly Cliente[];
  onSubmit: (input: VentaInput) => Promise<RegistrarResult>;
  onCancel: () => void;
};

const parseCantidad = (text: string) => (text.trim() === "" ? Number.NaN : Number(text));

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

  const subtotal = (linea: LineaDraft) => {
    const cantidad = parseCantidad(linea.cantidad);
    const producto = catalog.get(linea.productoId);
    return producto && Number.isInteger(cantidad) && cantidad > 0 ? producto.precio * cantidad : 0;
  };

  const total = lineas.reduce((sum, linea) => sum + subtotal(linea), 0);
  const totalAnimado = useCountUp(total, 450);
  const hasLineErrors = lineas.some((linea) => lineError(linea) !== undefined);

  const clearLineError = (productoId: string) =>
    setErrors(({ lineas: lineErrors, general: _general, ...rest }) => {
      if (!lineErrors) {
        return rest;
      }
      const { [productoId]: _cleared, ...others } = lineErrors;
      return Object.keys(others).length > 0 ? { ...rest, lineas: others } : rest;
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
        : [...current, { productoId: seleccion, cantidad: "1" }],
    );
    clearLineError(seleccion);
    setSeleccion("");
  };

  const setCantidad = (productoId: string, cantidad: string) => {
    setLineas((current) => current.map((l) => (l.productoId === productoId ? { ...l, cantidad } : l)));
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
      lineas: lineas.map((l) => ({ productoId: l.productoId, cantidad: parseCantidad(l.cantidad) })),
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
        <select
          id="venta-cliente"
          name="cliente"
          className={primitives.input}
          value={clienteId}
          onChange={(e) => {
            setClienteId(e.target.value);
            setErrors(({ cliente: _cleared, ...rest }) => rest);
          }}
          aria-invalid={errors.cliente ? true : undefined}
          aria-describedby={errors.cliente ? "venta-cliente-error" : undefined}
        >
          <option value="">{CONSUMIDOR_FINAL}</option>
          {clientes.map((cliente) => (
            <option key={cliente.id} value={cliente.id}>
              {cliente.nombre} · {cliente.tipoDocumento} {cliente.numeroDocumento}
            </option>
          ))}
        </select>
        {errors.cliente && (
          <p id="venta-cliente-error" className={form.error}>
            {errors.cliente}
          </p>
        )}
      </div>

      <div className={cx(form.field, form.wide)}>
        <label htmlFor="venta-producto">Agregar producto</label>
        <div className={styles.picker}>
          <select
            id="venta-producto"
            className={primitives.input}
            value={seleccion}
            onChange={(e) => setSeleccion(e.target.value)}
          >
            <option value="">Elija un producto…</option>
            {productos.map((producto) => (
              <option key={producto.id} value={producto.id} disabled={producto.stock === 0}>
                {producto.nombre} · {formatPesos(producto.precio)} ·{" "}
                {producto.stock === 0 ? "agotado" : `${formatNumber(producto.stock)} disp.`}
              </option>
            ))}
          </select>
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
            <table className={table.table}>
              <thead>
                <tr>
                  <th scope="col">Producto</th>
                  <th scope="col" className={table.numeric}>
                    Precio
                  </th>
                  <th scope="col">Cantidad</th>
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
                  const inputId = `venta-cantidad-${linea.productoId}`;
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
                      <td data-label="Cantidad">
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
                              onChange={(value) => setCantidad(linea.productoId, value)}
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
                      <td data-label="Subtotal" className={cx(table.mono, table.numeric)}>
                        {formatPesos(subtotal(linea))}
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
        <p className={styles.total} aria-live="polite">
          <span>Total</span>
          <strong>{formatPesos(totalAnimado)}</strong>
        </p>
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
          {saving ? "Registrando…" : `Registrar venta · ${formatPesos(total)}`}
        </button>
      </div>
    </form>
  );
}
