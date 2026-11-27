import type { Compra } from "../../compras/domain/compra.ts";
import type { TarifaIva } from "../../productos/domain/producto.ts";
import type { DesgloseIva, Venta } from "../../ventas/domain/venta.ts";

/** Report period: preset buttons, or a custom range of local dates ("2026-11-02"). */
export type Periodo =
  | { tipo: "hoy" }
  | { tipo: "semana" }
  | { tipo: "mes" }
  | { tipo: "mes-anterior" }
  | { tipo: "rango"; desde: string; hasta: string };

/** Half-open local-time range: desde included, hasta excluded. */
export type Rango = { desde: Date; hasta: Date };

const inicioDelDia = (fecha: Date) => new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate());
const sumarDias = (fecha: Date, dias: number) =>
  new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate() + dias);
const desdeTexto = (texto: string) => {
  const [y, m, d] = texto.split("-").map(Number);
  return new Date(y, m - 1, d);
};

/** "2026-11-27" for a local date. */
export function claveDia(fecha: Date): string {
  const mm = String(fecha.getMonth() + 1).padStart(2, "0");
  const dd = String(fecha.getDate()).padStart(2, "0");
  return `${fecha.getFullYear()}-${mm}-${dd}`;
}

/**
 * The dates a period covers, in the viewer's time zone. Weeks start on Monday;
 * "this week/month" runs up to the end of today. A custom range includes both days.
 */
export function rangoPeriodo(periodo: Periodo, hoy: Date = new Date()): Rango {
  const manana = sumarDias(inicioDelDia(hoy), 1);
  switch (periodo.tipo) {
    case "hoy":
      return { desde: inicioDelDia(hoy), hasta: manana };
    case "semana": {
      const desdeLunes = (hoy.getDay() + 6) % 7;
      return { desde: sumarDias(inicioDelDia(hoy), -desdeLunes), hasta: manana };
    }
    case "mes":
      return { desde: new Date(hoy.getFullYear(), hoy.getMonth(), 1), hasta: manana };
    case "mes-anterior":
      return {
        desde: new Date(hoy.getFullYear(), hoy.getMonth() - 1, 1),
        hasta: new Date(hoy.getFullYear(), hoy.getMonth(), 1),
      };
    case "rango": {
      const [a, b] = [desdeTexto(periodo.desde), desdeTexto(periodo.hasta)].sort((x, y) => x.getTime() - y.getTime());
      return { desde: a, hasta: sumarDias(b, 1) };
    }
  }
}

const dentro = (iso: string, { desde, hasta }: Rango) => {
  const t = new Date(iso).getTime();
  return t >= desde.getTime() && t < hasta.getTime();
};

/** Registered (not cancelled) sales inside the range. */
export function ventasDelPeriodo(ventas: readonly Venta[], rango: Rango): Venta[] {
  return ventas.filter((v) => v.estado === "registrada" && dentro(v.fecha, rango));
}

const porcentaje = (parte: number, todo: number) => (todo > 0 ? Math.round((parte / todo) * 1000) / 10 : null);

/**
 * Totals of a set of sales. IVA is added per rate from each sale's breakdown; sales
 * saved before IVA rates have none and are reported apart (sinDesglose). Profit and
 * margin count only lines whose cost was known when sold.
 */
