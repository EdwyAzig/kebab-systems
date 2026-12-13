import { liveWorkspace } from './workspace-scope';
import { getSupabase } from '../db/supabase';
import { mergeStoredSettings } from './catalog';
import type { Settings } from './catalog';
import { DomainError } from './domain';
import type { CartLine, Order, OrderStatus, PaymentStatus } from './domain';
import { romeDayKey } from './order-display';
import { validatePickupChoice } from './pickup-slots';
import { quoteOrderForPlacement } from './order-benefits';
import { checkPacking, validatePacking } from './business-domain';
import { BusinessError, businessSettings } from './business-settings';

type OrderRow = {
  id: string;
  owner_id: string;
  idempotency_key: string;
  request_hash: string;
  payload: string;
  status: string;
  version: number;
  created_at: string;
};

function db() {
  return getSupabase();
}

function fail(error: { message?: string } | null, fallback: string): never {
  throw new DomainError(fallback, 503);
}

function hydrateOrder(row: Pick<OrderRow, 'payload' | 'status' | 'version'>): Order {
  const order = JSON.parse(row.payload) as Order;
  return { ...order, status: row.status as OrderStatus, version: row.version };
}

export async function findOrder(ownerId: string, id: string): Promise<Order | undefined> {
  if (!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id)) return undefined;
  const { data, error } = await db().from('demo_orders').select('payload,status,version').eq('id', id).eq('owner_id', ownerId).maybeSingle();
  if (error) fail(error, 'Ordine non leggibile.');
  return data ? hydrateOrder(data as OrderRow) : undefined;
}

export async function ordersForExport(ownerId: string, since: string, until: string) {
  const orders: Order[] = [];
  for (let offset = 0; ; offset += 250) {
    const { data, error } = await db().from('demo_orders').select('payload,status,version').eq('owner_id', ownerId)
      .gte('created_at', since).lt('created_at', until).order('created_at').order('id').range(offset, offset + 249);
    if (error) fail(error, 'Esportazione ordini non riuscita.');
    const batch = data as OrderRow[];
    orders.push(...batch.map(hydrateOrder));
    if (batch.length < 250) return orders;
    if (orders.length >= 10000) throw new DomainError('Seleziona un intervallo più breve.', 413);
  }
}

export async function loadSettings(ownerId: string): Promise<Settings> {
  const { data, error } = await db().from('restaurant_settings').select('value').eq('owner_id', ownerId).maybeSingle();
  if (error) fail(error, 'Impostazioni non leggibili da Supabase.');
  if (!data) {
    if (liveWorkspace()) throw new DomainError('Completa prima la configurazione del locale.', 409);
    const { buildDemoSeedSettings } = await import('./demo-seed');
    const seeded = buildDemoSeedSettings();
    await saveSettings(ownerId, seeded);
    return seeded;
  }
  return mergeStoredSettings(JSON.parse(data.value) as Settings);
}

export async function saveSettings(ownerId: string, value: Settings) {
  const { error } = await db().from('restaurant_settings').upsert({
    owner_id: ownerId,
    value: JSON.stringify(value),
    updated_at: new Date().toISOString(),
  });
  if (error) fail(error, 'Salvataggio impostazioni su Supabase non riuscito.');
}

export async function initializeSettings(ownerId: string, value: Settings) {
  const { error } = await db().from('restaurant_settings').upsert({ owner_id: ownerId, value: JSON.stringify(value), updated_at: new Date().toISOString() }, { onConflict: 'owner_id', ignoreDuplicates: true });
  if (error) fail(error, 'Creazione impostazioni su Supabase non riuscita.');
}

