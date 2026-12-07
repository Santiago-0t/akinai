import type { AuthChangeEvent, Session } from "@supabase/supabase-js";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { repositoriosSupabase } from "../app/repositoriosSupabase.ts";
import { ServiciosProvider } from "../app/ServiciosProvider.tsx";
import { createServicios, repositoriosLocales, type Servicios } from "../app/servicios.ts";
import { mensajeDeError } from "./credenciales.ts";
import { supabase } from "./supabaseClient.ts";

export type Estado =
  | { tipo: "cargando" }
  /** No account: the data lives in this browser. */
  | { tipo: "demo" }
  /** Signed in: the data lives in Supabase, scoped to this user. */
  | { tipo: "cuenta"; userId: string; email: string };

type Resultado = { ok: true } | { ok: false; error: string };

type Auth = {
  estado: Estado;
  /** False when this build has no Supabase configured: only the demo mode exists. */
  disponible: boolean;
  /** True after opening a password-recovery link, until the new password is saved. */
  recuperando: boolean;
  /** `confirmar`: the account exists but must confirm its email before signing in. */
  registrar: (email: string, password: string) => Promise<{ ok: true; confirmar: boolean } | { ok: false; error: string }>;
  entrar: (email: string, password: string) => Promise<Resultado>;
  salir: () => Promise<void>;
  recuperar: (email: string) => Promise<Resultado>;
  cambiarClave: (password: string) => Promise<Resultado>;
  /** Makes every page read its data again (after importing the demo data, for example). */
  recargarDatos: () => void;
};

const AuthContext = createContext<Auth | null>(null);

/** Demo services are created once: the browser's storage does not change. */
const serviciosDemo = createServicios(repositoriosLocales());

const sinSupabase: { ok: false; error: string } = { ok: false, error: "Las cuentas no están disponibles en esta instalación." };

function estadoDe(session: Session | null): Estado {
  return session ? { tipo: "cuenta", userId: session.user.id, email: session.user.email ?? "" } : { tipo: "demo" };
}

/**
 * Knows whether someone is signed in and gives the pages the matching services: the
 * browser's (demo mode) or Supabase's (account). Signing in or out swaps them, and the
 * pages reload their data from the new storage.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [estado, setEstado] = useState<Estado>(supabase ? { tipo: "cargando" } : { tipo: "demo" });
  const [recuperando, setRecuperando] = useState(false);
  // Bumped to hand the pages new service objects, so they load their data again.
  const [version, setVersion] = useState(0);

  useEffect(() => {
    if (!supabase) {
      return;
    }
    void supabase.auth.getSession().then(({ data }) => setEstado(estadoDe(data.session)));
    const { data } = supabase.auth.onAuthStateChange((evento: AuthChangeEvent, session) => {
      if (evento === "PASSWORD_RECOVERY") {
        setRecuperando(true);
      }
      setEstado(estadoDe(session));
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const userId = estado.tipo === "cuenta" ? estado.userId : null;
  const servicios: Servicios = useMemo(
    () => (userId && supabase ? createServicios(repositoriosSupabase(supabase)) : { ...serviciosDemo }),
    // version is read only to rebuild the services when recargarDatos asks for it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [userId, version],
  );
  const recargarDatos = useCallback(() => setVersion((v) => v + 1), []);

  const registrar = useCallback<Auth["registrar"]>(async (email, password) => {
    if (!supabase) {
      return sinSupabase;
    }
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { emailRedirectTo: `${location.origin}/dashboard` },
    });
    if (error) {
      return { ok: false, error: mensajeDeError(error) };
    }
    return { ok: true, confirmar: !data.session };
  }, []);

  const entrar = useCallback<Auth["entrar"]>(async (email, password) => {
    if (!supabase) {
      return sinSupabase;
    }
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    return error ? { ok: false, error: mensajeDeError(error) } : { ok: true };
  }, []);

  const salir = useCallback(async () => {
    await supabase?.auth.signOut();
    setRecuperando(false);
  }, []);

  const recuperar = useCallback<Auth["recuperar"]>(async (email) => {
    if (!supabase) {
      return sinSupabase;
    }
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${location.origin}/restablecer`,
    });
    // Supabase rate-limits the email only when the account exists, so "too many emails"
    // would reveal that it does: it gets the same answer as success. Only the per-IP
    // limit, which says nothing about the account, is worth telling.
    if (error?.code === "over_request_rate_limit") {
      return { ok: false, error: mensajeDeError(error) };
    }
    return { ok: true };
  }, []);

  const cambiarClave = useCallback<Auth["cambiarClave"]>(async (password) => {
    if (!supabase) {
      return sinSupabase;
    }
    const { error } = await supabase.auth.updateUser({ password });
    if (error) {
      return { ok: false, error: mensajeDeError(error) };
    }
    setRecuperando(false);
    return { ok: true };
  }, []);

  const auth = useMemo<Auth>(
    () => ({
      estado,
      disponible: supabase !== null,
      recuperando,
      registrar,
      entrar,
      salir,
      recuperar,
      cambiarClave,
      recargarDatos,
    }),
    [estado, recuperando, registrar, entrar, salir, recuperar, cambiarClave, recargarDatos],
  );

  return (
    <AuthContext.Provider value={auth}>
      {/* Until the session is known, nothing renders: no flash of demo data for a signed-in user. */}
      {estado.tipo === "cargando" ? null : <ServiciosProvider servicios={servicios}>{children}</ServiciosProvider>}
    </AuthContext.Provider>
  );
}

export function useAuth(): Auth {
  const auth = useContext(AuthContext);
  if (!auth) {
    throw new Error("useAuth must be used inside <AuthProvider>.");
  }
  return auth;
}
