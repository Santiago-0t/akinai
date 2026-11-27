import type { Cliente } from "../../clientes/domain/cliente.ts";
import { formatDateTime, formatNumber, formatPesos } from "../../shared/format.ts";
import { numeroComprobante, type Venta } from "../domain/venta.ts";
import styles from "./Comprobante.module.css";

type ComprobanteProps = {
  venta: Venta;
  /** The client as it is now, for the document number; the sale keeps only the name. */
  cliente?: Cliente;
};

/**
 * Printable sale receipt (window.print, see the print rules in index.css). Prices
 * include IVA; the breakdown shows the base and IVA of each rate. Not a DIAN invoice.
 */
export function Comprobante({ venta, cliente }: ComprobanteProps) {
  const anulada = venta.estado === "anulada";
  const conDescuento = venta.descuentoTotal > 0;
  return (
    <article className={styles.comprobante} aria-label={`Comprobante de la venta ${venta.numero}`}>
      <header className={styles.header}>
        <div>
          <p className={styles.marca}>
            <span aria-hidden="true">商い</span> akinai
          </p>
          <p className={styles.muted}>Comprobante de venta</p>
        </div>
        <div className={styles.numero}>
          <p className={styles.muted}>N.º</p>
          <p>{numeroComprobante(venta.numero)}</p>
        </div>
      </header>

      {anulada && (
        <p className={styles.anulada}>
          Anulada el {formatDateTime(venta.anuladaEn!)} — sin validez
        </p>
      )}

      <dl className={styles.datos}>
        <div>
          <dt>Fecha</dt>
          <dd>{formatDateTime(venta.fecha)}</dd>
        </div>
        <div>
          <dt>Cliente</dt>
          <dd>
            {venta.clienteNombre}
            {cliente && (
              <span className={styles.muted}>
                {" "}
                · {cliente.tipoDocumento} {cliente.numeroDocumento}
              </span>
            )}
          </dd>
        </div>
      </dl>

      <table className={styles.lineas}>
        <thead>
          <tr>
            <th scope="col">Cant.</th>
            <th scope="col">Descripción</th>
            <th scope="col" className={styles.num}>
              Precio
            </th>
            {conDescuento && (
              <th scope="col" className={styles.num}>
                Desc.
              </th>
            )}
            <th scope="col" className={styles.num}>
              Total
            </th>
          </tr>
        </thead>
        <tbody>
          {venta.lineas.map((linea) => (
            <tr key={linea.productoId}>
              <td>
                {formatNumber(linea.cantidad)} {linea.unidad}
              </td>
              <td>
                {linea.nombre}
                <span className={styles.codigo}>{linea.codigo}</span>
              </td>
              <td className={styles.num}>{formatPesos(linea.precioUnitario)}</td>
              {conDescuento && (
                <td className={styles.num}>{linea.descuento > 0 ? `${linea.descuento} %` : "—"}</td>
              )}
              <td className={styles.num}>{formatPesos(linea.subtotal)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <dl className={styles.totales}>
        {conDescuento && (
          <>
            <div>
              <dt>Subtotal</dt>
              <dd>{formatPesos(venta.subtotal)}</dd>
            </div>
            <div>
              <dt>Descuentos</dt>
              <dd>− {formatPesos(venta.descuentoTotal)}</dd>
            </div>
          </>
        )}
        <div className={styles.total}>
          <dt>Total</dt>
          <dd>{formatPesos(venta.total)}</dd>
        </div>
      </dl>

      {venta.impuestos && venta.impuestos.length > 0 && (
        <table className={styles.iva}>
          <caption>Discriminación del IVA incluido</caption>
          <thead>
            <tr>
              <th scope="col">Tarifa</th>
              <th scope="col" className={styles.num}>
                Base
              </th>
              <th scope="col" className={styles.num}>
                IVA
              </th>
            </tr>
          </thead>
          <tbody>
            {venta.impuestos.map((desglose) => (
              <tr key={desglose.tarifa}>
                <td>{desglose.tarifa === 0 ? "Exento" : `${desglose.tarifa} %`}</td>
                <td className={styles.num}>{formatPesos(desglose.base)}</td>
                <td className={styles.num}>{formatPesos(desglose.iva)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {venta.notas && <p className={styles.notas}>{venta.notas}</p>}

      <footer className={styles.footer}>
        <p>Precios con IVA incluido.</p>
        <p>Este comprobante no es una factura electrónica de venta.</p>
      </footer>
    </article>
  );
}
