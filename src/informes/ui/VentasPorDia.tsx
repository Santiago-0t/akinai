import { useState, type CSSProperties } from "react";
import { formatPesos } from "../../shared/format.ts";
import styles from "./DashboardPage.module.css";

const diaCorto = new Intl.DateTimeFormat("es-CO", { day: "numeric", month: "short" });
const diaLargo = new Intl.DateTimeFormat("es-CO", { weekday: "long", day: "numeric", month: "long" });
const fecha = (clave: string) => {
  const [y, m, d] = clave.split("-").map(Number);
  return new Date(y, m - 1, d);
};

/**
 * Sales per day as a single-series bar chart (one hue, no legend: the title names it).
 * Hovering or focusing a bar shows its day and amount; a hidden table reads the same
 * data to screen readers.
 */
export function VentasPorDia({ dias }: { dias: { dia: string; total: number }[] }) {
  const [activo, setActivo] = useState<number | null>(null);
  const maximo = Math.max(...dias.map((d) => d.total), 1);
  // Label every day when few, otherwise about seven evenly spaced ticks.
  const paso = Math.max(1, Math.ceil(dias.length / 7));

  return (
    <section className={styles.seccion} aria-labelledby="informe-por-dia">
      <h2 id="informe-por-dia" className={styles.subtitulo}>
        Ventas por día
      </h2>
      <div className={styles.grafico}>
        <span className={styles.escala} aria-hidden="true">
          {formatPesos(maximo)}
        </span>
        <div className={styles.barras} aria-hidden="true" onMouseLeave={() => setActivo(null)}>
          {dias.map((d, i) => (
            <div
              key={d.dia}
              className={styles.columna}
              onMouseEnter={() => setActivo(i)}
              data-activo={activo === i || undefined}
              style={{ "--alto": `${(d.total / maximo) * 100}%` } as CSSProperties}
            >
              <div className={styles.barra} style={{ height: d.total > 0 ? "max(var(--alto), 3px)" : "0" }} />
              {activo === i && (
                <div className={styles.tooltip} data-lado={i > dias.length / 2 ? "izq" : "der"}>
                  <span>{diaLargo.format(fecha(d.dia))}</span>
                  <strong>{formatPesos(d.total)}</strong>
                </div>
              )}
              {(i % paso === 0 || dias.length <= 7) && <span className={styles.eje}>{diaCorto.format(fecha(d.dia))}</span>}
            </div>
          ))}
        </div>
        <table className="visually-hidden">
          <caption>Ventas por día</caption>
          <thead>
            <tr>
              <th scope="col">Día</th>
              <th scope="col">Total</th>
            </tr>
          </thead>
          <tbody>
            {dias.map((d) => (
              <tr key={d.dia}>
                <td>{diaLargo.format(fecha(d.dia))}</td>
                <td>{formatPesos(d.total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
