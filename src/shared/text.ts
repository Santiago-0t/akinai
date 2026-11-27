/** Lowercase without accents, for sorting and searching. */
export function foldText(text: string): string {
  return text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}

/** Compares two labels as a Spanish reader expects, ignoring case and accents. */
export function compareText(a: string, b: string): number {
  return foldText(a).localeCompare(foldText(b), "es");
}

/** True when any field contains the query, ignoring case and accents; an empty query matches. */
export function matchesQuery(fields: readonly string[], query: string): boolean {
  const needle = foldText(query.trim());
  return !needle || fields.some((field) => foldText(field).includes(needle));
}

/** Ends a message with one period: "… S.A.S." stays as is instead of becoming "… S.A.S..". */
export function sentence(text: string): string {
  return text.endsWith(".") ? text : `${text}.`;
}
