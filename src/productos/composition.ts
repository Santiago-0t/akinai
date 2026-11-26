import { createProductoService } from "./application/productoService.ts";
import { LocalStorageProductoRepository } from "./infrastructure/localStorageProductoRepository.ts";

/** Composition root: swap the repository here when the backend arrives. */
export const productoService = createProductoService(new LocalStorageProductoRepository());
