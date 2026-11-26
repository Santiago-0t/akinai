import type { CSSProperties } from "react";
import { Link } from "react-router";
import { KpiCard } from "../components/KpiCard.tsx";
import { SakuraPetals } from "../components/SakuraPetals.tsx";
import { stagger } from "../components/motion.ts";
import { MODULES, type Accent } from "../modules.ts";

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
    <div className="home">
      <section className="hero">
        <SakuraPetals />
        <p className="eyebrow reveal" style={stagger(0)}>
          Fase 1 · vista previa
        </p>
        <h1 className="hero__title reveal" style={stagger(1)}>
          Tu negocio, <span className="hero__accent">en orden.</span>
        </h1>
        <p className="hero__lead reveal" style={stagger(2)}>
          <strong>akinai</strong> (商い, «comercio») reúne clientes, productos y ventas en un solo
          lugar, sin hojas de cálculo sueltas.
        </p>
        <div className="hero__actions reveal" style={stagger(3)}>
          <Link to="/ventas" className="button button--primary">
            Registrar venta
          </Link>
          <Link to="/productos" className="button">
            Ver productos
          </Link>
        </div>
      </section>

      <section aria-labelledby="kpi-title">
        <div className="section-head reveal" style={stagger(KPI_START)}>
          <h2 id="kpi-title">Resumen</h2>
          <span className="tag">Datos de ejemplo</span>
        </div>
        <div className="kpis">
          {KPIS.map((kpi, index) => (
            <KpiCard key={kpi.label} {...kpi} order={KPI_START + 1 + index} />
          ))}
        </div>
      </section>

      <div className="split">
        <section aria-labelledby="modules-title">
          <div className="section-head reveal" style={stagger(LOWER_START)}>
            <h2 id="modules-title">Módulos</h2>
          </div>
          <div className="modules">
            {MODULES.map((module, index) => (
              <Link
                key={module.path}
                to={module.path}
                className="card module reveal"
                data-accent={module.accent}
                style={stagger(LOWER_START + 1 + index)}
              >
                <span className="module__kanji" aria-hidden="true">
                  {module.kanji}
                </span>
                <span className="module__body">
                  <span className="module__title">{module.label}</span>
                  <span className="module__text">{module.description}</span>
                </span>
                <span className="module__arrow" aria-hidden="true">
                  →
                </span>
              </Link>
            ))}
          </div>
        </section>

        <section aria-labelledby="activity-title">
          <div className="section-head reveal" style={stagger(LOWER_START)}>
            <h2 id="activity-title">Actividad de hoy</h2>
          </div>
          <ol className="card activity reveal" style={stagger(LOWER_START + 1)}>
            {ACTIVITY.map((item, index) => (
              <li
                key={item.time}
                className="activity__item"
                style={{ "--row": index } as CSSProperties}
              >
                <time className="activity__time">{item.time}</time>
                <span className="activity__text">{item.text}</span>
                {item.amount && <span className="activity__amount">{item.amount}</span>}
              </li>
            ))}
          </ol>
        </section>
      </div>
    </div>
  );
}

export default Home;
