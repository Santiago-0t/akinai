-- akinai: initial schema.
--
-- Every row belongs to the user who created it: user_id defaults to auth.uid(), and Row
-- Level Security lets each user read and change only their own rows. The primary key is
-- (user_id, id) because ids are generated in the browser: two users may hold the same id
-- (for example after importing demo data) without clashing.
-- Columns mirror the app's records (src/*/domain) in snake_case; sale and purchase lines
-- stay JSON snapshots, as the app stores them.

-- ---------- Clients and suppliers ----------

create table public.clientes (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null,
  creado_en timestamptz not null default now(),
  nombre text not null check (char_length(nombre) between 1 and 120),
  tipo_documento text not null check (tipo_documento in ('CC', 'NIT', 'CE', 'PAS')),
  numero_documento text not null check (char_length(numero_documento) between 1 and 30),
  email text not null default '',
  telefono text not null default '',
  ciudad text not null default '',
  notas text not null default '' check (char_length(notas) <= 500),
  primary key (user_id, id),
  unique (user_id, tipo_documento, numero_documento)
);

create table public.proveedores (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null,
  creado_en timestamptz not null default now(),
  nombre text not null check (char_length(nombre) between 1 and 120),
  tipo_documento text not null check (tipo_documento in ('CC', 'NIT', 'CE', 'PAS')),
  numero_documento text not null check (char_length(numero_documento) between 1 and 30),
  contacto text not null default '' check (char_length(contacto) <= 120),
  email text not null default '',
  telefono text not null default '',
  ciudad text not null default '',
  notas text not null default '' check (char_length(notas) <= 500),
  primary key (user_id, id),
  unique (user_id, tipo_documento, numero_documento)
);

-- ---------- Products ----------

create table public.productos (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null,
  creado_en timestamptz not null default now(),
  codigo text not null check (char_length(codigo) between 1 and 30),
  nombre text not null check (char_length(nombre) between 1 and 120),
  categoria text not null default '' check (char_length(categoria) <= 60),
  unidad text not null check (unidad in ('und', 'caja', 'paquete', 'kg', 'l', 'm')),
  -- Whole pesos, IVA included.
  precio bigint not null check (precio >= 0),
  stock integer not null default 0 check (stock >= 0),
  stock_minimo integer not null default 0 check (stock_minimo >= 0),
  descripcion text not null default '' check (char_length(descripcion) <= 500),
  tarifa_iva smallint not null default 19 check (tarifa_iva in (0, 5, 19)),
  -- Weighted-average unit cost; 0 means unknown.
  costo bigint not null default 0 check (costo >= 0),
  primary key (user_id, id),
  unique (user_id, codigo)
);

-- ---------- Sales and purchases (never deleted: cancelled) ----------

create table public.ventas (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null,
  creado_en timestamptz not null default now(),
  numero integer not null check (numero > 0),
  fecha timestamptz not null,
  cliente_id text,
  cliente_nombre text not null,
  lineas jsonb not null default '[]' check (jsonb_typeof(lineas) = 'array'),
  subtotal bigint not null default 0 check (subtotal >= 0),
  descuento_total bigint not null default 0 check (descuento_total >= 0),
  -- IVA breakdown per rate; null on sales saved before IVA rates existed.
  impuestos jsonb check (impuestos is null or jsonb_typeof(impuestos) = 'array'),
  total bigint not null check (total >= 0),
  notas text not null default '' check (char_length(notas) <= 500),
  estado text not null default 'registrada' check (estado in ('registrada', 'anulada')),
  anulada_en timestamptz,
  primary key (user_id, id),
  unique (user_id, numero)
);

create table public.compras (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null,
  creado_en timestamptz not null default now(),
  numero integer not null check (numero > 0),
  fecha timestamptz not null,
  proveedor_id text not null,
  proveedor_nombre text not null,
  factura_proveedor text not null default '' check (char_length(factura_proveedor) <= 40),
  lineas jsonb not null default '[]' check (jsonb_typeof(lineas) = 'array'),
  total bigint not null check (total >= 0),
  notas text not null default '' check (char_length(notas) <= 500),
  estado text not null default 'registrada' check (estado in ('registrada', 'anulada')),
  anulada_en timestamptz,
  primary key (user_id, id),
  unique (user_id, numero)
);

-- ---------- Stock movements (append-only history) ----------

create table public.movimientos (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null,
  creado_en timestamptz not null default now(),
  producto_id text not null,
  codigo text not null,
  nombre text not null,
  unidad text not null,
  fecha timestamptz not null,
  tipo text not null check (tipo in ('inicial', 'entrada', 'ajuste', 'venta', 'anulacion', 'compra', 'anulacion-compra')),
  cantidad integer not null,
  stock_anterior integer not null,
  stock_nuevo integer not null check (stock_nuevo >= 0),
  motivo text not null default '' check (char_length(motivo) <= 200),
  venta_numero integer,
  compra_numero integer,
  primary key (user_id, id)
);

create index movimientos_producto on public.movimientos (user_id, producto_id, fecha desc);

-- ---------- Row Level Security ----------

do $$
declare
  tabla text;
begin
  foreach tabla in array array['clientes', 'proveedores', 'productos', 'ventas', 'compras', 'movimientos'] loop
    execute format('alter table public.%I enable row level security', tabla);
    -- Defence in depth: signed-out visitors get no privileges at all.
    execute format('revoke all on table public.%I from anon', tabla);
    execute format(
      'create policy "%1$s: owner reads" on public.%1$I for select to authenticated using ((select auth.uid()) = user_id)',
      tabla);
    execute format(
      'create policy "%1$s: owner inserts" on public.%1$I for insert to authenticated with check ((select auth.uid()) = user_id)',
      tabla);
  end loop;

  -- Everything but movements can be updated by its owner.
  foreach tabla in array array['clientes', 'proveedores', 'productos', 'ventas', 'compras'] loop
    execute format(
      'create policy "%1$s: owner updates" on public.%1$I for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)',
      tabla);
  end loop;

  -- Only catalogue records are deleted; sales and purchases are cancelled instead.
  foreach tabla in array array['clientes', 'proveedores', 'productos'] loop
    execute format(
      'create policy "%1$s: owner deletes" on public.%1$I for delete to authenticated using ((select auth.uid()) = user_id)',
      tabla);
  end loop;
end
$$;

-- Without a policy RLS already denies these; revoking the privilege makes it explicit.
revoke delete on table public.ventas, public.compras, public.movimientos from authenticated;
revoke update on table public.movimientos from authenticated;
