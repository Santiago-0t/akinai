import { createClienteService } from "./application/clienteService.ts";
import { LocalStorageClienteRepository } from "./infrastructure/localStorageClienteRepository.ts";

/** Composition root: swap the repository here when the backend arrives. */
export const clienteService = createClienteService(new LocalStorageClienteRepository());
