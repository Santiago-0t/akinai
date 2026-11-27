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
    path: "/clientes",
    label: "Clientes",
    kanji: "客",
    description: "Fichas, datos de contacto e historial de compras de cada cliente.",
    accent: "blue",
  },
  {
    path: "/productos",
    label: "Productos",
    kanji: "品",
    description: "Catálogo, precios y existencias, con alertas de stock bajo.",
    accent: "green",
  },
  {
    path: "/ventas",
    label: "Ventas",
    kanji: "売",
    description: "Registro de ventas con cálculo automático de totales.",
    accent: "magenta",
  },
  {
    path: "/compras",
    label: "Compras",
    kanji: "仕",
    description: "Compras a proveedores que suman stock y calculan el costo de cada producto.",
    accent: "cyan",
  },
  {
    path: "/informes",
    label: "Informes",
    kanji: "帳",
    description: "Ventas, utilidad e IVA por periodo, por producto y por cliente.",
    accent: "yellow",
  },
];
