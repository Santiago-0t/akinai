/** Rules for the account forms, mirrored by Supabase's own (supabase/config.jsonc). */
export const PASSWORD_MIN = 8;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateEmail(email: string): string | undefined {
  const valor = email.trim();
  if (!valor) {
    return "Escriba su correo.";
  }
  return EMAIL.test(valor) ? undefined : "Escriba un correo válido, por ejemplo nombre@empresa.com.";
}

export function validatePassword(password: string): string | undefined {
  if (password.length < PASSWORD_MIN) {
    return `La contraseña debe tener al menos ${PASSWORD_MIN} caracteres.`;
  }
  // ASCII letters, as Supabase's "letters_digits" rule demands: "ñññññññ1" would pass a
  // Unicode check here and then be rejected by the server.
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    return "La contraseña debe combinar letras y números.";
  }
  return undefined;
}

export type RegistroInput = { email: string; password: string; confirmacion: string };
export type RegistroErrors = Partial<Record<keyof RegistroInput | "general", string>>;

export function validateRegistro({ email, password, confirmacion }: RegistroInput): RegistroErrors {
  const errors: RegistroErrors = {};
  const emailError = validateEmail(email);
  if (emailError) {
    errors.email = emailError;
  }
  const passwordError = validatePassword(password);
  if (passwordError) {
    errors.password = passwordError;
  }
  if (confirmacion !== password) {
    errors.confirmacion = "Las contraseñas no coinciden.";
  }
  return errors;
}

const MENSAJES: Record<string, string> = {
  invalid_credentials: "El correo o la contraseña no son correctos.",
  user_already_exists: "Ya existe una cuenta con este correo. Entre o recupere su contraseña.",
  email_exists: "Ya existe una cuenta con este correo. Entre o recupere su contraseña.",
  email_not_confirmed: "Confirme su correo con el enlace que le enviamos antes de entrar.",
  weak_password: "La contraseña es muy débil: use al menos 8 caracteres con letras y números.",
  same_password: "La nueva contraseña debe ser distinta de la anterior.",
  over_email_send_rate_limit: "Se enviaron demasiados correos. Espere unos minutos e inténtelo de nuevo.",
  over_request_rate_limit: "Demasiados intentos. Espere unos minutos e inténtelo de nuevo.",
};

/** A message the user can act on; never the raw server text, which is English and technical. */
export function mensajeDeError(error: unknown): string {
  const code = typeof error === "object" && error !== null && "code" in error ? String(error.code) : "";
  if (MENSAJES[code]) {
    return MENSAJES[code];
  }
  if (error instanceof TypeError) {
    return "No hay conexión con el servidor. Revise su internet e inténtelo de nuevo.";
  }
  return "No se pudo completar la operación. Inténtelo de nuevo.";
}

export type Fuerza = { nivel: 0 | 1 | 2 | 3 | 4; etiqueta: "" | "Débil" | "Aceptable" | "Buena" | "Fuerte" };

/**
 * How strong a new password looks, for the meter under the field: weak while it breaks
 * the rule, acceptable when it meets it, and better with length, mixed case or symbols.
 */
export function fuerzaClave(password: string): Fuerza {
  if (!password) {
    return { nivel: 0, etiqueta: "" };
  }
  if (validatePassword(password)) {
    return { nivel: 1, etiqueta: "Débil" };
  }
  const extras =
    Number(password.length >= 11) +
    Number(/[a-z]/.test(password) && /[A-Z]/.test(password)) +
    Number(/[^A-Za-z0-9]/.test(password));
  if (extras >= 2) {
    return { nivel: 4, etiqueta: "Fuerte" };
  }
  return extras === 1 ? { nivel: 3, etiqueta: "Buena" } : { nivel: 2, etiqueta: "Aceptable" };
}
