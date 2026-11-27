export type Accent = "blue" | "green" | "magenta" | "yellow" | "cyan" | "red";

export type ErpModule = {
  path: string;
  label: string;
  kanji: string;
  description: string;
  accent: Accent;
};

export const MODULES: readonly ErpModule[] = [
  {
    path: "/dashboard",
    label: "Dashboard",
    kanji: "帳",
    description: "Ventas, utilidad, IVA y compras del periodo, con ventas por día, producto y cliente.",
    accent: "yellow",
  },
  {
    path: "/clientes",
    label: "Clientes",
    kanji: "客",
    description: "Fichas con documento, datos de contacto y ciudad de cada cliente.",
    accent: "blue",
  },
  {
    path: "/productos",
    label: "Productos",
    kanji: "品",
    description: "Catálogo con precio, IVA, costo y margen; inventario con su historial y alertas de stock bajo.",
    accent: "green",
  },
  {
    path: "/ventas",
    label: "Ventas",
    kanji: "売",
    description: "Caja para vender con descuentos e IVA, comprobante imprimible, historial y anulación.",
    accent: "magenta",
  },
  {
    path: "/compras",
    label: "Compras",
    kanji: "仕",
    description: "Compras a proveedores que suman stock y calculan el costo de cada producto.",
    accent: "cyan",
  },
];