export async function listOrders(ownerId: string): Promise<Order[]> {
  if (liveWorkspace()) {
    const orders = () => db().from('demo_orders').select('payload,status,version').eq('owner_id', ownerId).order('created_at', { ascending: false });
    const [active, history] = await Promise.all([
      orders().in('status', ['received', 'preparing', 'ready']).limit(1000),
      orders().in('status', ['collected', 'rejected']).limit(100),
    ]);
    if (active.error || history.error) fail(active.error ?? history.error, 'Ordini non leggibili da Supabase.');
    return [...(active.data ?? []), ...(history.data ?? [])].map(hydrateOrder).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
  let { data: rows, error } = await db()
    .from('demo_orders')
    .select('*')
    .eq('owner_id', ownerId)
    .order('created_at', { ascending: false })
    .limit(100);
  if (error) fail(error, 'Ordini non leggibili da Supabase.');
  if (!rows?.length) {
    const { buildDemoSeedOrders } = await import('./demo-seed');
    for (const order of buildDemoSeedOrders()) {
      await db().from('demo_orders').upsert({
        id: order.id,
        owner_id: ownerId,
        idempotency_key: `seed-${order.id}`,
        request_hash: `seed-${order.id}`,
        payload: JSON.stringify(order),
        status: order.status,
        version: order.version,
        created_at: order.createdAt,
      }, { onConflict: 'id', ignoreDuplicates: true });
    }
    ({ data: rows, error } = await db()
      .from('demo_orders')
      .select('*')
      .eq('owner_id', ownerId)
      .order('created_at', { ascending: false })
      .limit(100));
    if (error) fail(error, 'Ordini non leggibili da Supabase.');
  }
  const typed = (rows ?? []) as OrderRow[];
  const orders = typed.map(hydrateOrder);
  await backfillPickupNumbers(ownerId, typed, orders);
  await repairDuplicatePickupNumbers(ownerId, typed, orders);
  return orders;
}

async function updatePayload(ownerId: string, id: string, payload: Order) {
  const { error } = await db().from('demo_orders').update({ payload: JSON.stringify(payload) }).eq('id', id).eq('owner_id', ownerId);
  if (error) fail(error, 'Aggiornamento ordine su Supabase non riuscito.');
}

async function backfillPickupNumbers(ownerId: string, rows: OrderRow[], orders: Order[]) {
  const byDay = new Map<string, Order[]>();
  for (const order of orders) {
    const day = romeDayKey(order.createdAt);
    const list = byDay.get(day) ?? [];
    list.push(order);
    byDay.set(day, list);
  }
  for (const dayOrders of byDay.values()) {
    const chronological = [...dayOrders].sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id));
    let maxAssigned = chronological.reduce((max, order) => typeof order.pickupNumber === 'number' ? Math.max(max, order.pickupNumber) : max, 0);
    let next = maxAssigned;
    for (const order of chronological) {
      if (typeof order.pickupNumber === 'number' && order.pickupNumber > 0) continue;
      next += 1;
      order.pickupNumber = next;
      const row = rows.find(item => item.id === order.id);
      if (!row) continue;
      await updatePayload(ownerId, order.id, { ...(JSON.parse(row.payload) as Order), pickupNumber: next });
    }
  }
}

async function nextPickupNumber(ownerId: string, createdAt: string): Promise<number> {
  const day = romeDayKey(createdAt);
  const { data: rows, error } = await db().from('demo_orders').select('payload').eq('owner_id', ownerId).order('created_at', { ascending: false }).limit(500);
  if (error) fail(error, 'Numerazione ritiro non disponibile.');
  const used = new Set<number>();
  let max = 0;
  for (const row of rows ?? []) {
    const order = JSON.parse(row.payload) as Order;
    if (romeDayKey(order.createdAt) !== day) continue;
    if (typeof order.pickupNumber === 'number' && order.pickupNumber > 0) {
      used.add(order.pickupNumber);
      if (order.pickupNumber > max) max = order.pickupNumber;
    }
  }
  let candidate = max + 1;
  while (used.has(candidate)) candidate += 1;
  return candidate;
}

