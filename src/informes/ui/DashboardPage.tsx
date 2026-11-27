import { useEffect, useMemo, useState } from "react";
import { compraService } from "../../compras/composition.ts";
import type { Compra } from "../../compras/domain/compra.ts";
import { cx } from "../../components/cx.ts";
import { KpiCard } from "../../components/KpiCard.tsx";
import { stagger } from "../../components/motion.ts";
import page from "../../components/page.module.css";
import primitives from "../../components/primitives.module.css";
import table from "../../components/table.module.css";
import { formatNumber, formatPesos } from "../../shared/format.ts";
import { ventaService } from "../../ventas/composition.ts";
import type { Venta } from "../../ventas/domain/venta.ts";
import {
  claveDia,
  comprasDelPeriodo,
  porCliente,
  porProducto,
  rangoPeriodo,
  resumenPeriodo,
  ventasDelPeriodo,
  ventasPorDia,
  type Periodo,
} from "../application/informes.ts";
import { VentasPorDia } from "./VentasPorDia.tsx";
import styles from "./DashboardPage.module.css";

const PRESETS = [
  { tipo: "hoy", label: "Hoy" },
  { tipo: "semana", label: "Esta semana" },
  { tipo: "mes", label: "Este mes" },
  { tipo: "mes-anterior", label: "Mes anterior" },
  { tipo: "rango", label: "Personalizado" },
] as const;

const fechaLarga = new Intl.DateTimeFormat("es-CO", { day: "numeric", month: "long", year: "numeric" });
const pct = (valor: number | null) => (valor === null ? "—" : `${valor.toLocaleString("es-CO")}\u00a0%`);
/** "$ 21.910" that never breaks between the sign and the number. */
const pesos = (valor: number) => formatPesos(valor).replace(" ", "\u00a0");

/**
 * Dashboard: the business at a glance for a period: sales, profit, IVA collected and purchases; sales per day,
 * IVA per rate (for the tax return), and sales per product and per client.
 */
