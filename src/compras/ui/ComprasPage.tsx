import { useSearchParams } from "react-router";
import { cx } from "../../components/cx.ts";
import { stagger } from "../../components/motion.ts";
import page from "../../components/page.module.css";
import primitives from "../../components/primitives.module.css";
import { ProveedoresPanel } from "../../proveedores/ui/ProveedoresPanel.tsx";
import styles from "./ComprasPage.module.css";

const VISTAS = [
  { id: "compras", label: "Compras" },
  { id: "proveedores", label: "Proveedores" },
] as const;

type Vista = (typeof VISTAS)[number]["id"];

/** Compras module: purchases and the suppliers they come from, as two tabs (?vista=). */
export function ComprasPage() {
  const [params, setParams] = useSearchParams();
  const vista: Vista = params.get("vista") === "proveedores" ? "proveedores" : "compras";

  return (
    <div className={page.page}>
      <header className={cx(page.header, "reveal")} style={stagger(0)}>
        <div>
          <p className={primitives.eyebrow}>
            <span aria-hidden="true">仕</span> Módulo
          </p>
          <h1 className={page.title}>Compras</h1>
          <p className={page.lead}>Mercancía que entra al inventario y los proveedores que la venden.</p>
        </div>
      </header>

      <div className={cx(styles.tabs, "reveal")} style={stagger(1)} role="tablist" aria-label="Vista de Compras">
        {VISTAS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            id={`compras-tab-${item.id}`}
            aria-selected={vista === item.id}
            aria-controls={`compras-panel-${item.id}`}
            className={styles.tab}
            // flushSync: switching tabs is immediate, without the page transition of a navigation.
            onClick={() =>
              setParams(item.id === "compras" ? {} : { vista: item.id }, { replace: true, flushSync: true })
            }
          >
            {item.label}
          </button>
        ))}
      </div>

      <div role="tabpanel" id={`compras-panel-${vista}`} aria-labelledby={`compras-tab-${vista}`}>
        {vista === "proveedores" ? (
          <ProveedoresPanel />
        ) : (
          <div className={page.empty}>
            <span className={page.emptyKanji} aria-hidden="true">
              仕
            </span>
            <p className={page.emptyTitle}>Las compras llegan pronto</p>
            <p className={page.emptyText}>Mientras tanto, registre sus proveedores en la pestaña Proveedores.</p>
          </div>
        )}
      </div>
    </div>
  );
}
