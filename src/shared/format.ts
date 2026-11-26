const integerFormat = new Intl.NumberFormat("es-CO", { maximumFractionDigits: 0 });

/** 1250000 → "1.250.000" */
export function formatNumber(value: number): string {
  return integerFormat.format(value);
}

/** 1250000 → "$ 1.250.000" (whole pesos). */
export function formatPesos(value: number): string {
  return `$ ${formatNumber(value)}`;
}

const dateTimeFormat = new Intl.DateTimeFormat("es-CO", { dateStyle: "medium", timeStyle: "short" });

/** ISO timestamp → "26 nov 2026, 10:30 a. m." in the viewer's time zone. */
export function formatDateTime(iso: string): string {
  return dateTimeFormat.format(new Date(iso));
}
