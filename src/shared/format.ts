const integerFormat = new Intl.NumberFormat("es-CO", { maximumFractionDigits: 0 });

/** 1250000 → "1.250.000" */
export function formatNumber(value: number): string {
  return integerFormat.format(value);
}

/** 1250000 → "$ 1.250.000" (whole pesos). */
export function formatPesos(value: number): string {
  return `$ ${formatNumber(value)}`;
}
