import { useCallback, useState, type CSSProperties } from "react";
import { Link } from "react-router";
import { buttonClass } from "../components/button.ts";
import { cx } from "../components/cx.ts";
import { stagger } from "../components/motion.ts";
import primitives from "../components/primitives.module.css";
import { SakuraIntro, shouldPlayIntro } from "../components/SakuraIntro.tsx";
import { SakuraPetals } from "../components/SakuraPetals.tsx";
import type { Accent } from "../modules.ts";
import styles from "./Home.module.css";
import { PasosCarrusel, type Paso } from "./PasosCarrusel.tsx";

/** The working loop, in the order a shop uses it. */
const PASOS = [
  {
    kanji: "品",
    accent: "green",
    titulo: "Arme su catálogo",
    puntos: ["Precio con IVA incluido y tarifa del 19\u00a0%, 5\u00a0% o exento", "Stock inicial y stock mínimo para las alertas", "Clientes con su documento, contacto y ciudad"],
    texto: "Registre sus productos con su precio (IVA incluido), la tarifa de IVA y el stock inicial, y a sus clientes.",
    enlace: { to: "/productos", label: "Ir a Productos" },
  },
  {
    kanji: "仕",
    accent: "cyan",
    titulo: "Compre a sus proveedores",
    puntos: ["Proveedor y número de su factura", "El stock sube solo, con su movimiento en el inventario", "Costo promedio ponderado, y con él el margen"],
    texto: "Cada compra suma unidades al inventario y recalcula el costo promedio de cada producto, del que sale su margen.",
    enlace: { to: "/compras", label: "Ir a Compras" },
  },
  {
    kanji: "売",
    accent: "magenta",
    titulo: "Venda en la caja",
    puntos: ["Toque los productos, o búsquelos y pulse Enter", "Descuento por línea e IVA desglosado por tarifa", "Comprobante numerado para imprimir o guardar en PDF"],
    texto: "Toque los productos, aplique descuentos y registre la venta: el stock se descuenta solo, el IVA se desglosa y puede imprimir el comprobante.",
    enlace: { to: "/ventas/nueva", label: "Abrir la caja" },
  },
  {
    kanji: "帳",
    accent: "yellow",
    titulo: "Revise su dashboard",
    puntos: ["Hoy, esta semana, este mes o el rango que elija", "Utilidad y margen sobre el costo de lo vendido", "IVA por tarifa, base gravable y total, para declarar"],
    texto: "Vea las ventas, la utilidad, el margen y el IVA por tarifa del periodo que elija, por día, por producto y por cliente.",
    enlace: { to: "/dashboard", label: "Ir al Dashboard" },
  },
] as const satisfies readonly Paso[];

/** What the system does for the shop, each pointing to where it shows. */
const FUNCIONES = [
  {
    kanji: "税",
    accent: "yellow",
    titulo: "IVA desglosado",
    texto: "Cada venta separa base e IVA por tarifa (19\u00a0%, 5\u00a0% o exento), listo para su declaración.",
    to: "/dashboard",
  },
  {
    kanji: "益",
    accent: "green",
    titulo: "Costo y margen",
    texto: "Las compras recalculan el costo promedio de cada producto y le muestran cuánto gana.",
    to: "/productos",
  },
  {
    kanji: "票",
    accent: "magenta",
    titulo: "Comprobante imprimible",
    texto: "Imprima o guarde en PDF el comprobante numerado de cada venta.",
    to: "/ventas",
  },
  {
    kanji: "庫",
    accent: "blue",
    titulo: "Inventario con historial",
    texto: "Entradas, ajustes, ventas y compras: cada cambio de stock queda con su motivo.",
    to: "/productos",
  },
  {
    kanji: "戻",
    accent: "cyan",
    titulo: "Anular sin borrar",
    texto: "Las ventas y las compras se anulan, corrigen el stock y quedan en el historial.",
    to: "/ventas",
  },
  {
    kanji: "警",
    accent: "red",
    titulo: "Alertas de stock bajo",
    texto: "Cada producto avisa al llegar a su mínimo, para reponerlo a tiempo.",
    to: "/productos",
  },
] as const satisfies readonly { kanji: string; accent: Accent; titulo: string; texto: string; to: string }[];

