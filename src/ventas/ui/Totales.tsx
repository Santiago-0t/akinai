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
  /** One "IVA incluido" line that unfolds into the per-rate breakdown (tight spaces). */
  ivaPlegable?: boolean;
};

const tarifaLabel = (tarifa: number) => (tarifa === 0 ? "Exento de IVA" : `IVA incluido ${tarifa} %`);

/**
 * Subtotal and discounts (only when there are discounts), the total, and the IVA
 * the total already includes, per rate. Sales saved before IVA show only their total.
 */
export function Totales({
  totales,
  totalShown = totales.total,
  tachado = false,
  ivaPlegable = false,
}: TotalesProps) {
  const impuestos = totales.impuestos?.filter((desglose) => desglose.base > 0 || desglose.iva > 0) ?? [];
  const ivaTotal = impuestos.reduce((sum, desglose) => sum + desglose.iva, 0);
  const desglose = impuestos.map((item) => (
    <div key={item.tarifa} className={styles.ivaRow}>
      <dt>{tarifaLabel(item.tarifa)}</dt>
      <dd>
        {item.tarifa === 0 ? formatPesos(item.base) : `${formatPesos(item.iva)} · base ${formatPesos(item.base)}`}
      </dd>
    </div>
  ));
  return (
    <dl className={cx(styles.totales, ivaPlegable && styles.compacto)} aria-live="polite">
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
      {ivaPlegable && impuestos.length > 0 ? (
        <details className={styles.ivaPlegable}>
          <summary>
            IVA incluido <span>{formatPesos(ivaTotal)}</span>
          </summary>
          {desglose}
        </details>
      ) : (
        desglose
      )}
    </dl>
  );
}
