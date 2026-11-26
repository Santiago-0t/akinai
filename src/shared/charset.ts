/**
 * Allowed characters per kind of field: the single source of truth for both the
 * forms (which block other characters while typing or pasting) and the domain
 * validation (which rejects them however the data arrives).
 */
export type Charset = {
  /** Matches one allowed character. */
  char: RegExp;
  /** Characters allowed only as the first one (e.g. "+" in a phone number). */
  leading?: RegExp;
  uppercase?: boolean;
  /** What the field accepts, for error messages: "Use solo …". */
  hint: string;
};

export const CHARSETS = {
  entero: { char: /[0-9]/, hint: "números" },
  precio: { char: /[0-9.]/, hint: "números y punto de miles" },
  codigo: { char: /[A-Za-z0-9-]/, uppercase: true, hint: "letras, números y guiones" },
  nombre: { char: /[\p{L}\p{N} .,\-&'()]/u, hint: "letras, números, espacios y . , - & ' ( )" },
  categoria: { char: /[\p{L}\p{N} -]/u, hint: "letras, números, espacios y guiones" },
  ciudad: { char: /[\p{L} .,\-']/u, hint: "letras, espacios y . , - '" },
  email: { char: /[A-Za-z0-9._%+\-@]/, hint: "letras, números y . _ % + - @" },
  telefono: { char: /[0-9 -]/, leading: /\+/, hint: "números, espacios, guiones y el signo +" },
  documentoNumerico: { char: /[0-9]/, hint: "números" },
  documentoNit: { char: /[0-9-]/, hint: "números y guion" },
  documentoAlfanumerico: { char: /[A-Za-z0-9]/, uppercase: true, hint: "letras y números" },
} satisfies Record<string, Charset>;

function allowedAt(charset: Charset, char: string, index: number): boolean {
  return charset.char.test(char) || (index === 0 && charset.leading?.test(char) === true);
}

/** Drops every character the field does not accept (and uppercases when it should). */
export function sanitize(charset: Charset, value: string): string {
  const kept = [...value].filter((char, index) => allowedAt(charset, char, index)).join("");
  // A leading-only character that was not first got dropped above; re-check positions after filtering.
  const clean = [...kept].filter((char, index) => allowedAt(charset, char, index)).join("");
  return charset.uppercase ? clean.toUpperCase() : clean;
}

/** True when every character is allowed; an empty value is allowed (required-ness is separate). */
export function isAllowed(charset: Charset, value: string): boolean {
  return [...value].every((char, index) => allowedAt(charset, char, index));
}

/** "Use solo …" message; adds a final period unless the hint ends in a listed symbol. */
export function charsetMessage(charset: Charset): string {
  return `Use solo ${charset.hint}${/\p{L}$/u.test(charset.hint) ? "." : ""}`;
}
