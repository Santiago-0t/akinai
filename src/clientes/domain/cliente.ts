import { CHARSETS, charsetMessage, isAllowed, type Charset } from "../../shared/charset.ts";

export const TIPOS_DOCUMENTO = [
  { id: "CC", label: "Cédula de ciudadanía" },
  { id: "NIT", label: "NIT" },
  { id: "CE", label: "Cédula de extranjería" },
  { id: "PAS", label: "Pasaporte" },
] as const;

export type TipoDocumento = (typeof TIPOS_DOCUMENTO)[number]["id"];

/** Characters each document type accepts, and the message when others appear. */
export const DOCUMENTO_RULES: Record<TipoDocumento, { charset: Charset; message: string }> = {
  CC: { charset: CHARSETS.documentoNumerico, message: "La cédula solo admite números." },
  NIT: {
    charset: CHARSETS.documentoNit,
    message: "El NIT solo admite números y guion, por ejemplo 900123456-7.",
  },
  CE: { charset: CHARSETS.documentoAlfanumerico, message: "Use solo letras y números." },
  PAS: { charset: CHARSETS.documentoAlfanumerico, message: "Use solo letras y números." },
};

/** Editable fields, as typed in the form. */
export type ClienteInput = {
  nombre: string;
  tipoDocumento: TipoDocumento;
  numeroDocumento: string;
  email: string;
  telefono: string;
  ciudad: string;
  notas: string;
};

export type Cliente = ClienteInput & {
  id: string;
  /** ISO 8601 timestamp. */
  creadoEn: string;
};

export type ClienteField = keyof ClienteInput;

/** Field errors, plus `general` for problems not tied to one field. */
export type ClienteErrors = Partial<Record<ClienteField | "general", string>>;

export const NOMBRE_MAX = 120;
export const NOTAS_MAX = 500;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const TELEFONO_PATTERN = /^\+?[0-9\s-]+$/;

export function emptyClienteInput(): ClienteInput {
  return {
    nombre: "",
    tipoDocumento: "CC",
    numeroDocumento: "",
    email: "",
    telefono: "",
    ciudad: "",
    notas: "",
  };
}

export function normalizeClienteInput(input: ClienteInput): ClienteInput {
  return {
    nombre: input.nombre.trim(),
    tipoDocumento: input.tipoDocumento,
    numeroDocumento: input.numeroDocumento.trim().toUpperCase(),
    email: input.email.trim().toLowerCase(),
    telefono: input.telefono.trim(),
    ciudad: input.ciudad.trim(),
    notas: input.notas.trim(),
  };
}

/** Returns one message per invalid field; an empty object means the client is valid. */
export function validateCliente(raw: ClienteInput): ClienteErrors {
  const input = normalizeClienteInput(raw);
  const errors: ClienteErrors = {};

  if (!input.nombre) {
    errors.nombre = "El nombre es obligatorio.";
  } else if (input.nombre.length > NOMBRE_MAX) {
    errors.nombre = `El nombre admite como máximo ${NOMBRE_MAX} caracteres.`;
  } else if (!isAllowed(CHARSETS.nombre, input.nombre)) {
    errors.nombre = charsetMessage(CHARSETS.nombre);
  }

  if (!input.numeroDocumento) {
    errors.numeroDocumento = "El número de documento es obligatorio.";
  } else {
    const rule = DOCUMENTO_RULES[input.tipoDocumento];
    if (!isAllowed(rule.charset, input.numeroDocumento)) {
      errors.numeroDocumento = rule.message;
    }
  }

  if (input.email && (!EMAIL_PATTERN.test(input.email) || !isAllowed(CHARSETS.email, input.email))) {
    errors.email = "Escriba un email válido, por ejemplo nombre@empresa.com.";
  }

  if (input.telefono) {
    const digits = input.telefono.replace(/\D/g, "").length;
    if (!TELEFONO_PATTERN.test(input.telefono)) {
      errors.telefono = "Use solo números, espacios, guiones y el signo +.";
    } else if (digits < 7 || digits > 15) {
      errors.telefono = "El teléfono debe tener entre 7 y 15 dígitos.";
    }
  }

  if (input.ciudad && !isAllowed(CHARSETS.ciudad, input.ciudad)) {
    errors.ciudad = charsetMessage(CHARSETS.ciudad);
  }

  if (input.notas.length > NOTAS_MAX) {
    errors.notas = `Las notas admiten como máximo ${NOTAS_MAX} caracteres.`;
  }

  return errors;
}
