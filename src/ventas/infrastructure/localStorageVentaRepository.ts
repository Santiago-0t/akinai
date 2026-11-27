import { LocalStorageRepository, type KeyValueStorage } from "../../shared/localStorageRepository.ts";
import type { LineaVenta, Venta } from "../domain/venta.ts";
import type { VentaRepository } from "../domain/ventaRepository.ts";

type StoredLinea = Omit<LineaVenta, "descuento" | "descuentoValor" | "tarifaIva" | "costoUnitario"> &
  Partial<LineaVenta>;
type StoredVenta = Omit<Venta, "lineas" | "subtotal" | "descuentoTotal" | "impuestos"> &
  Partial<Omit<Venta, "lineas">> & { lineas: StoredLinea[] };

/**
 * Sales saved before discounts and IVA read as undiscounted lines with an unknown
 * rate and no IVA breakdown, so the history still shows exactly what was charged.
 * Lines saved before costs existed have an unknown cost (no margin).
 */
function upgrade(venta: StoredVenta): Venta {
  return {
    ...venta,
    lineas: venta.lineas.map((linea) => ({
      ...linea,
      descuento: linea.descuento ?? 0,
      descuentoValor: linea.descuentoValor ?? 0,
      tarifaIva: linea.tarifaIva ?? null,
      costoUnitario: linea.costoUnitario ?? null,
    })),
    subtotal: venta.subtotal ?? venta.total,
    descuentoTotal: venta.descuentoTotal ?? 0,
    impuestos: venta.impuestos ?? null,
  };
}

export class LocalStorageVentaRepository
  extends LocalStorageRepository<Venta>
  implements VentaRepository
{
  constructor(storage?: KeyValueStorage) {
    super("akinai.ventas", storage);
  }

  override async findAll(): Promise<Venta[]> {
    return (await super.findAll()).map((venta) => upgrade(venta as StoredVenta));
  }
}
