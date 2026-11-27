import { moverStock } from "../../inventario/application/inventarioService.ts";
import type { MovimientoRepository } from "../../inventario/domain/movimientoRepository.ts";
import type { ProductoRepository } from "../../productos/domain/productoRepository.ts";
import type { ProveedorRepository } from "../../proveedores/domain/proveedorRepository.ts";
import { matchesQuery } from "../../shared/text.ts";
import {
  NOTAS_MAX,
  costoPromedio,
  crearLineaCompra,
  revertirCosto,
  validateCantidadCompra,
  validateCosto,
  validateFactura,
  type Compra,
  type CompraErrors,
  type CompraInput,
} from "../domain/compra.ts";
import type { CompraRepository } from "../domain/compraRepository.ts";

export type RegistrarCompraResult = { ok: true; compra: Compra } | { ok: false; errors: CompraErrors };
export type AnularCompraResult = { ok: true; compra: Compra } | { ok: false; error: string };

export type CompraService = {
  list(): Promise<Compra[]>;
  registrar(input: CompraInput): Promise<RegistrarCompraResult>;
  anular(id: string): Promise<AnularCompraResult>;
};

type Repositories = {
  compras: CompraRepository;
  productos: ProductoRepository;
  proveedores: ProveedorRepository;
  movimientos: MovimientoRepository;
};

const byNumeroDesc = (a: Compra, b: Compra) => b.numero - a.numero;

export function createCompraService(
  { compras, productos, proveedores, movimientos }: Repositories,
  newId: () => string = () => crypto.randomUUID(),
  now: () => Date = () => new Date(),
): CompraService {
  async function list() {
    return (await compras.findAll()).sort(byNumeroDesc);
  }

  async function registrar(input: CompraInput): Promise<RegistrarCompraResult> {
    if (input.lineas.length === 0) {
      return { ok: false, errors: { general: "Agregue al menos un producto." } };
    }

    const errors: CompraErrors = {};
    const factura = input.facturaProveedor.trim().toUpperCase();
    const notas = input.notas.trim();

    let proveedorNombre = "";
    if (!input.proveedorId) {
      errors.proveedor = "Elija el proveedor.";
    } else {
      const proveedor = (await proveedores.findAll()).find((p) => p.id === input.proveedorId);
      if (proveedor) {
        proveedorNombre = proveedor.nombre;
      } else {
        errors.proveedor = "El proveedor ya no existe.";
      }
    }

    const facturaError = validateFactura(factura);
    if (facturaError) {
      errors.facturaProveedor = facturaError;
    }
    if (notas.length > NOTAS_MAX) {
      errors.notas = `Las notas admiten como máximo ${NOTAS_MAX} caracteres.`;
    }

    // Validate every line before writing anything, so a rejected purchase changes nothing.
    const catalog = new Map((await productos.findAll()).map((p) => [p.id, p]));
    const cantidades: Record<string, string> = {};
    const costos: Record<string, string> = {};
    const seen = new Set<string>();
    for (const { productoId, cantidad, costoUnitario } of input.lineas) {
      if (seen.has(productoId)) {
        cantidades[productoId] = "El producto está repetido; ajuste la cantidad en una sola línea.";
      } else if (!catalog.has(productoId)) {
        cantidades[productoId] = "El producto ya no existe.";
      } else {
        const cantidadError = validateCantidadCompra(cantidad);
        if (cantidadError) {
          cantidades[productoId] = cantidadError;
        }
        const costoError = validateCosto(costoUnitario);
        if (costoError) {
          costos[productoId] = costoError;
        }
      }
      seen.add(productoId);
    }
    if (Object.keys(cantidades).length > 0) {
      errors.cantidades = cantidades;
    }
    if (Object.keys(costos).length > 0) {
      errors.costos = costos;
    }
    if (Object.keys(errors).length > 0) {
      return { ok: false, errors };
    }

    const lineas = input.lineas.map(({ productoId, cantidad, costoUnitario }) =>
      crearLineaCompra(catalog.get(productoId)!, cantidad, costoUnitario),
    );
    const numero = (await compras.findAll()).reduce((max, c) => Math.max(max, c.numero), 0) + 1;
    const compra: Compra = {
      id: newId(),
      numero,
      fecha: now().toISOString(),
      proveedorId: input.proveedorId,
      proveedorNombre,
      facturaProveedor: factura,
      lineas,
      total: lineas.reduce((sum, l) => sum + l.subtotal, 0),
      notas,
      estado: "registrada",
      anuladaEn: null,
    };

    for (const linea of lineas) {
      const producto = catalog.get(linea.productoId)!;
      const costo = costoPromedio(producto, linea.cantidad, linea.costoUnitario);
      await moverStock(
        { productos, movimientos },
        { ...producto, costo },
        { tipo: "compra", stockNuevo: producto.stock + linea.cantidad, motivo: proveedorNombre, compraNumero: numero },
        newId(),
        compra.fecha,
      );
    }
    await compras.save(compra);
    return { ok: true, compra };
  }

  async function anular(id: string): Promise<AnularCompraResult> {
    const compra = (await compras.findAll()).find((c) => c.id === id);
    if (!compra) {
      return { ok: false, error: "La compra no existe." };
    }
    if (compra.estado === "anulada") {
      return { ok: false, error: "La compra ya estaba anulada." };
    }

    // The units this purchase added must still be there to take them back out.
    const catalog = new Map((await productos.findAll()).map((p) => [p.id, p]));
    for (const linea of compra.lineas) {
      const producto = catalog.get(linea.productoId);
      if (producto && producto.stock < linea.cantidad) {
        return {
          ok: false,
          error: `No se puede anular: ${producto.nombre} tiene ${producto.stock} ${producto.unidad} y la compra sumó ${linea.cantidad}.`,
        };
      }
    }

    const anuladaEn = now().toISOString();
    for (const linea of compra.lineas) {
      const producto = catalog.get(linea.productoId);
      // A product deleted after the purchase has no stock to take back.
      if (producto) {
        const costo = revertirCosto(producto, linea.cantidad, linea.costoUnitario);
        await moverStock(
          { productos, movimientos },
          { ...producto, costo },
          {
            tipo: "anulacion-compra",
            stockNuevo: producto.stock - linea.cantidad,
            motivo: compra.proveedorNombre,
            compraNumero: compra.numero,
          },
          newId(),
          anuladaEn,
        );
      }
    }
    const anulada: Compra = { ...compra, estado: "anulada", anuladaEn };
    await compras.save(anulada);
    return { ok: true, compra: anulada };
  }

  return { list, registrar, anular };
}

/** "12" or "#12" finds purchase 12; any other text searches supplier and invoice number. */
export function searchCompras(compras: readonly Compra[], query: string): Compra[] {
  const numero = /^#?(\d+)$/.exec(query.trim());
  if (numero) {
    return compras.filter((c) => c.numero === Number(numero[1]));
  }
  return compras.filter((c) => matchesQuery([c.proveedorNombre, c.facturaProveedor], query));
}

export function resumenCompras(compras: readonly Compra[]) {
  const registradas = compras.filter((c) => c.estado === "registrada");
  return {
    registradas: registradas.length,
    anuladas: compras.length - registradas.length,
    totalComprado: registradas.reduce((sum, c) => sum + c.total, 0),
  };
}
