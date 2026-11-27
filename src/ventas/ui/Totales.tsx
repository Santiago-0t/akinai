import { cx } from "../../components/cx.ts";
import { formatPesos } from "../../shared/format.ts";
import type { DesgloseIva, TotalesVenta } from "../domain/venta.ts";
import styles from "./VentasPage.module.css";

type TotalesProps = {
  totales: Omit<TotalesVenta, "impuestos"> & { impuestos: readonly DesgloseIva[] | null };
  /** Shown instead of the total, e.g. a counting-up animation of it. */
  totalShown?: number;
  /** Strikes the total through (cancelled sale). */
  tachado?: boolean;
};

const tarifaLabel = (tarifa: number) => (tarifa === 0 ? "Exento de IVA" : `IVA incluido ${tarifa} %`);

/**
 * Subtotal and discounts (only when there are discounts), the total, and the IVA
 * the total already includes, per rate. Sales saved before IVA show only their total.
 */
export function Totales({ totales, totalShown = totales.total, tachado = false }: TotalesProps) {
  const impuestos = totales.impuestos?.filter((desglose) => desglose.base > 0 || desglose.iva > 0) ?? [];
  return (
    <dl className={styles.totales} aria-live="polite">
      {totales.descuentoTotal > 0 && (
        <>
          <div>
            <dt>Subtotal</dt>
            <dd>{formatPesos(totales.subtotal)}</dd>
          </div>
          <div>
            <dt>Descuento</dt>
            <dd>− {formatPesos(totales.descuentoTotal)}</dd>
          </div>
        </>
      )}
      <div className={styles.totalRow}>
        <dt>Total</dt>
        <dd className={cx(tachado && styles.tachado)}>{formatPesos(totalShown)}</dd>
      </div>
      {impuestos.map((desglose) => (
        <div key={desglose.tarifa} className={styles.ivaRow}>
          <dt>{tarifaLabel(desglose.tarifa)}</dt>
          <dd>
            {desglose.tarifa === 0
              ? formatPesos(desglose.base)
              : `${formatPesos(desglose.iva)} · base ${formatPesos(desglose.base)}`}
          </dd>
        </div>
      ))}
    </dl>
  );
}
