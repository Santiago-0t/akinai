import { useCallback, useEffect, useState } from "react";
import type { Cliente } from "../../clientes/domain/cliente.ts";
import type { Producto } from "../../productos/domain/producto.ts";
import type { VentaService } from "../application/ventaService.ts";
import type { Venta, VentaInput } from "../domain/venta.ts";

type Lister<T> = { list(): Promise<T[]> };

/** Sales plus the catalog and clients the sale form needs; all reload after every change. */
export function useVentas(
  ventaService: VentaService,
  productoService: Lister<Producto>,
  clienteService: Lister<Cliente>,
) {
  const [ventas, setVentas] = useState<Venta[]>([]);
  const [productos, setProductos] = useState<Producto[]>([]);
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const [v, p, c] = await Promise.all([
      ventaService.list(),
      productoService.list(),
      clienteService.list(),
    ]);
    setVentas(v);
    setProductos(p);
    setClientes(c);
    setLoading(false);
  }, [ventaService, productoService, clienteService]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const registrar = useCallback(
    async (input: VentaInput) => {
      const result = await ventaService.registrar(input);
      if (result.ok) {
        await refresh();
      }
      return result;
    },
    [ventaService, refresh],
  );

  const anular = useCallback(
    async (id: string) => {
      const result = await ventaService.anular(id);
      if (result.ok) {
        await refresh();
      }
      return result;
    },
    [ventaService, refresh],
  );

  return { ventas, productos, clientes, loading, registrar, anular };
}
