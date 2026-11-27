import { useCallback, useEffect, useState, type FormEvent } from "react";
import { buttonClass } from "../../components/button.ts";
import { cx } from "../../components/cx.ts";
import form from "../../components/form.module.css";
import { NumberStepper } from "../../components/NumberStepper.tsx";
import primitives from "../../components/primitives.module.css";
import table from "../../components/table.module.css";
import { estadoStock, type Producto } from "../../productos/domain/producto.ts";
import { formatDateTime, formatNumber, formatPesos } from "../../shared/format.ts";
import type { InventarioService } from "../application/inventarioService.ts";
import { MOTIVO_MAX, describirMovimiento, type Movimiento } from "../domain/movimiento.ts";
import styles from "./InventarioPanel.module.css";

type Modo = "entrada" | "ajuste";

type InventarioPanelProps = {
  producto: Producto;
  service: InventarioService;
  /** Called after a movement changes the product's stock. */
  onChange: () => Promise<void> | void;
  onClose: () => void;
};

type Errors = { cantidad?: string; motivo?: string; general?: string };

const signed = (cantidad: number) => (cantidad > 0 ? `+${formatNumber(cantidad)}` : `− ${formatNumber(-cantidad)}`);

/**
 * A product's stock, the two manual movements (an entry adds units; an adjustment sets
 * the counted stock) and its movement history, newest first.
 */
