import type { ClienteRepository } from "../../clientes/domain/clienteRepository.ts";
import { moverStock } from "../../inventario/application/inventarioService.ts";
import type { MovimientoRepository } from "../../inventario/domain/movimientoRepository.ts";
import type { ProductoRepository } from "../../productos/domain/productoRepository.ts";
import { matchesQuery } from "../../shared/text.ts";
import {
  CONSUMIDOR_FINAL,
  NOTAS_MAX,
  calcularTotal,
  calcularTotales,
  crearLinea,
  validateCantidad,
  validateDescuento,
  type Venta,
  type VentaErrors,
  type VentaInput,
} from "../domain/venta.ts";
import type { VentaRepository } from "../domain/ventaRepository.ts";

export type RegistrarResult = { ok: true; venta: Venta } | { ok: false; errors: VentaErrors };
export type AnularResult = { ok: true; venta: Venta } | { ok: false; error: string };

export type VentaService = {
  list(): Promise<Venta[]>;
  registrar(input: VentaInput): Promise<RegistrarResult>;
  anular(id: string): Promise<AnularResult>;
};

type Repositories = {
  ventas: VentaRepository;
  productos: ProductoRepository;
  clientes: ClienteRepository;
  movimientos: MovimientoRepository;
};

const byNumeroDesc = (a: Venta, b: Venta) => b.numero - a.numero;

export function createVentaService(
  { ventas, productos, clientes, movimientos }: Repositories,
  newId: () => string = () => crypto.randomUUID(),
  now: () => Date = () => new Date(),
): VentaService {
  async function list() {
    return (await ventas.findAll()).sort(byNumeroDesc);
  }

  async function registrar(input: VentaInput): Promise<RegistrarResult> {
    if (input.lineas.length === 0) {
      return { ok: false, errors: { general: "Agregue al menos un producto." } };
    }

    const errors: VentaErrors = {};
    const notas = input.notas.trim();
    if (notas.length > NOTAS_MAX) {
      errors.notas = `Las notas admiten como máximo ${NOTAS_MAX} caracteres.`;
    }

    let clienteNombre = CONSUMIDOR_FINAL;
    if (input.clienteId !== null) {
      const cliente = (await clientes.findAll()).find((c) => c.id === input.clienteId);
      if (cliente) {
        clienteNombre = cliente.nombre;
      } else {
        errors.cliente = "El cliente ya no existe.";
      }
    }

    // Validate every line before writing anything, so a rejected sale leaves stock untouched.
    const catalog = new Map((await productos.findAll()).map((p) => [p.id, p]));
    const lineErrors: Record<string, string> = {};
    const discountErrors: Record<string, string> = {};
    const seen = new Set<string>();
    for (const { productoId, cantidad, descuento = 0 } of input.lineas) {
      const discountError = validateDescuento(descuento);
      if (discountError) {
        discountErrors[productoId] = discountError;
      }
      const producto = catalog.get(productoId);
      if (seen.has(productoId)) {
        lineErrors[productoId] = "El producto está repetido; ajuste la cantidad en una sola línea.";
      } else if (!producto) {
        lineErrors[productoId] = "El producto ya no existe.";
      } else {
        const error = validateCantidad(cantidad, producto.stock);
        if (error) {
          lineErrors[productoId] = error;
        }
      }
      seen.add(productoId);
    }
    if (Object.keys(lineErrors).length > 0) {
      errors.lineas = lineErrors;
    }
    if (Object.keys(discountErrors).length > 0) {
      errors.descuentos = discountErrors;
    }
    if (Object.keys(errors).length > 0) {
      return { ok: false, errors };
    }

    const lineas = input.lineas.map(({ productoId, cantidad, descuento = 0 }) =>
      crearLinea(catalog.get(productoId)!, cantidad, descuento),
    );
    const numero = (await ventas.findAll()).reduce((max, v) => Math.max(max, v.numero), 0) + 1;
    const venta: Venta = {
      id: newId(),
      numero,
      fecha: now().toISOString(),
      clienteId: input.clienteId,
      clienteNombre,
      lineas,
      ...calcularTotales(lineas),
      notas,
      estado: "registrada",
      anuladaEn: null,
    };

    for (const linea of lineas) {
      const producto = catalog.get(linea.productoId)!;
      await moverStock(
        { productos, movimientos },
        producto,
        { tipo: "venta", stockNuevo: producto.stock - linea.cantidad, ventaNumero: numero },
        newId(),
        venta.fecha,
      );
    }
    await ventas.save(venta);
    return { ok: true, venta };
  }

  async function anular(id: string): Promise<AnularResult> {
    const venta = (await ventas.findAll()).find((v) => v.id === id);
    if (!venta) {
      return { ok: false, error: "La venta no existe." };
    }
    if (venta.estado === "anulada") {
      return { ok: false, error: "La venta ya estaba anulada." };
    }

    const anuladaEn = now().toISOString();
    const catalog = new Map((await productos.findAll()).map((p) => [p.id, p]));
    for (const linea of venta.lineas) {
      const producto = catalog.get(linea.productoId);
      // A product deleted after the sale has no stock to return.
      if (producto) {
        await moverStock(
          { productos, movimientos },
          producto,
          { tipo: "anulacion", stockNuevo: producto.stock + linea.cantidad, ventaNumero: venta.numero },
          newId(),
          anuladaEn,
        );
      }
    }
    const anulada: Venta = { ...venta, estado: "anulada", anuladaEn };
    await ventas.save(anulada);
    return { ok: true, venta: anulada };
  }

  return { list, registrar, anular };
}

/** "12" or "#12" finds sale number 12; any other text searches the client name. */
export function searchVentas(ventas: readonly Venta[], query: string): Venta[] {
  const numero = /^#?(\d+)$/.exec(query.trim());
  if (numero) {
    return ventas.filter((v) => v.numero === Number(numero[1]));
  }
  return ventas.filter((v) => matchesQuery([v.clienteNombre], query));
}

export function resumenVentas(ventas: readonly Venta[]) {
  const registradas = ventas.filter((v) => v.estado === "registrada");
  return {
    registradas: registradas.length,
    anuladas: ventas.length - registradas.length,
    totalVendido: calcularTotal(registradas.map((v) => ({ subtotal: v.total }))),
  };
}
