import { LocalStorageMovimientoRepository } from "../inventario/infrastructure/localStorageMovimientoRepository.ts";
import { LocalStorageProductoRepository } from "../productos/infrastructure/localStorageProductoRepository.ts";
import { LocalStorageProveedorRepository } from "../proveedores/infrastructure/localStorageProveedorRepository.ts";
import { createCompraService } from "./application/compraService.ts";
import { LocalStorageCompraRepository } from "./infrastructure/localStorageCompraRepository.ts";

/** Composition root: purchases read suppliers and change stock and cost through inventory movements. */
export const compraService = createCompraService({
  compras: new LocalStorageCompraRepository(),
  productos: new LocalStorageProductoRepository(),
  proveedores: new LocalStorageProveedorRepository(),
  movimientos: new LocalStorageMovimientoRepository(),
});
