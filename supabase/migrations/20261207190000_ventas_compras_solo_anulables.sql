-- A registered sale or purchase is a record of what happened: its owner may cancel it
-- (estado → 'anulada' with anulada_en), nothing else. A cancelled one never changes again.
-- Writing back the very same values is allowed: the app saves whole records, and an
-- import may be retried. Enforced here so no client, however it calls, can rewrite history.
create function public.solo_anular() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  -- Same row, same values: nothing changes.
  if new is not distinct from old then
    return new;
  end if;
  -- The one change allowed: a registered record becomes cancelled; every other column stays.
  if old.estado = 'registrada'
     and new.estado = 'anulada'
     and new.anulada_en is not null
     and (to_jsonb(new) - 'estado' - 'anulada_en') = (to_jsonb(old) - 'estado' - 'anulada_en') then
    return new;
  end if;
  raise exception 'Una % registrada solo puede anularse.', tg_argv[0]
    using errcode = 'check_violation';
end;
$$;

create trigger ventas_solo_anular
  before update on public.ventas
  for each row execute function public.solo_anular('venta');

create trigger compras_solo_anular
  before update on public.compras
  for each row execute function public.solo_anular('compra');

-- Not callable through the API: a trigger needs no EXECUTE grant to fire.
revoke execute on function public.solo_anular() from public, anon, authenticated;
