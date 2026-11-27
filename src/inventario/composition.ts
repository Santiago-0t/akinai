import { LocalStorageProductoRepository } from "../productos/infrastructure/localStorageProductoRepository.ts";
import { createInventarioService } from "./application/inventarioService.ts";
import { LocalStorageMovimientoRepository } from "./infrastructure/localStorageMovimientoRepository.ts";

/** Composition root: stock movements write product stock through its repository. */
export const inventarioService = createInventarioService({
  productos: new LocalStorageProductoRepository(),
  movimientos: new LocalStorageMovimientoRepository(),
});
