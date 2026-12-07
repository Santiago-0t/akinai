import { execSync } from "node:child_process";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/** URL and keys of the local stack (`npx supabase start`), read from `supabase status`. */
export function localStack() {
  const status = JSON.parse(execSync("npx supabase status -o json", { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }));
  const url: string = status.API_URL;
  const anonKey: string = status.PUBLISHABLE_KEY ?? status.ANON_KEY;
  const serviceKey: string = status.SECRET_KEY ?? status.SERVICE_ROLE_KEY;
  if (!url || !anonKey || !serviceKey) {
    throw new Error("Local Supabase is not running: start it with `npx supabase start`.");
  }
  return { url, anonKey, serviceKey };
}

const opciones = { auth: { persistSession: false, autoRefreshToken: false } };

/** A signed-in client for a brand-new confirmed user. */
export async function nuevoUsuario(stack: ReturnType<typeof localStack>, nombre: string) {
  const admin = createClient(stack.url, stack.serviceKey, opciones);
  const email = `${nombre}-${crypto.randomUUID()}@akinai.test`;
  const password = `Clave-${crypto.randomUUID()}`;
  const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (error) {
    throw error;
  }
  const client = createClient(stack.url, stack.anonKey, opciones);
  const signIn = await client.auth.signInWithPassword({ email, password });
  if (signIn.error) {
    throw signIn.error;
  }
  return { client, id: data.user.id, email };
}

export function anonimo(stack: ReturnType<typeof localStack>): SupabaseClient {
  return createClient(stack.url, stack.anonKey, opciones);
}
