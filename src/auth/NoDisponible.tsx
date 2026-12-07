import { AuthLayout } from "./AuthLayout.tsx";

/** Shown on the account pages of a build without Supabase configured. */
export function NoDisponible() {
  return (
    <AuthLayout titulo="Cuentas no disponibles">
      <p>Esta instalación de akinai funciona solo en modo demo: sus datos se guardan en este navegador.</p>
    </AuthLayout>
  );
}