export function resumenPeriodo(ventas: readonly Venta[]) {
  const iva = new Map<TarifaIva, DesgloseIva>();
  let sinDesglose = 0;
  let ventasConCosto = 0;
  let costo = 0;
  for (const venta of ventas) {
    if (venta.impuestos) {
      for (const d of venta.impuestos) {
        const acumulado = iva.get(d.tarifa) ?? { tarifa: d.tarifa, base: 0, iva: 0 };
        iva.set(d.tarifa, { tarifa: d.tarifa, base: acumulado.base + d.base, iva: acumulado.iva + d.iva });
      }
    } else {
      sinDesglose += venta.total;
    }
    for (const linea of venta.lineas) {
      if (linea.costoUnitario !== null) {
        ventasConCosto += linea.subtotal;
        costo += linea.costoUnitario * linea.cantidad;
      }
    }
  }
  const total = ventas.reduce((sum, v) => sum + v.total, 0);
  const desglose = [...iva.values()].sort((a, b) => b.tarifa - a.tarifa);
  return {
    ventas: ventas.length,
    bruto: ventas.reduce((sum, v) => sum + v.subtotal, 0),
    descuentos: ventas.reduce((sum, v) => sum + v.descuentoTotal, 0),
    total,
    ticketPromedio: ventas.length > 0 ? Math.round(total / ventas.length) : 0,
    iva: desglose,
    ivaTotal: desglose.reduce((sum, d) => sum + d.iva, 0),
    sinDesglose,
    ventasConCosto,
    costo,
    utilidad: ventasConCosto - costo,
    margen: porcentaje(ventasConCosto - costo, ventasConCosto),
  };
}

export type ResumenPeriodo = ReturnType<typeof resumenPeriodo>;

export type VentaPorProducto = {
  productoId: string;
  codigo: string;
  nombre: string;
  unidad: string;
  unidades: number;
  total: number;
  /** null when some of its lines were sold without a known cost. */
  utilidad: number | null;
  margen: number | null;
};

/** Units and money per product, best sellers (by money) first. */
export function porProducto(ventas: readonly Venta[]): VentaPorProducto[] {
  const grupos = new Map<string, VentaPorProducto & { costo: number; costoCompleto: boolean }>();
  for (const venta of ventas) {
    for (const l of venta.lineas) {
      const g = grupos.get(l.productoId) ?? {
        productoId: l.productoId,
        codigo: l.codigo,
        nombre: l.nombre,
        unidad: l.unidad,
        unidades: 0,
        total: 0,
        utilidad: null,
        margen: null,
        costo: 0,
        costoCompleto: true,
      };
      g.unidades += l.cantidad;
      g.total += l.subtotal;
      if (l.costoUnitario === null) {
        g.costoCompleto = false;
      } else {
        g.costo += l.costoUnitario * l.cantidad;
      }
      grupos.set(l.productoId, g);
    }
  }
  return [...grupos.values()]
    .map(({ costo, costoCompleto, ...g }) => ({
      ...g,
      utilidad: costoCompleto ? g.total - costo : null,
      margen: costoCompleto ? porcentaje(g.total - costo, g.total) : null,
    }))
    .sort((a, b) => b.total - a.total);
}

export type VentaPorCliente = { clienteId: string | null; nombre: string; ventas: number; total: number };

/** Sales per client (the final consumer as one more), biggest first. */
export function porCliente(ventas: readonly Venta[]): VentaPorCliente[] {
  const grupos = new Map<string, VentaPorCliente>();
  for (const v of ventas) {
    const clave = v.clienteId ?? "";
    const g = grupos.get(clave) ?? { clienteId: v.clienteId, nombre: v.clienteNombre, ventas: 0, total: 0 };
    grupos.set(clave, { ...g, ventas: g.ventas + 1, total: g.total + v.total });
  }
  return [...grupos.values()].sort((a, b) => b.total - a.total);
}

/** One entry per day of the range (local dates), zero on days without sales. */
export function ventasPorDia(ventas: readonly Venta[], rango: Rango): { dia: string; total: number }[] {
  const totales = new Map<string, number>();
  for (const v of ventas) {
    const clave = claveDia(new Date(v.fecha));
    totales.set(clave, (totales.get(clave) ?? 0) + v.total);
  }
  const dias: { dia: string; total: number }[] = [];
  for (let d = rango.desde; d < rango.hasta; d = sumarDias(d, 1)) {
    dias.push({ dia: claveDia(d), total: totales.get(claveDia(d)) ?? 0 });
  }
  return dias;
}

/** Count and money of registered purchases inside the range. */
export function comprasDelPeriodo(compras: readonly Compra[], rango: Rango) {
  const dentroDelRango = compras.filter((c) => c.estado === "registrada" && dentro(c.fecha, rango));
  return { compras: dentroDelRango.length, total: dentroDelRango.reduce((sum, c) => sum + c.total, 0) };
}
