import { LocalStorageMovimientoRepository } from "../inventario/infrastructure/localStorageMovimientoRepository.ts";
import { createProductoService } from "./application/productoService.ts";
import { LocalStorageProductoRepository } from "./infrastructure/localStorageProductoRepository.ts";

/** Composition root: swap the repositories here when the backend arrives. */
export const productoService = createProductoService(new LocalStorageProductoRepository(), {
  movimientos: new LocalStorageMovimientoRepository(),
});