export function InventarioPanel({ producto, service, onChange, onClose }: InventarioPanelProps) {
  const [historial, setHistorial] = useState<Movimiento[]>([]);
  const [modo, setModo] = useState<Modo>("entrada");
  const [cantidad, setCantidad] = useState("");
  const [motivo, setMotivo] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    setHistorial(await service.historial(producto.id));
  }, [service, producto.id]);

  useEffect(() => {
    void load();
  }, [load]);

  const cambiarModo = (next: Modo) => {
    setModo(next);
    // An adjustment starts from the current stock, so the user edits it to the count.
    setCantidad(next === "ajuste" ? String(producto.stock) : "");
    setErrors({});
    setNotice("");
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    const result =
      modo === "entrada"
        ? await service.registrarEntrada(producto.id, { cantidad, motivo })
        : await service.ajustarStock(producto.id, { stock: cantidad || "0", motivo });
    setSaving(false);
    if (!result.ok) {
      // An adjustment reports its field as "stock"; here both share the quantity field.
      const found: Errors & { stock?: string } = result.errors;
      setErrors({ cantidad: found.cantidad ?? found.stock, motivo: found.motivo, general: found.general });
      return;
    }
    const { movimiento } = result;
    setNotice(
      modo === "entrada"
        ? `Se registró la entrada de ${formatNumber(movimiento.cantidad)} ${movimiento.unidad}.`
        : `Stock ajustado de ${formatNumber(movimiento.stockAnterior)} a ${formatNumber(movimiento.stockNuevo)} ${movimiento.unidad}.`,
    );
    setCantidad(modo === "ajuste" ? String(movimiento.stockNuevo) : "");
    setMotivo("");
    setErrors({});
    await Promise.all([load(), onChange()]);
  };

  const estado = estadoStock(producto);
  const cantidadId = `inventario-${modo}-cantidad`;

  return (
    <div className={styles.panel}>
      <div className={styles.resumen}>
        <div>
          <p className={styles.label}>Stock actual</p>
          <p className={styles.stock}>
            {formatNumber(producto.stock)} <span>{producto.unidad}</span>
          </p>
          <p className={styles.costo}>
            {producto.costo > 0
              ? `Costo promedio ${formatPesos(producto.costo)} c/u`
              : "Sin costo: se calcula con la primera compra"}
          </p>
        </div>
        {estado !== "ok" && (
          <span className={primitives.badge} data-tone={estado === "agotado" ? "danger" : "warning"}>
            {estado === "agotado" ? "Agotado" : `Stock bajo (mínimo ${formatNumber(producto.stockMinimo)})`}
          </span>
        )}
      </div>

      <div className={styles.modos} role="group" aria-label="Tipo de movimiento">
        {(["entrada", "ajuste"] as const).map((option) => (
          <button
            key={option}
            type="button"
            className={styles.modo}
            aria-pressed={modo === option}
            onClick={() => cambiarModo(option)}
          >
            {option === "entrada" ? "Registrar entrada" : "Ajustar stock"}
          </button>
        ))}
      </div>

      <form className={cx(form.form, styles.form)} noValidate onSubmit={handleSubmit}>
        {errors.general && (
          <p className={form.alert} role="alert">
            {errors.general}
          </p>
        )}
        <div className={form.field}>
          <label htmlFor={cantidadId}>{modo === "entrada" ? "Cantidad que entra" : "Stock contado"}</label>
          <NumberStepper
            id={cantidadId}
            name="cantidad"
            label={modo === "entrada" ? "cantidad que entra" : "stock contado"}
            value={cantidad}
            onChange={(value) => {
              setCantidad(value);
              setErrors(({ cantidad: _cleared, ...rest }) => rest);
            }}
            min={modo === "entrada" ? 1 : 0}
            aria-invalid={errors.cantidad ? true : undefined}
            aria-describedby={errors.cantidad ? `${cantidadId}-error` : undefined}
          />
          {errors.cantidad && (
            <p id={`${cantidadId}-error`} className={form.error}>
              {errors.cantidad}
            </p>
          )}
        </div>
        <div className={form.field}>
          <label htmlFor="inventario-motivo">Motivo</label>
          <input
            id="inventario-motivo"
            name="motivo"
            className={primitives.input}
            autoComplete="off"
            maxLength={MOTIVO_MAX}
            placeholder={modo === "entrada" ? "Compra a proveedor, devolución…" : "Conteo físico, mercancía dañada…"}
            value={motivo}
            onChange={(e) => {
              setMotivo(e.target.value);
              setErrors(({ motivo: _cleared, ...rest }) => rest);
            }}
            aria-invalid={errors.motivo ? true : undefined}
            aria-describedby={errors.motivo ? "inventario-motivo-error" : undefined}
          />
          {errors.motivo && (
            <p id="inventario-motivo-error" className={form.error}>
              {errors.motivo}
            </p>
          )}
        </div>
        <div className={form.actions}>
          <p className={styles.notice} role="status" aria-live="polite">
            {notice}
          </p>
          <button type="submit" className={buttonClass({ variant: "primary" })} disabled={saving}>
            {saving ? "Guardando…" : modo === "entrada" ? "Registrar entrada" : "Ajustar stock"}
          </button>
        </div>
      </form>

      <section aria-labelledby="inventario-historial">
        <h3 id="inventario-historial" className={styles.subtitle}>
          Movimientos
        </h3>
        {historial.length === 0 ? (
          <p className={styles.empty}>Todavía no hay movimientos registrados.</p>
        ) : (
          <div className={cx(table.wrap, styles.historial)}>
            <table className={table.table}>
              <thead>
                <tr>
                  <th scope="col">Fecha</th>
                  <th scope="col">Movimiento</th>
                  <th scope="col" className={table.numeric}>
                    Cantidad
                  </th>
                  <th scope="col" className={table.numeric}>
                    Stock
                  </th>
                </tr>
              </thead>
              <tbody>
                {historial.map((movimiento) => (
                  <tr key={movimiento.id}>
                    <td data-label="Fecha">
                      <span className={styles.fecha}>{formatDateTime(movimiento.fecha)}</span>
                    </td>
                    <td data-label="Movimiento">{describirMovimiento(movimiento)}</td>
                    <td
                      data-label="Cantidad"
                      className={cx(table.mono, table.numeric, movimiento.cantidad > 0 ? styles.sube : styles.baja)}
                    >
                      {signed(movimiento.cantidad)}
                    </td>
                    <td data-label="Stock" className={cx(table.mono, table.numeric)}>
                      {formatNumber(movimiento.stockNuevo)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <div className={primitives.actions}>
        <button type="button" className={buttonClass()} onClick={onClose}>
          Cerrar
        </button>
      </div>
    </div>
  );
}
