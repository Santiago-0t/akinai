import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { clienteService } from "../../clientes/composition.ts";
import { buttonClass } from "../../components/button.ts";
import { cx } from "../../components/cx.ts";
import { Dialog } from "../../components/Dialog.tsx";
import { stagger } from "../../components/motion.ts";
import page from "../../components/page.module.css";
import primitives from "../../components/primitives.module.css";
import { productoService } from "../../productos/composition.ts";
import { formatPesos } from "../../shared/format.ts";
import { resumenVentas, searchVentas, type VentaService } from "../application/ventaService.ts";
import { ventaService } from "../composition.ts";
import type { VentasLocationState } from "./NuevaVentaPage.tsx";
import { VentaDetalle } from "./VentaDetalle.tsx";
import { VentaTable } from "./VentaTable.tsx";
import styles from "./VentasPage.module.css";
import { useVentas } from "./useVentas.ts";

function describeVentas({ registradas, anuladas, totalVendido }: ReturnType<typeof resumenVentas>) {
  const ventas = registradas === 1 ? "1 venta registrada" : `${registradas} ventas registradas`;
  const anuladasText = anuladas === 0 ? "" : anuladas === 1 ? "; 1 anulada" : `; ${anuladas} anuladas`;
  return `${ventas} por ${formatPesos(totalVendido)}${anuladasText}.`;
}

export function VentasPage({ service = ventaService }: { service?: VentaService }) {
  const { ventas, productos, clientes, loading, anular } = useVentas(
    service,
    productoService,
    clienteService,
  );
  const [query, setQuery] = useState("");
  const [viendoId, setViendoId] = useState<string | null>(null);
  const location = useLocation();
  const navigate = useNavigate();
  // The sale page comes back here with the notice of the sale it just registered.
  const [notice, setNotice] = useState((location.state as VentasLocationState)?.notice ?? "");

  const visible = useMemo(() => searchVentas(ventas, query), [ventas, query]);
  const resumen = useMemo(() => resumenVentas(ventas), [ventas]);
  // Derived from the list so the detail reflects a void as soon as it reloads.
  const viendo = ventas.find((v) => v.id === viendoId) ?? null;
  const sinProductos = !loading && productos.length === 0;

  // Drop that notice from history, so going back or reloading does not show it again.
  useEffect(() => {
    if ((location.state as VentasLocationState)?.notice) {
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
      setNotice(`Se anuló la venta #${result.venta.numero}; sus productos volvieron al stock.`);
    }
    return result;
  };

  return (
    <div className={page.page}>
      <header className={cx(page.header, "reveal")} style={stagger(0)}>
        <div>
          <p className={primitives.eyebrow}>
            <span aria-hidden="true">売</span> Módulo
          </p>
          <h1 className={page.title}>Ventas</h1>
          <p className={page.lead}>{loading ? "Cargando…" : describeVentas(resumen)}</p>
        </div>
        {sinProductos ? (
          <button
            type="button"
            className={buttonClass({ variant: "primary" })}
            disabled
            title="Registre productos antes de vender"
          >
            Nueva venta
          </button>
        ) : (
          <Link to="/ventas/nueva" className={buttonClass({ variant: "primary" })}>
            Nueva venta
          </Link>
        )}
      </header>

      <p className={page.notice} role="status" aria-live="polite">
        {notice && <span key={notice}>{notice}</span>}
      </p>

      {!loading && ventas.length === 0 ? (
        <div className={cx(page.empty, "reveal")} style={stagger(1)}>
          <span className={page.emptyKanji} aria-hidden="true">
            売
          </span>
          <p className={page.emptyTitle}>Aún no hay ventas</p>
          {sinProductos ? (
            <>
              <p className={page.emptyText}>
                Para vender necesita productos en el catálogo.
              </p>
              <Link to="/productos" className={buttonClass({ variant: "primary" })}>
                Ir a Productos
              </Link>
            </>
          ) : (
            <>
              <p className={page.emptyText}>
                Cada venta descuenta stock y queda en el historial.
              </p>
              <Link to="/ventas/nueva" className={buttonClass({ variant: "primary" })}>
                Registrar la primera venta
              </Link>
            </>
          )}
        </div>
      ) : (
        !loading && (
          <>
            <div className={cx(page.toolbar, "reveal")} style={stagger(1)}>
              <label htmlFor="ventas-search" className="visually-hidden">
                Buscar ventas
              </label>
              <input
                id="ventas-search"
                type="search"
                className={cx(primitives.input, styles.search)}
                placeholder="Buscar por número (#12) o cliente"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
            {visible.length > 0 ? (
              <VentaTable ventas={visible} onOpen={(venta) => setViendoId(venta.id)} />
            ) : (
              <p className={cx(page.empty, page.emptyCompact)}>
                Ninguna venta coincide con «{query.trim()}».
              </p>
            )}
          </>
        )
      )}

      <Dialog
        open={viendo !== null}
        title={viendo ? `Venta #${viendo.numero}` : "Venta"}
        wide
        onClose={() => setViendoId(null)}
      >
        {viendo && (
          <VentaDetalle
            venta={viendo}
            cliente={clientes.find((c) => c.id === viendo.clienteId)}
            onAnular={handleAnular}
            onClose={() => setViendoId(null)}
          />
        )}
      </Dialog>
    </div>
  );
}
