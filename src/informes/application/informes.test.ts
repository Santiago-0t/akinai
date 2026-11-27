import { describe, expect, it } from "vitest";
import type { Compra } from "../../compras/domain/compra.ts";
import type { LineaVenta, Venta } from "../../ventas/domain/venta.ts";
import {
  comprasDelPeriodo,
  porCliente,
  porProducto,
  rangoPeriodo,
  resumenPeriodo,
  ventasDelPeriodo,
  ventasPorDia,
} from "./informes.ts";

const linea = (overrides: Partial<LineaVenta>): LineaVenta => ({
  productoId: "p1",
  codigo: "CUA-A5",
  nombre: "Cuaderno A5",
  unidad: "und",
  precioUnitario: 11900,
  cantidad: 1,
  descuento: 0,
  descuentoValor: 0,
  tarifaIva: 19,
  costoUnitario: 8000,
  subtotal: 11900,
  ...overrides,
});

const venta = (overrides: Partial<Venta>): Venta => ({
  id: "v1",
  numero: 1,
  fecha: "2026-11-27T15:00:00.000Z",
  clienteId: null,
  clienteNombre: "Consumidor final",
  lineas: [linea({})],
  subtotal: 11900,
  descuentoTotal: 0,
  impuestos: [{ tarifa: 19, base: 10000, iva: 1900 }],
  total: 11900,
  notas: "",
  estado: "registrada",
  anuladaEn: null,
  ...overrides,
});

// Local dates (the viewer's time zone), as the period buttons build them.
const dia = (y: number, m: number, d: number) => new Date(y, m - 1, d);

describe("rangoPeriodo", () => {
  const hoy = new Date(2026, 10, 27, 15, 30); // Friday 27 Nov 2026, 15:30 local

  it("today: from midnight to the next midnight", () => {
    expect(rangoPeriodo({ tipo: "hoy" }, hoy)).toEqual({ desde: dia(2026, 11, 27), hasta: dia(2026, 11, 28) });
  });

  it("this week starts on Monday", () => {
    expect(rangoPeriodo({ tipo: "semana" }, hoy)).toEqual({ desde: dia(2026, 11, 23), hasta: dia(2026, 11, 28) });
  });

  it("this month and the previous one", () => {
    expect(rangoPeriodo({ tipo: "mes" }, hoy)).toEqual({ desde: dia(2026, 11, 1), hasta: dia(2026, 11, 28) });
    expect(rangoPeriodo({ tipo: "mes-anterior" }, hoy)).toEqual({ desde: dia(2026, 10, 1), hasta: dia(2026, 11, 1) });
  });

  it("a custom range includes both days", () => {
    expect(rangoPeriodo({ tipo: "rango", desde: "2026-11-02", hasta: "2026-11-05" }, hoy)).toEqual({
      desde: dia(2026, 11, 2),
      hasta: dia(2026, 11, 6),
    });
  });

  it("a custom range given backwards is put in order", () => {
    expect(rangoPeriodo({ tipo: "rango", desde: "2026-11-05", hasta: "2026-11-02" }, hoy)).toEqual({
      desde: dia(2026, 11, 2),
      hasta: dia(2026, 11, 6),
    });
  });
});

describe("ventasDelPeriodo", () => {
  it("keeps registered sales inside the range and drops cancelled ones", () => {
    const rango = { desde: dia(2026, 11, 27), hasta: dia(2026, 11, 28) };
    const ventas = [
      venta({ id: "in", fecha: dia(2026, 11, 27).toISOString() }),
      venta({ id: "anulada", fecha: dia(2026, 11, 27).toISOString(), estado: "anulada" }),
      venta({ id: "antes", fecha: new Date(dia(2026, 11, 27).getTime() - 1).toISOString() }),
      venta({ id: "despues", fecha: dia(2026, 11, 28).toISOString() }),
    ];

    expect(ventasDelPeriodo(ventas, rango).map((v) => v.id)).toEqual(["in"]);
  });
});

