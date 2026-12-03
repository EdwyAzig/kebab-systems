-- Installazione unica della piattaforma. Nessuna configurazione per singolo locale.
-- Prezzi e ricette sono già verificati dal server; qui si serializzano catalogo,
-- capacità e numerazione. La funzione è eseguibile solo dalla service role.
create or replace function public.commit_restaurant_order(
  p_owner text, p_hash text, p_settings text, p_order jsonb, p_scheduled boolean
) returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  saved_settings text;
  existing public.demo_orders%rowtype;
  next_number integer;
  used_slots integer;
  result jsonb;
  pickup_at timestamptz;
  day_start timestamptz;
  day_end timestamptz;
  slot_minutes integer;
begin
  select value into saved_settings from public.restaurant_settings where owner_id = p_owner for update;
  if not found then raise exception using errcode = 'P0001', message = 'Locale non configurato'; end if;
  select * into existing from public.demo_orders where owner_id = p_owner and idempotency_key = p_order->>'idempotencyKey';
  if found then
    if existing.request_hash <> p_hash then raise exception using errcode = 'P0001', message = 'Conferma già utilizzata'; end if;
    return existing.payload::jsonb || jsonb_build_object('status', existing.status, 'version', existing.version);
  end if;
  if saved_settings::jsonb <> p_settings::jsonb or not coalesce((saved_settings::jsonb->>'acceptingOrders')::boolean,false) then
    raise exception using errcode = 'P0001', message = 'Il menù è cambiato o gli ordini sono in pausa';
  end if;
  pickup_at := (p_order->>'pickup')::timestamptz;
  if p_scheduled then
    slot_minutes := (saved_settings::jsonb->>'slotMinutes')::integer;
    select count(*) into used_slots from public.demo_orders
      where owner_id = p_owner and status <> 'rejected'
      and (payload::jsonb->>'pickup')::timestamptz >= pickup_at
      and (payload::jsonb->>'pickup')::timestamptz < pickup_at + make_interval(mins => slot_minutes);
    if used_slots >= (saved_settings::jsonb->>'ordersPerSlot')::integer then
      raise exception using errcode = 'P0001', message = 'La fascia di ritiro è appena terminata';
    end if;
  end if;
  day_start := date_trunc('day',(p_order->>'createdAt')::timestamptz at time zone 'Europe/Rome') at time zone 'Europe/Rome';
  day_end := ((day_start at time zone 'Europe/Rome')::date + 1)::timestamp at time zone 'Europe/Rome';
  select coalesce(max((payload::jsonb->>'pickupNumber')::integer),0)+1 into next_number from public.demo_orders
    where owner_id = p_owner and created_at::timestamptz >= day_start and created_at::timestamptz < day_end;
  result := p_order || jsonb_build_object('pickupNumber',next_number,'version',1);
  insert into public.demo_orders(id,owner_id,idempotency_key,request_hash,payload,status,version,created_at)
    values(result->>'id',p_owner,result->>'idempotencyKey',p_hash,result::text,result->>'status',1,result->>'createdAt');
  return result;
end;
$$;
revoke all on function public.commit_restaurant_order(text,text,text,jsonb,boolean) from public, anon, authenticated;
grant execute on function public.commit_restaurant_order(text,text,text,jsonb,boolean) to service_role;
revoke all on table public.restaurant_settings, public.demo_orders, public.platform_records from anon, authenticated;
grant select,insert,update,delete on table public.restaurant_settings, public.demo_orders, public.platform_records to service_role;
