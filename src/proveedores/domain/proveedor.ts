import {
  normalizeClienteInput,
  validateCliente,
  type ClienteInput,
} from "../../clientes/domain/cliente.ts";
import { CHARSETS, charsetMessage, isAllowed } from "../../shared/charset.ts";

/**
 * A supplier: the same identity and contact fields as a client (the rules live in
 * the client domain, so both stay in step), plus the person to talk to.
 */
export type ProveedorInput = ClienteInput & { contacto: string };

export type Proveedor = ProveedorInput & {
  id: string;
  /** ISO 8601 timestamp. */
  creadoEn: string;
};

export type ProveedorField = keyof ProveedorInput;
export type ProveedorErrors = Partial<Record<ProveedorField | "general", string>>;

export const CONTACTO_MAX = 120;

export function emptyProveedorInput(): ProveedorInput {
  return {
    nombre: "",
    tipoDocumento: "NIT",
    numeroDocumento: "",
    contacto: "",
    email: "",
    telefono: "",
    ciudad: "",
    notas: "",
  };
}

export function normalizeProveedorInput(input: ProveedorInput): ProveedorInput {
  return { ...normalizeClienteInput(input), contacto: input.contacto.trim() };
}

export function validateProveedor(raw: ProveedorInput): ProveedorErrors {
  const errors: ProveedorErrors = validateCliente(raw);
  const contacto = raw.contacto.trim();
  if (contacto.length > CONTACTO_MAX) {
    errors.contacto = `El contacto admite como máximo ${CONTACTO_MAX} caracteres.`;
  } else if (contacto && !isAllowed(CHARSETS.nombre, contacto)) {
    errors.contacto = charsetMessage(CHARSETS.nombre);
  }
  return errors;
}
