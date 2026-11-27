import { useCallback, useEffect, useState } from "react";
import type { Producto } from "../../productos/domain/producto.ts";
import type { Proveedor } from "../../proveedores/domain/proveedor.ts";
import type { CompraService } from "../application/compraService.ts";
import type { Compra, CompraInput } from "../domain/compra.ts";

type Lister<T> = { list(): Promise<T[]> };

/** Purchases plus the catalog and suppliers the purchase page needs; all reload after a change. */
export function useCompras(
  compraService: CompraService,
  productoService: Lister<Producto>,
  proveedorService: Lister<Proveedor>,
) {
  const [compras, setCompras] = useState<Compra[]>([]);
  const [productos, setProductos] = useState<Producto[]>([]);
  const [proveedores, setProveedores] = useState<Proveedor[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const [c, p, s] = await Promise.all([compraService.list(), productoService.list(), proveedorService.list()]);
    setCompras(c);
    setProductos(p);
    setProveedores(s);
    setLoading(false);
  }, [compraService, productoService, proveedorService]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const registrar = useCallback(
    async (input: CompraInput) => {
      const result = await compraService.registrar(input);
      if (result.ok) {
        await refresh();
      }
      return result;
    },
    [compraService, refresh],
  );

  const anular = useCallback(
    async (id: string) => {
      const result = await compraService.anular(id);
      if (result.ok) {
        await refresh();
      }
      return result;
    },
    [compraService, refresh],
  );

  return { compras, productos, proveedores, loading, registrar, anular };
}