export function DashboardPage() {
  const [ventas, setVentas] = useState<Venta[]>([]);
  const [compras, setCompras] = useState<Compra[]>([]);
  const [loading, setLoading] = useState(true);
  const hoy = claveDia(new Date());
  const [periodo, setPeriodo] = useState<Periodo>({ tipo: "mes" });
  const [desde, setDesde] = useState(hoy.slice(0, 8) + "01");
  const [hasta, setHasta] = useState(hoy);

  useEffect(() => {
    void Promise.all([ventaService.list(), compraService.list()]).then(([v, c]) => {
      setVentas(v);
      setCompras(c);
      setLoading(false);
    });
  }, []);

  const efectivo: Periodo = periodo.tipo === "rango" ? { tipo: "rango", desde, hasta } : periodo;
  const rango = useMemo(() => rangoPeriodo(efectivo), [JSON.stringify(efectivo)]); // eslint-disable-line react-hooks/exhaustive-deps
  const delPeriodo = useMemo(() => ventasDelPeriodo(ventas, rango), [ventas, rango]);
  const resumen = useMemo(() => resumenPeriodo(delPeriodo), [delPeriodo]);
  const productos = useMemo(() => porProducto(delPeriodo), [delPeriodo]);
  const clientes = useMemo(() => porCliente(delPeriodo), [delPeriodo]);
  const dias = useMemo(() => ventasPorDia(delPeriodo, rango), [delPeriodo, rango]);
  const comprado = useMemo(() => comprasDelPeriodo(compras, rango), [compras, rango]);

  const ultimoDia = new Date(rango.hasta.getFullYear(), rango.hasta.getMonth(), rango.hasta.getDate() - 1);
  const describePeriodo =
    claveDia(rango.desde) === claveDia(ultimoDia)
      ? fechaLarga.format(rango.desde)
      : `Del ${fechaLarga.format(rango.desde)} al ${fechaLarga.format(ultimoDia)}`;

  return (
    <div className={page.page}>
      <header className={cx(page.header, "reveal")} style={stagger(0)}>
        <div>
          <p className={primitives.eyebrow}>
            <span aria-hidden="true">帳</span> Módulo
          </p>
          <h1 className={page.title}>Dashboard</h1>
          <p className={page.lead}>{describePeriodo}.</p>
        </div>
      </header>

      <div className={cx(styles.filtros, "reveal")} style={stagger(1)}>
        <div className={styles.presets} role="group" aria-label="Periodo">
          {PRESETS.map((preset) => (
            <button
              key={preset.tipo}
              type="button"
              className={styles.preset}
              aria-pressed={periodo.tipo === preset.tipo}
              onClick={() =>
                setPeriodo(preset.tipo === "rango" ? { tipo: "rango", desde, hasta } : { tipo: preset.tipo })
              }
            >
              {preset.label}
            </button>
          ))}
        </div>
        {periodo.tipo === "rango" && (
          <div className={styles.rango}>
            <label htmlFor="informe-desde">Desde</label>
            <input
              id="informe-desde"
              type="date"
              className={primitives.input}
              value={desde}
              max={hoy}
              onChange={(e) => e.target.value && setDesde(e.target.value)}
            />
            <label htmlFor="informe-hasta">hasta</label>
            <input
              id="informe-hasta"
              type="date"
              className={primitives.input}
              value={hasta}
              max={hoy}
              onChange={(e) => e.target.value && setHasta(e.target.value)}
            />
          </div>
        )}
      </div>

      {!loading && (
        <>
          <section className={styles.kpis} aria-label="Resumen del periodo">
            <KpiCard
              label="Ventas"
              value={resumen.total}
              prefix="$ "
              trend={
                resumen.ventas === 0
                  ? "Sin ventas en el periodo"
                  : `${formatNumber(resumen.ventas)} ${resumen.ventas === 1 ? "venta" : "ventas"} · ticket promedio ${pesos(resumen.ticketPromedio)}`
              }
              accent="magenta"
              order={2}
            />
            <KpiCard
              label="Utilidad"
              value={resumen.utilidad}
              prefix="$ "
              trend={resumen.margen === null ? "Sin costos registrados" : `Margen ${pct(resumen.margen)}`}
              accent="green"
              order={3}
            />
            <KpiCard
              label="IVA generado"
              value={resumen.ivaTotal}
              prefix="$ "
              trend="Incluido en las ventas"
              accent="yellow"
              order={4}
            />
            <KpiCard
              label="Compras"
              value={comprado.total}
              prefix="$ "
              trend={`${formatNumber(comprado.compras)} ${comprado.compras === 1 ? "compra" : "compras"}`}
              accent="cyan"
              order={5}
            />
          </section>

          {resumen.ventas === 0 ? (
            <p className={cx(page.empty, page.emptyCompact)}>No hay ventas registradas en este periodo.</p>
          ) : (
            <>
              <VentasPorDia dias={dias} />

              <section className={styles.seccion} aria-labelledby="informe-iva">
                <h2 id="informe-iva" className={styles.subtitulo}>
                  IVA por tarifa
                </h2>
                <div className={table.wrap}>
                  <table className={table.table}>
                    <thead>
                      <tr>
                        <th scope="col">Tarifa</th>
                        <th scope="col" className={table.numeric}>Base gravable</th>
                        <th scope="col" className={table.numeric}>IVA</th>
                        <th scope="col" className={table.numeric}>Total vendido</th>
                      </tr>
                    </thead>
                    <tbody>
                      {resumen.iva.map((d) => (
                        <tr key={d.tarifa}>
                          <td data-label="Tarifa">{d.tarifa === 0 ? "Exento" : `${d.tarifa} %`}</td>
                          <td data-label="Base gravable" className={cx(table.mono, table.numeric)}>{formatPesos(d.base)}</td>
                          <td data-label="IVA" className={cx(table.mono, table.numeric)}>{formatPesos(d.iva)}</td>
                          <td data-label="Total vendido" className={cx(table.mono, table.numeric)}>{formatPesos(d.base + d.iva)}</td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr>
                        <th scope="row">Total</th>
                        <td data-label="Base gravable" className={cx(table.mono, table.numeric)}>
                          {formatPesos(resumen.iva.reduce((s, d) => s + d.base, 0))}
                        </td>
                        <td data-label="IVA" className={cx(table.mono, table.numeric)}>{formatPesos(resumen.ivaTotal)}</td>
                        <td data-label="Total vendido" className={cx(table.mono, table.numeric)}>
                          {formatPesos(resumen.iva.reduce((s, d) => s + d.base + d.iva, 0))}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
                {resumen.sinDesglose > 0 && (
                  <p className={styles.nota}>
                    Además, {formatPesos(resumen.sinDesglose)} en ventas registradas antes de las tarifas de IVA, sin
                    desglose.
                  </p>
                )}
              </section>

              <div className={styles.dosColumnas}>
                <section className={styles.seccion} aria-labelledby="informe-productos">
                  <h2 id="informe-productos" className={styles.subtitulo}>
                    Ventas por producto
                  </h2>
                  <div className={table.wrap}>
                    <table className={table.table}>
                      <thead>
                        <tr>
                          <th scope="col">Producto</th>
                          <th scope="col" className={table.numeric}>Unidades</th>
                          <th scope="col" className={table.numeric}>Total</th>
                          <th scope="col" className={table.numeric}>Margen</th>
                        </tr>
                      </thead>
                      <tbody>
                        {productos.map((p) => (
                          <tr key={p.productoId}>
                            <td data-label="Producto">
                              <div>
                                <span className={table.primary}>{p.nombre}</span>
                                <span className={table.secondary}>{p.codigo}</span>
                              </div>
                            </td>
                            <td data-label="Unidades" className={cx(table.mono, table.numeric)}>
                              {formatNumber(p.unidades)} {p.unidad}
                            </td>
                            <td data-label="Total" className={cx(table.mono, table.numeric)}>{formatPesos(p.total)}</td>
                            <td data-label="Margen" className={cx(table.mono, table.numeric)}>
                              <span title={p.utilidad === null ? "Vendido sin costo registrado" : `Utilidad ${formatPesos(p.utilidad)}`}>
                                {pct(p.margen)}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>

                <section className={styles.seccion} aria-labelledby="informe-clientes">
                  <h2 id="informe-clientes" className={styles.subtitulo}>
                    Ventas por cliente
                  </h2>
                  <div className={table.wrap}>
                    <table className={table.table}>
                      <thead>
                        <tr>
                          <th scope="col">Cliente</th>
                          <th scope="col" className={table.numeric}>Ventas</th>
                          <th scope="col" className={table.numeric}>Total</th>
                        </tr>
                      </thead>
                      <tbody>
                        {clientes.map((c) => (
                          <tr key={c.clienteId ?? "consumidor-final"}>
                            <td data-label="Cliente">{c.nombre}</td>
                            <td data-label="Ventas" className={cx(table.mono, table.numeric)}>{formatNumber(c.ventas)}</td>
                            <td data-label="Total" className={cx(table.mono, table.numeric)}>{formatPesos(c.total)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
