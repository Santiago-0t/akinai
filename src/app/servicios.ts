import { createClienteService, type ClienteService } from "../clientes/application/clienteService.ts";
import type { ClienteRepository } from "../clientes/domain/clienteRepository.ts";
import { LocalStorageClienteRepository } from "../clientes/infrastructure/localStorageClienteRepository.ts";
import { createCompraService, type CompraService } from "../compras/application/compraService.ts";
import type { CompraRepository } from "../compras/domain/compraRepository.ts";
import { LocalStorageCompraRepository } from "../compras/infrastructure/localStorageCompraRepository.ts";
import { createInventarioService, type InventarioService } from "../inventario/application/inventarioService.ts";
import type { MovimientoRepository } from "../inventario/domain/movimientoRepository.ts";
import { LocalStorageMovimientoRepository } from "../inventario/infrastructure/localStorageMovimientoRepository.ts";
import { createProductoService, type ProductoService } from "../productos/application/productoService.ts";
import type { ProductoRepository } from "../productos/domain/productoRepository.ts";
import { LocalStorageProductoRepository } from "../productos/infrastructure/localStorageProductoRepository.ts";
import { createProveedorService, type ProveedorService } from "../proveedores/application/proveedorService.ts";
import type { ProveedorRepository } from "../proveedores/domain/proveedorRepository.ts";
import { LocalStorageProveedorRepository } from "../proveedores/infrastructure/localStorageProveedorRepository.ts";
import type { KeyValueStorage } from "../shared/localStorageRepository.ts";
import { createVentaService, type VentaService } from "../ventas/application/ventaService.ts";
import type { VentaRepository } from "../ventas/domain/ventaRepository.ts";
import { LocalStorageVentaRepository } from "../ventas/infrastructure/localStorageVentaRepository.ts";

/** One repository per collection: where the data lives (the browser, or Supabase). */
export type Repositorios = {
  clientes: ClienteRepository;
  proveedores: ProveedorRepository;
  productos: ProductoRepository;
  ventas: VentaRepository;
  compras: CompraRepository;
  movimientos: MovimientoRepository;
};

export type Servicios = {
  clientes: ClienteService;
  proveedores: ProveedorService;
  productos: ProductoService;
  ventas: VentaService;
  compras: CompraService;
  inventario: InventarioService;
};

/**
 * The composition root: every service over one shared set of repositories, so a sale
 * changes the same products and movements the other pages read.
 */
export function createServicios(repos: Repositorios): Servicios {
  return {
    clientes: createClienteService(repos.clientes),
    proveedores: createProveedorService(repos.proveedores),
    productos: createProductoService(repos.productos, { movimientos: repos.movimientos }),
    ventas: createVentaService({
      ventas: repos.ventas,
      productos: repos.productos,
      clientes: repos.clientes,
      movimientos: repos.movimientos,
    }),
    compras: createCompraService({
      compras: repos.compras,
      productos: repos.productos,
      proveedores: repos.proveedores,
      movimientos: repos.movimientos,
    }),
    inventario: createInventarioService({ productos: repos.productos, movimientos: repos.movimientos }),
  };
}

/** Demo mode (no account): everything in this browser's localStorage. */
export function repositoriosLocales(storage?: KeyValueStorage): Repositorios {
  return {
    clientes: new LocalStorageClienteRepository(storage),
    proveedores: new LocalStorageProveedorRepository(storage),
    productos: new LocalStorageProductoRepository(storage),
    ventas: new LocalStorageVentaRepository(storage),
    compras: new LocalStorageCompraRepository(storage),
    movimientos: new LocalStorageMovimientoRepository(storage),
  };
}
