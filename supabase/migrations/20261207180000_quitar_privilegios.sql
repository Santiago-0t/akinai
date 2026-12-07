-- Hardening: Supabase grants every privilege on public tables to "authenticated" by
-- default. TRUNCATE ignores Row Level Security, and REFERENCES / TRIGGER are never
-- needed by the app; none is reachable today (no SQL or RPC path), but they go.
revoke truncate, references, trigger
  on table public.clientes, public.proveedores, public.productos, public.ventas, public.compras, public.movimientos
  from authenticated;