describe("resumenPeriodo", () => {
  it("adds up sales, discounts, average ticket, IVA per rate, cost and profit", () => {
    const ventas = [
      venta({
        lineas: [linea({ cantidad: 2, subtotal: 21420, descuentoValor: 2380, costoUnitario: 8000 })],
        subtotal: 23800,
        descuentoTotal: 2380,
        impuestos: [{ tarifa: 19, base: 18000, iva: 3420 }],
        total: 21420,
      }),
      venta({
        id: "v2",
        lineas: [
          linea({ productoId: "p2", tarifaIva: 5, subtotal: 10500, precioUnitario: 10500, costoUnitario: 9000 }),
          linea({ productoId: "p3", tarifaIva: 0, subtotal: 5000, precioUnitario: 5000, costoUnitario: null }),
        ],
        subtotal: 15500,
        impuestos: [
          { tarifa: 5, base: 10000, iva: 500 },
          { tarifa: 0, base: 5000, iva: 0 },
        ],
        total: 15500,
      }),
    ];

    expect(resumenPeriodo(ventas)).toEqual({
      ventas: 2,
      bruto: 39300,
      descuentos: 2380,
      total: 36920,
      ticketPromedio: 18460,
      iva: [
        { tarifa: 19, base: 18000, iva: 3420 },
        { tarifa: 5, base: 10000, iva: 500 },
        { tarifa: 0, base: 5000, iva: 0 },
      ],
      ivaTotal: 3920,
      sinDesglose: 0,
      // Profit only over lines with a known cost: 21.420 − 16.000 and 10.500 − 9.000.
      ventasConCosto: 31920,
      costo: 25000,
      utilidad: 6920,
      margen: 21.7,
    });
  });

  it("keeps sales saved before IVA rates apart, and has no margin without costs", () => {
    const legacy = venta({ impuestos: null, lineas: [linea({ tarifaIva: null, costoUnitario: null })] });

    expect(resumenPeriodo([legacy])).toMatchObject({ iva: [], ivaTotal: 0, sinDesglose: 11900, costo: 0, utilidad: 0, margen: null });
  });

  it("is all zeros without sales", () => {
    expect(resumenPeriodo([])).toMatchObject({ ventas: 0, total: 0, ticketPromedio: 0, margen: null });
  });
});

describe("porProducto", () => {
  it("groups lines per product, best sellers first, with profit where the cost is known", () => {
    const ventas = [
      venta({ lineas: [linea({ cantidad: 2, subtotal: 23800 }), linea({ productoId: "p2", nombre: "Borrador", codigo: "BOR-01", subtotal: 1500, costoUnitario: null })] }),
      venta({ id: "v2", lineas: [linea({ cantidad: 1, subtotal: 11900 })] }),
    ];

    expect(porProducto(ventas)).toEqual([
      { productoId: "p1", codigo: "CUA-A5", nombre: "Cuaderno A5", unidad: "und", unidades: 3, total: 35700, utilidad: 11700, margen: 32.8 },
      { productoId: "p2", codigo: "BOR-01", nombre: "Borrador", unidad: "und", unidades: 1, total: 1500, utilidad: null, margen: null },
    ]);
  });
});

describe("porCliente", () => {
  it("groups sales per client, final consumer included, biggest first", () => {
    const ventas = [
      venta({ clienteId: "c1", clienteNombre: "Ferretería El Roble", total: 5000 }),
      venta({ id: "v2", total: 20000 }),
      venta({ id: "v3", clienteId: "c1", clienteNombre: "Ferretería El Roble", total: 7000 }),
    ];

    expect(porCliente(ventas)).toEqual([
      { clienteId: null, nombre: "Consumidor final", ventas: 1, total: 20000 },
      { clienteId: "c1", nombre: "Ferretería El Roble", ventas: 2, total: 12000 },
    ]);
  });
});

describe("ventasPorDia", () => {
  it("has one entry per day of the range, with zero on days without sales", () => {
    const rango = { desde: dia(2026, 11, 25), hasta: dia(2026, 11, 28) };
    const ventas = [
      venta({ fecha: new Date(2026, 10, 25, 10).toISOString(), total: 1000 }),
      venta({ id: "v2", fecha: new Date(2026, 10, 27, 9).toISOString(), total: 2000 }),
      venta({ id: "v3", fecha: new Date(2026, 10, 27, 18).toISOString(), total: 500 }),
    ];

    expect(ventasPorDia(ventas, rango)).toEqual([
      { dia: "2026-11-25", total: 1000 },
      { dia: "2026-11-26", total: 0 },
      { dia: "2026-11-27", total: 2500 },
    ]);
  });
});

describe("comprasDelPeriodo", () => {
  it("counts and adds registered purchases inside the range", () => {
    const compra = (id: string, fecha: Date, total: number, estado: Compra["estado"] = "registrada") =>
      ({ id, fecha: fecha.toISOString(), total, estado }) as Compra;
    const rango = { desde: dia(2026, 11, 1), hasta: dia(2026, 12, 1) };

    expect(
      comprasDelPeriodo([compra("a", dia(2026, 11, 3), 5000), compra("b", dia(2026, 11, 4), 900, "anulada"), compra("c", dia(2026, 10, 30), 100)], rango),
    ).toEqual({ compras: 1, total: 5000 });
  });
});