async function repairDuplicatePickupNumbers(ownerId: string, rows: OrderRow[], orders: Order[]) {
  const byDay = new Map<string, Order[]>();
  for (const order of orders) {
    const day = romeDayKey(order.createdAt);
    const list = byDay.get(day) ?? [];
    list.push(order);
    byDay.set(day, list);
  }
  for (const dayOrders of byDay.values()) {
    const chronological = [...dayOrders].sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id));
    const seen = new Set<number>();
    let max = chronological.reduce((m, o) => (typeof o.pickupNumber === 'number' ? Math.max(m, o.pickupNumber) : m), 0);
    for (const order of chronological) {
      const n = order.pickupNumber;
      if (typeof n === 'number' && n > 0 && !seen.has(n)) {
        seen.add(n);
        continue;
      }
      max += 1;
      order.pickupNumber = max;
      seen.add(max);
      const row = rows.find(item => item.id === order.id);
      if (!row) continue;
      await updatePayload(ownerId, order.id, { ...(JSON.parse(row.payload) as Order), pickupNumber: max });
    }
  }
}

export async function createOrder(ownerId: string, data: {
  lines: CartLine[];
  customerName: string;
  pickup: string;
  expectedTotalCents: number;
  key: string;
  channel?: 'web' | 'counter';
  customerNote?: string;
  customerId?: string;
    accessCustomerId?: string;
    paymentProvider?: Order['paymentProvider'];
    paymentMode?: Order['paymentMode'];
  promotionCode?: string;
  rewardCode?: string;
}): Promise<Order> {
  if (typeof data.key !== 'string' || !/^[a-zA-Z0-9-]{16,80}$/.test(data.key)) throw new DomainError('Chiave ordine non valida.');
  if (typeof data.customerName !== 'string' || !data.customerName.trim() || data.customerName.length > 50) throw new DomainError('Inserisci un nome fino a 50 caratteri.');
  if (data.customerNote !== undefined && (typeof data.customerNote !== 'string' || data.customerNote.length > 160)) {
    throw new DomainError('La nota può contenere al massimo 160 caratteri.');
  }
  if (typeof data.pickup !== 'string' || !(data.pickup === 'asap' || !Number.isNaN(Date.parse(data.pickup)))) {
    throw new DomainError('Orario di ritiro non valido.');
  }
  if (data.channel !== undefined && !['web', 'counter'].includes(data.channel)) throw new DomainError('Canale ordine non valido.');
  const customerNote = data.customerNote?.trim() ? data.customerNote.trim() : undefined;
  const hashBuffer = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify({
    lines: data.lines,
    customerName: data.customerName.trim(),
    customerNote: customerNote ?? '',
    pickup: data.pickup,
    expectedTotalCents: data.expectedTotalCents,
    channel: data.channel ?? 'web',
    customerId: data.customerId ?? '', accessCustomerId: data.accessCustomerId ?? '', paymentProvider: data.paymentProvider ?? '', paymentMode: data.paymentMode ?? '', promotionCode: data.promotionCode ?? '', rewardCode: data.rewardCode ?? '',
  })));
  const requestHash = [...new Uint8Array(hashBuffer)].map(b => b.toString(16).padStart(2, '0')).join('');
  const findExisting = async () => {
    const { data: row, error } = await db().from('demo_orders').select('*').eq('owner_id', ownerId).eq('idempotency_key', data.key).maybeSingle();
    if (error) fail(error, 'Verifica conferma non riuscita.');
    return row as OrderRow | null;
  };
  const existing = await findExisting();
  if (existing) {
    if (existing.request_hash !== requestHash) throw new DomainError('Questa conferma è già associata a un altro ordine.', 409);
    return hydrateOrder(existing);
  }
  const { data: snapshot, error: snapshotError } = await db().from('restaurant_settings').select('value').eq('owner_id', ownerId).single();
  if (snapshotError || !snapshot) fail(snapshotError, 'Impostazioni non disponibili.');
  const settings = mergeStoredSettings(JSON.parse(snapshot.value) as Settings);
  const orders = await listOrders(ownerId);
  const priced = await quoteOrderForPlacement(ownerId, settings, data, orders);
  if (data.expectedTotalCents !== priced.totalCents) throw new DomainError('Il menu è cambiato: aggiorna il carrello prima di confermare.', 409);
  let pickupAt: string;
  try {
    pickupAt = validatePickupChoice(settings, data.pickup, orders);
  } catch (error) {
    throw new DomainError(error instanceof Error ? error.message : 'Orario di ritiro non valido.', 409);
  }
  const createdAt = new Date().toISOString();
  const pickupNumber = liveWorkspace() ? 0 : await nextPickupNumber(ownerId, createdAt);
  const order: Order = {
    accessCustomerId: data.accessCustomerId,
    paymentProvider: data.paymentProvider,
    paymentMode: data.paymentMode,
    idempotencyKey: data.key,
    id: crypto.randomUUID(),
    code: `A${crypto.randomUUID().slice(0, 5).toUpperCase()}`,
    pickupNumber,
    createdAt,
    status: 'received',
    paymentStatus: 'unpaid',
    statusAt: { received: createdAt },
    ...priced,
    customerName: data.customerName.trim(),
    ...(customerNote ? { customerNote } : {}),
    pickup: pickupAt,
    version: 1,
    channel: data.channel ?? 'web',
  };
  if (liveWorkspace()) {
    const { data: committed, error: commitError } = await db().rpc('commit_restaurant_order', { p_owner: ownerId, p_hash: requestHash, p_settings: snapshot.value, p_order: order, p_scheduled: data.pickup !== 'asap' });
    if (commitError) throw new DomainError(commitError.code === 'P0001' ? commitError.message : 'La piattaforma deve completare l’installazione del database prima di aprire gli ordini.', commitError.code === 'P0001' ? 409 : 503);
    return committed as Order;
  }
  const { error } = await db().from('demo_orders').insert({
    id: order.id,
    owner_id: ownerId,
    idempotency_key: data.key,
    request_hash: requestHash,
    payload: JSON.stringify(order),
    status: order.status,
    version: 1,
    created_at: createdAt,
  });
  if (error) {
    const again = await findExisting();
    if (again && again.request_hash === requestHash) return hydrateOrder(again);
    fail(error, 'Creazione ordine su Supabase non riuscita.');
  }
  const saved = await findExisting();
  if (!saved || saved.request_hash !== requestHash) throw new DomainError('Conferma in conflitto: controlla gli ordini prima di riprovare.', 409);
  return hydrateOrder(saved);
}

