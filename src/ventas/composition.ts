import { LocalStorageMovimientoRepository } from "../inventario/infrastructure/localStorageMovimientoRepository.ts";
import { LocalStorageClienteRepository } from "../clientes/infrastructure/localStorageClienteRepository.ts";
import { LocalStorageProductoRepository } from "../productos/infrastructure/localStorageProductoRepository.ts";
import { createVentaService } from "./application/ventaService.ts";
import { LocalStorageVentaRepository } from "./infrastructure/localStorageVentaRepository.ts";

/** Composition root: sales read clients, and change product stock through inventory movements. */
export const ventaService = createVentaService({
  ventas: new LocalStorageVentaRepository(),
  productos: new LocalStorageProductoRepository(),
  clientes: new LocalStorageClienteRepository(),
  movimientos: new LocalStorageMovimientoRepository(),
});