/** Practical facts in the strip at the bottom, each with a line icon. */
const DETALLES = [
  {
    titulo: "Sus datos, en este navegador",
    texto: "Por ahora no necesita crear una cuenta.",
    icono: <path d="M4 5h16v11H4zM8 20h8M12 16v4" />,
  },
  {
    titulo: "En el computador y el teléfono",
    texto: "Cada pantalla, también la caja, se adapta al tamaño del dispositivo.",
    icono: <path d="M7 3h10v18H7zM11 18h2" />,
  },
  {
    titulo: "Claro u oscuro",
    texto: "Sigue el tema de su sistema, o elíjalo con el selector de arriba.",
    icono: <path d="M12 3a9 9 0 1 0 0 18zM12 3a9 9 0 0 1 0 18" />,
  },
] as const;

// Entrance order: hero (0-3), steps carousel (4-5), features (6-12), open project (13), facts strip (14).
const PASOS_START = 4;
const LOWER_START = PASOS_START + 2;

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
        <ul className={cx(styles.sellos, "reveal")} style={stagger(3)} aria-label="Sobre akinai">
          <li>Gratis</li>
          <li>De uso libre</li>
          <li>Totalmente funcional</li>
        </ul>
      </section>

      <section aria-labelledby="pasos-title">
        <div className={cx(primitives.sectionHead, "reveal")} style={stagger(PASOS_START)}>
          <h2 id="pasos-title">Cómo funciona</h2>
        </div>
        <div className="reveal" style={stagger(PASOS_START + 1)}>
          <PasosCarrusel pasos={PASOS} />
        </div>
      </section>

      <section aria-labelledby="funciones-title">
        <div className={cx(primitives.sectionHead, "reveal")} style={stagger(LOWER_START)}>
          <h2 id="funciones-title">Lo que hace por usted</h2>
        </div>
        <div className={styles.mosaico}>
          {FUNCIONES.map((funcion, index) => (
            <Link
              key={funcion.titulo}
              to={funcion.to}
              className={cx(styles.modulo, "reveal")}
              data-accent={funcion.accent}
              data-spotlight
              style={stagger(LOWER_START + 1 + index)}
            >
              <span className={styles.moduloKanji} aria-hidden="true">
                {funcion.kanji}
              </span>
              <span className={styles.moduloTitulo}>{funcion.titulo}</span>
              <span className={styles.moduloTexto}>{funcion.texto}</span>
              <span className={styles.moduloFlecha} aria-hidden="true">
                →
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section
        className={cx(styles.abierto, "reveal")}
        style={stagger(LOWER_START + FUNCIONES.length + 1)}
        aria-labelledby="abierto-title"
      >
        <span className={styles.abiertoKanji} aria-hidden="true">
          志
        </span>
        <div className={styles.abiertoCuerpo}>
          <h2 id="abierto-title">Un proyecto abierto</h2>
          <p>
            akinai es una aplicación <strong>totalmente funcional</strong>: puede usarla para llevar su negocio de
            verdad, en modo demo o con una cuenta. Nació como un <strong>ejercicio práctico</strong> de desarrollo, y es{" "}
            <strong>totalmente gratis y de uso libre</strong> para quien lo necesite.
          </p>
          <a
            className={styles.abiertoEnlace}
            href="https://github.com/Santiago-0t/akinai"
            target="_blank"
            rel="noreferrer"
          >
            Ver el código en GitHub <span aria-hidden="true">↗</span>
          </a>
        </div>
      </section>

      <ul
        className={cx(styles.franja, "reveal")}
        style={stagger(LOWER_START + FUNCIONES.length + 2)}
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