async function loadOrderRow(ownerId: string, id: string) {
  const { data, error } = await db().from('demo_orders').select('*').eq('id', id).eq('owner_id', ownerId).maybeSingle();
  if (error) fail(error, 'Ordine non leggibile.');
  if (!data) throw new DomainError('Ordine non trovato.', 404);
  return data as OrderRow;
}

async function commitOrder(ownerId: string, id: string, version: number, patch: { status?: string; payload: Order }) {
  const query = db().from('demo_orders').update({
    ...(patch.status ? { status: patch.status } : {}),
    version: version + 1,
    payload: JSON.stringify(patch.payload),
  }).eq('id', id).eq('owner_id', ownerId).eq('version', version).select('id');
  const { data, error } = await query;
  if (error) fail(error, 'Aggiornamento ordine non riuscito.');
  if (!data?.length) throw new DomainError('Ordine aggiornato contemporaneamente. Riprova dopo il caricamento.', 409);
}

export async function updateOrder(ownerId: string, id: string, next: OrderStatus, version: number, rejectionReason?: string, options?: import('./order-transition').TransitionOptions) {
  const row = await loadOrderRow(ownerId, id);
  if (row.version !== version) throw new DomainError('Ordine aggiornato da un altro dispositivo. Ricarica la schermata.', 409);
  const order = JSON.parse(row.payload) as Order;
  const { checkOrderTransition } = await import('./order-transition');
  checkOrderTransition(order, next, options);
  checkPacking(order, next, await loadSettings(ownerId));
  if (next === 'rejected') {
    if (typeof rejectionReason !== 'string' || rejectionReason.trim().length < 3 || rejectionReason.length > 160) throw new DomainError('Inserisci il motivo del rifiuto.');
    order.rejectionReason = rejectionReason.trim();
  }
  const at = new Date().toISOString();
  const previous = row.status as OrderStatus;
  if (next === 'received' && previous === 'preparing') {
    const { preparing: _p, ready: _r, collected: _c, ...keep } = order.statusAt ?? {};
    order.statusAt = { ...keep, received: keep.received ?? at };
  } else if (next === 'preparing' && previous === 'ready') {
    const { ready: _r, collected: _c, ...keep } = order.statusAt ?? {};
    order.statusAt = { ...keep, preparing: keep.preparing ?? at };
  } else {
    order.statusAt = { ...(order.statusAt ?? {}), [next]: at };
  }
  order.status = next;
  await commitOrder(ownerId, id, version, { status: next, payload: order });
}

