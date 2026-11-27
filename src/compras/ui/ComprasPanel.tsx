import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { buttonClass } from "../../components/button.ts";
import { cx } from "../../components/cx.ts";
import { Dialog } from "../../components/Dialog.tsx";
import { stagger } from "../../components/motion.ts";
import page from "../../components/page.module.css";
import primitives from "../../components/primitives.module.css";
import { productoService } from "../../productos/composition.ts";
import { proveedorService } from "../../proveedores/composition.ts";
import { formatPesos } from "../../shared/format.ts";
import { resumenCompras, searchCompras, type CompraService } from "../application/compraService.ts";
import { compraService } from "../composition.ts";
import { CompraDetalle } from "./CompraDetalle.tsx";
import { CompraTable } from "./CompraTable.tsx";
import styles from "./Compras.module.css";
import { useCompras } from "./useCompras.ts";

export type ComprasLocationState = { notice?: string } | null;

function describeCompras({ registradas, anuladas, totalComprado }: ReturnType<typeof resumenCompras>) {
  const compras = registradas === 1 ? "1 compra registrada" : `${registradas} compras registradas`;
  const anuladasText = anuladas === 0 ? "" : anuladas === 1 ? "; 1 anulada" : `; ${anuladas} anuladas`;
  return `${compras} por ${formatPesos(totalComprado)}${anuladasText}.`;
}

/** The Compras tab: purchase history, search, detail with cancellation, and the way to a new purchase. */
export function ComprasPanel({
  service = compraService,
  onVerProveedores,
}: {
  service?: CompraService;
  onVerProveedores: () => void;
}) {
  const { compras, productos, proveedores, loading, anular } = useCompras(service, productoService, proveedorService);
  const location = useLocation();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [viendoId, setViendoId] = useState<string | null>(null);
  // The purchase page comes back here with the notice of the purchase it registered.
  const [notice, setNotice] = useState((location.state as ComprasLocationState)?.notice ?? "");

  const visibles = useMemo(() => searchCompras(compras, query), [compras, query]);
  const resumen = useMemo(() => resumenCompras(compras), [compras]);
  const viendo = compras.find((c) => c.id === viendoId) ?? null;
  const faltaAlgo = !loading && (productos.length === 0 || proveedores.length === 0);

  useEffect(() => {
    if ((location.state as ComprasLocationState)?.notice) {
      void navigate(".", { replace: true, state: null });
    }
  }, [location.state, navigate]);

  useEffect(() => {
    if (!notice) {
      return;
    }
    const timer = setTimeout(() => setNotice(""), 4000);
    return () => clearTimeout(timer);
  }, [notice]);

  const handleAnular = async (id: string) => {
    const result = await anular(id);
    if (result.ok) {
      setNotice(`Se anuló la compra #${result.compra.numero}; sus unidades salieron del stock.`);
    }
    return result;
  };

  const nueva = faltaAlgo ? null : (
    <Link to="/compras/nueva" className={buttonClass({ variant: "primary" })}>
      Nueva compra
    </Link>
  );

  if (loading) {
    return null;
  }

  return (
    <div className={page.page}>
      <p className={page.notice} role="status" aria-live="polite">
        {notice && <span key={notice}>{notice}</span>}
      </p>

      {compras.length === 0 ? (
        <div className={cx(page.empty, "reveal")} style={stagger(1)}>
          <span className={page.emptyKanji} aria-hidden="true">
            仕
          </span>
          <p className={page.emptyTitle}>Aún no hay compras</p>
          {productos.length === 0 ? (
            <>
              <p className={page.emptyText}>Para comprar necesita productos en el catálogo.</p>
              <Link to="/productos" className={buttonClass({ variant: "primary" })}>
                Ir a Productos
              </Link>
            </>
          ) : proveedores.length === 0 ? (
            <>
              <p className={page.emptyText}>Registre primero a quién le compra.</p>
              <button type="button" className={buttonClass({ variant: "primary" })} onClick={onVerProveedores}>
                Registrar proveedor
              </button>
            </>
          ) : (
            <>
              <p className={page.emptyText}>Cada compra suma stock y actualiza el costo promedio de sus productos.</p>
              <Link to="/compras/nueva" className={buttonClass({ variant: "primary" })}>
                Registrar la primera compra
              </Link>
            </>
          )}
        </div>
      ) : (
        <>
          <p className={page.lead}>{describeCompras(resumen)}</p>
          <div className={cx(page.toolbar, styles.toolbar, "reveal")} style={stagger(1)}>
            <label htmlFor="compras-search" className="visually-hidden">
              Buscar compras
            </label>
            <input
              id="compras-search"
              type="search"
              className={cx(primitives.input, styles.search)}
              placeholder="Buscar por número (#12), proveedor o factura"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {nueva}
          </div>
          {visibles.length > 0 ? (
            <CompraTable compras={visibles} onOpen={(compra) => setViendoId(compra.id)} />
          ) : (
            <p className={cx(page.empty, page.emptyCompact)}>Ninguna compra coincide con «{query.trim()}».</p>
          )}
        </>
      )}

      <Dialog
        open={viendo !== null}
        title={viendo ? `Compra #${viendo.numero}` : "Compra"}
        wide
        onClose={() => setViendoId(null)}
      >
        {viendo && <CompraDetalle compra={viendo} onAnular={handleAnular} onClose={() => setViendoId(null)} />}
      </Dialog>
    </div>
  );
}
