import { Link } from "react-router";
import { MODULES, type Accent } from "../modules.ts";

type Kpi = { label: string; value: string; trend: string; accent: Accent };

// Sample figures until the sales and inventory modules persist real data.
const KPIS: readonly Kpi[] = [
  { label: "Ventas del mes", value: "$ 12.480.000", trend: "+8 % vs. mes anterior", accent: "green" },
  { label: "Pedidos", value: "146", trend: "23 esta semana", accent: "blue" },
  { label: "Clientes activos", value: "58", trend: "4 nuevos", accent: "magenta" },
  { label: "Stock bajo", value: "7", trend: "productos por reponer", accent: "yellow" },
];

const ACTIVITY = [
  { time: "09:42", text: "Venta #1046 a Ferretería El Roble", amount: "$ 384.000" },
  { time: "09:15", text: "Nuevo cliente: Panadería La Espiga", amount: "" },
  { time: "08:58", text: "Entrada de 40 u. de «Cuaderno A5»", amount: "" },
  { time: "08:30", text: "Venta #1045 a Café Altamira", amount: "$ 126.500" },
] as const;

function Home() {
  return (
    <div className="home">
      <section className="hero">
        <p className="eyebrow">Fase 1 · vista previa</p>
        <h1 className="hero__title">Tu negocio, en orden.</h1>
        <p className="hero__lead">
          <strong>akinai</strong> (商い, «comercio») reúne clientes, productos y ventas en un solo
          lugar, sin hojas de cálculo sueltas.
        </p>
        <div className="hero__actions">
          <Link to="/ventas" className="button button--primary">
            Registrar venta
          </Link>
          <Link to="/productos" className="button">
            Ver productos
          </Link>
        </div>
      </section>

      <section aria-labelledby="kpi-title">
        <div className="section-head">
          <h2 id="kpi-title">Resumen</h2>
          <span className="tag">Datos de ejemplo</span>
        </div>
        <div className="kpis">
          {KPIS.map((kpi) => (
            <article key={kpi.label} className="card kpi" data-accent={kpi.accent}>
              <p className="kpi__label">{kpi.label}</p>
              <p className="kpi__value">{kpi.value}</p>
              <p className="kpi__trend">{kpi.trend}</p>
            </article>
          ))}
        </div>
      </section>

      <div className="split">
        <section aria-labelledby="modules-title">
          <div className="section-head">
            <h2 id="modules-title">Módulos</h2>
          </div>
          <div className="modules">
            {MODULES.map((module) => (
              <Link
                key={module.path}
                to={module.path}
                className="card module"
                data-accent={module.accent}
              >
                <span className="module__kanji" aria-hidden="true">
                  {module.kanji}
                </span>
                <span className="module__body">
                  <span className="module__title">{module.label}</span>
                  <span className="module__text">{module.description}</span>
                </span>
              </Link>
            ))}
          </div>
        </section>

        <section aria-labelledby="activity-title">
          <div className="section-head">
            <h2 id="activity-title">Actividad de hoy</h2>
          </div>
          <ol className="card activity">
            {ACTIVITY.map((item) => (
              <li key={item.time} className="activity__item">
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