export async function updateOrderPickup(ownerId: string, id: string, version: number, pickup: string) {
  if (typeof pickup !== 'string' || Number.isNaN(Date.parse(pickup))) throw new DomainError('Orario di ritiro non valido.');
  const pickupTime = new Date(pickup).getTime();
  const now = Date.now();
  if (pickupTime < now - 5 * 60_000 || pickupTime > now + 6 * 60 * 60_000) throw new DomainError('Scegli un orario di ritiro entro le prossime sei ore.');
  const row = await loadOrderRow(ownerId, id);
  if (row.version !== version) throw new DomainError('Ordine aggiornato da un altro dispositivo. Ricarica la schermata.', 409);
  if (['collected', 'rejected'].includes(row.status)) throw new DomainError('Non puoi modificare il ritiro di un ordine chiuso.', 409);
  const order = JSON.parse(row.payload) as Order;
  order.pickup = new Date(pickup).toISOString();
  await commitOrder(ownerId, id, version, { payload: order });
}

export async function updatePaymentStatus(ownerId: string, id: string, version: number, paymentStatus: PaymentStatus) {
  if (!['unpaid', 'paid', 'refunded'].includes(paymentStatus)) throw new DomainError('Stato pagamento non valido.');
  const row = await loadOrderRow(ownerId, id);
  if (row.version !== version) throw new DomainError('Ordine aggiornato da un altro dispositivo. Ricarica la schermata.', 409);
  const order = JSON.parse(row.payload) as Order;
  order.paymentStatus = paymentStatus;
  await commitOrder(ownerId, id, version, { payload: order });
}

export async function updatePrepDone(ownerId: string, id: string, version: number, prepDone: number[]) {
  if (!Array.isArray(prepDone) || prepDone.length > 40 || !prepDone.every(n => Number.isInteger(n) && n >= 0 && n < 40)) {
    throw new DomainError('Progresso preparazione non valido.');
  }
  const unique = [...new Set(prepDone)].sort((a, b) => a - b);
  const row = await loadOrderRow(ownerId, id);
  if (row.version !== version) throw new DomainError('Ordine aggiornato da un altro dispositivo. Ricarica la schermata.', 409);
  if (!['received', 'preparing'].includes(row.status)) throw new DomainError('Puoi aggiornare i prodotti solo mentre l’ordine è in lavorazione.', 409);
  const order = JSON.parse(row.payload) as Order;
  if (unique.some(index => index >= order.lines.length)) throw new DomainError('Prodotto non presente nell’ordine.');
  order.prepDone = unique;
  await commitOrder(ownerId, id, version, { payload: order });
}

export async function updatePacking(ownerId: string, id: string, version: number, checked: number[], accessories: boolean) {
  if (!businessSettings(await loadSettings(ownerId)).packing.enabled) throw new BusinessError('Il confezionamento è disattivato.', 409);
  const row = await loadOrderRow(ownerId, id);
  if (row.version !== version) throw new DomainError('Ordine aggiornato da un altro dispositivo. Ricarica.', 409);
  const order = hydrateOrder(row);
  const packing = validatePacking(order, checked, accessories);
  await commitOrder(ownerId, id, version, { payload: { ...order, ...packing } });
}
