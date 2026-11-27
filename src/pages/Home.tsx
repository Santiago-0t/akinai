import { useCallback, useState, type CSSProperties } from "react";
import { Link } from "react-router";
import { buttonClass } from "../components/button.ts";
import { cx } from "../components/cx.ts";
import { stagger } from "../components/motion.ts";
import primitives from "../components/primitives.module.css";
import { SakuraIntro, shouldPlayIntro } from "../components/SakuraIntro.tsx";
import { SakuraPetals } from "../components/SakuraPetals.tsx";
import { MODULES, type Accent } from "../modules.ts";
import styles from "./Home.module.css";

/** The working loop, in the order a shop uses it. */
const PASOS = [
  {
    kanji: "品",
    accent: "green",
    titulo: "Arme su catálogo",
    texto: "Registre sus productos con su precio (IVA incluido), la tarifa de IVA y el stock inicial, y a sus clientes.",
    enlace: { to: "/productos", label: "Ir a Productos" },
  },
  {
    kanji: "仕",
    accent: "cyan",
    titulo: "Compre a sus proveedores",
    texto: "Cada compra suma unidades al inventario y recalcula el costo promedio de cada producto, del que sale su margen.",
    enlace: { to: "/compras", label: "Ir a Compras" },
  },
  {
    kanji: "売",
    accent: "magenta",
    titulo: "Venda en la caja",
    texto: "Toque los productos, aplique descuentos y registre la venta: el stock se descuenta solo, el IVA se desglosa y puede imprimir el comprobante.",
    enlace: { to: "/ventas/nueva", label: "Abrir la caja" },
  },
  {
    kanji: "帳",
    accent: "yellow",
    titulo: "Revise su dashboard",
    texto: "Vea las ventas, la utilidad, el margen y el IVA por tarifa del periodo que elija, por día, por producto y por cliente.",
    enlace: { to: "/dashboard", label: "Ir al Dashboard" },
  },
] as const satisfies readonly { kanji: string; accent: Accent; titulo: string; texto: string; enlace: { to: string; label: string } }[];

/** Short facts under the modules, each with a line icon. */
const DETALLES = [
  {
    titulo: "Sus datos, en este navegador",
    texto: "Por ahora no necesita crear una cuenta.",
    icono: <path d="M4 5h16v11H4zM8 20h8M12 16v4" />,
  },
  {
    titulo: "Nada se borra a escondidas",
    texto: "Las ventas y las compras se anulan y quedan en el historial.",
    icono: <path d="M4 12a8 8 0 1 0 2.3-5.7M4 4v4h4" />,
  },
  {
    titulo: "Stock con historial",
    texto: "Cada cambio queda registrado con su motivo en el Inventario.",
    icono: <path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01" />,
  },
] as const;

// Entrance order: hero (0-3), steps (4-8), modules (9-14), facts strip (15).
const PASOS_START = 4;
const LOWER_START = PASOS_START + PASOS.length + 1;

const wordDelay = (index: number) => ({ "--w": index }) as CSSProperties;

function Home() {
  // "hold": the intro covers the page; "reveal": it is opening and the page animates in.
  const [intro, setIntro] = useState<"hold" | "reveal" | "done">(() =>
    shouldPlayIntro() ? "hold" : "done",
  );
  const revealPage = useCallback(() => setIntro("reveal"), []);
  const endIntro = useCallback(() => setIntro("done"), []);
  const waiting = intro === "hold";

  return (
    // While the intro plays, the page underneath waits: its animations stay paused.
    <div className={styles.home} data-intro={waiting ? "playing" : undefined}>
      {intro !== "done" && <SakuraIntro onReveal={revealPage} onDone={endIntro} />}
      <section className={styles.hero}>
        <SakuraPetals />
        <p className={cx(primitives.eyebrow, "reveal")} style={stagger(0)}>
          Gestión para pequeños negocios
        </p>
        {/* Words rise out of a blur one after another; the accent keeps one gradient. */}
        <h1 className={styles.title} aria-label="Tu negocio, en orden.">
          <span className={styles.word} style={wordDelay(0)} aria-hidden="true">
            Tu
          </span>{" "}
          <span className={styles.word} style={wordDelay(1)} aria-hidden="true">
            negocio,
          </span>{" "}
          <span className={cx(styles.word, styles.accent)} style={wordDelay(2)} aria-hidden="true">
            en orden.
          </span>
        </h1>
        <p className={cx(styles.lead, "reveal")} style={stagger(2)}>
          <strong>akinai</strong> (商い, «comercio») reúne productos, compras, ventas e inventario en un solo
          lugar: registra lo que entra y lo que sale, calcula el IVA y el costo por usted y le muestra cómo va su
          negocio.
        </p>
        <div className={cx(styles.actions, "reveal")} style={stagger(3)}>
          <Link to="/dashboard" className={buttonClass({ variant: "primary" })}>
            Ir al Dashboard
          </Link>
          <Link to="/ventas/nueva" className={buttonClass()}>
            Registrar venta
          </Link>
        </div>
      </section>

      <section aria-labelledby="pasos-title">
        <div className={cx(primitives.sectionHead, "reveal")} style={stagger(PASOS_START)}>
          <h2 id="pasos-title">Cómo funciona</h2>
        </div>
        <ol className={styles.pasos}>
          {PASOS.map((paso, index) => (
            <li
              key={paso.titulo}
              className={cx(styles.paso, "reveal")}
              data-accent={paso.accent}
              data-spotlight
              style={stagger(PASOS_START + 1 + index)}
            >
              <span className={styles.pasoNumero} aria-hidden="true">
                {index + 1}
              </span>
              <span className={styles.pasoKanji} aria-hidden="true">
                {paso.kanji}
              </span>
              <h3 className={styles.pasoTitulo}>{paso.titulo}</h3>
              <p className={styles.pasoTexto}>{paso.texto}</p>
              <Link to={paso.enlace.to} className={styles.pasoEnlace}>
                {paso.enlace.label} <span aria-hidden="true">→</span>
              </Link>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="modules-title">
        <div className={cx(primitives.sectionHead, "reveal")} style={stagger(LOWER_START)}>
          <h2 id="modules-title">Qué incluye</h2>
        </div>
        <div className={styles.mosaico}>
          {MODULES.map((module, index) => (
            <Link
              key={module.path}
              to={module.path}
              className={cx(styles.modulo, "reveal")}
              data-accent={module.accent}
              data-spotlight
              style={stagger(LOWER_START + 1 + index)}
            >
              <span className={styles.moduloKanji} aria-hidden="true">
                {module.kanji}
              </span>
              <span className={styles.moduloTitulo}>{module.label}</span>
              <span className={styles.moduloTexto}>{module.description}</span>
              <span className={styles.moduloFlecha} aria-hidden="true">
                →
              </span>
            </Link>
          ))}
        </div>
      </section>

      <ul
        className={cx(styles.franja, "reveal")}
        style={stagger(LOWER_START + MODULES.length + 1)}
        aria-label="Bueno saber"
      >
        {DETALLES.map((detalle) => (
          <li key={detalle.titulo} className={styles.dato}>
            <svg className={styles.datoIcono} viewBox="0 0 24 24" aria-hidden="true">
              {detalle.icono}
            </svg>
            <span>
              <strong>{detalle.titulo}</strong>
              <span>{detalle.texto}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default Home;
