import { createProveedorService } from "./application/proveedorService.ts";
import { LocalStorageProveedorRepository } from "./infrastructure/localStorageProveedorRepository.ts";

/** Composition root: swap the repository here when the backend arrives. */
export const proveedorService = createProveedorService(new LocalStorageProveedorRepository());
