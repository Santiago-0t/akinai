import type { CSSProperties } from "react";
import { Link } from "react-router";
import { buttonClass } from "../components/button.ts";
import { cx } from "../components/cx.ts";
import { KpiCard } from "../components/KpiCard.tsx";
import { stagger } from "../components/motion.ts";
import primitives from "../components/primitives.module.css";
import { SakuraPetals } from "../components/SakuraPetals.tsx";
import { MODULES, type Accent } from "../modules.ts";
import styles from "./Home.module.css";

type Kpi = { label: string; value: number; prefix?: string; trend: string; accent: Accent };

// Sample figures until the sales and inventory modules persist real data.
const KPIS: readonly Kpi[] = [
  { label: "Ventas del mes", value: 12480000, prefix: "$ ", trend: "+8 % vs. mes anterior", accent: "green" },
  { label: "Pedidos", value: 146, trend: "23 esta semana", accent: "blue" },
  { label: "Clientes activos", value: 58, trend: "4 nuevos", accent: "magenta" },
  { label: "Stock bajo", value: 7, trend: "productos por reponer", accent: "yellow" },
];

const ACTIVITY = [
  { time: "09:42", text: "Venta #1046 a Ferretería El Roble", amount: "$ 384.000" },
  { time: "09:15", text: "Nuevo cliente: Panadería La Espiga", amount: "" },
  { time: "08:58", text: "Entrada de 40 u. de «Cuaderno A5»", amount: "" },
  { time: "08:30", text: "Venta #1045 a Café Altamira", amount: "$ 126.500" },
] as const;

// Entrance order: hero (0-3), KPIs (4-8), modules and activity (9+).
const KPI_START = 4;
const LOWER_START = KPI_START + KPIS.length + 1;

function Home() {
  return (
    <div className={styles.home}>
      <section className={styles.hero}>
        <SakuraPetals />
        <p className={cx(primitives.eyebrow, "reveal")} style={stagger(0)}>
          Fase 1 · vista previa
        </p>
        <h1 className={cx(styles.title, "reveal")} style={stagger(1)}>
          Tu negocio, <span className={styles.accent}>en orden.</span>
        </h1>
        <p className={cx(styles.lead, "reveal")} style={stagger(2)}>
          <strong>akinai</strong> (商い, «comercio») reúne clientes, productos y ventas en un solo
          lugar, sin hojas de cálculo sueltas.
        </p>
        <div className={cx(styles.actions, "reveal")} style={stagger(3)}>
          <Link to="/ventas?nueva=1" className={buttonClass({ variant: "primary" })}>
            Registrar venta
          </Link>
          <Link to="/productos" className={buttonClass()}>
            Ver productos
          </Link>
        </div>
      </section>

      <section aria-labelledby="kpi-title">
        <div className={cx(primitives.sectionHead, "reveal")} style={stagger(KPI_START)}>
          <h2 id="kpi-title">Resumen</h2>
          <span className={primitives.tag}>Datos de ejemplo</span>
        </div>
        <div className={styles.kpis}>
          {KPIS.map((kpi, index) => (
            <KpiCard key={kpi.label} {...kpi} order={KPI_START + 1 + index} />
          ))}
        </div>
      </section>

      <div className={styles.split}>
        <section aria-labelledby="modules-title">
          <div className={cx(primitives.sectionHead, "reveal")} style={stagger(LOWER_START)}>
            <h2 id="modules-title">Módulos</h2>
          </div>
          <div className={styles.modules}>
            {MODULES.map((module, index) => (
              <Link
                key={module.path}
                to={module.path}
                className={cx(styles.module, "reveal")}
                data-accent={module.accent}
                style={stagger(LOWER_START + 1 + index)}
              >
                <span className={styles.moduleKanji} aria-hidden="true">
                  {module.kanji}
                </span>
                <span className={styles.moduleBody}>
                  <span className={styles.moduleTitle}>{module.label}</span>
                  <span className={styles.moduleText}>{module.description}</span>
                </span>
                <span className={styles.moduleArrow} aria-hidden="true">
                  →
                </span>
              </Link>
            ))}
          </div>
        </section>

        <section aria-labelledby="activity-title">
          <div className={cx(primitives.sectionHead, "reveal")} style={stagger(LOWER_START)}>
            <h2 id="activity-title">Actividad de hoy</h2>
          </div>
          <ol
            className={cx(styles.activity, "reveal")}
            style={stagger(LOWER_START + 1)}
          >
            {ACTIVITY.map((item, index) => (
              <li
                key={item.time}
                className={styles.activityItem}
                style={{ "--row": index } as CSSProperties}
              >
                <time className={styles.activityTime}>{item.time}</time>
                <span>{item.text}</span>
                {item.amount && <span className={styles.activityAmount}>{item.amount}</span>}
              </li>
            ))}
          </ol>
        </section>
      </div>
    </div>
  );
}

export default Home;
