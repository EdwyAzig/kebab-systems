import { liveWorkspace } from './workspace-scope';
import { getStore } from '@netlify/blobs';
import { mergeStoredSettings } from './catalog';
import type { Settings } from './catalog';
import { DomainError, quote } from './domain';
import type { CartLine, Order, OrderStatus, PaymentStatus } from './domain';
import { romeDayKey } from './order-display';
import { validatePickupChoice } from './pickup-slots';
import { quoteOrderForPlacement } from './order-benefits';
import { checkPacking, validatePacking } from './business-domain';
import { BusinessError, businessSettings } from './business-settings';

type StoredOrder = {
  id: string;
  idempotencyKey: string;
  requestHash: string;
  payload: Order;
  status: OrderStatus;
  version: number;
  createdAt: string;
};

function settingsStore() {
  return getStore('restaurant-settings');
}

function ordersStore() {
  return getStore({ name: 'demo-orders', consistency: 'strong' });
}

async function orderSnapshot(ownerId: string) {
  const entry = await ordersStore().getWithMetadata(ownerId, { type: 'json' });
  if (entry && !Array.isArray(entry.data)) throw new DomainError('Archivio ordini non leggibile.', 503);
  return { rows: (entry?.data ?? []) as StoredOrder[], etag: entry?.etag };
}

async function writeOrders(ownerId: string, rows: StoredOrder[], etag?: string) {
  const trimmed = [...rows]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 100);
  const result = await ordersStore().set(ownerId, JSON.stringify(trimmed), etag ? { onlyIfMatch: etag } : { onlyIfNew: true });
  if (!result.modified) throw new DomainError('La coda è cambiata durante il salvataggio. Riprova.', 409);
  return result.etag;
}

function hydrateOrder(row: StoredOrder): Order {
  return { ...row.payload, status: row.status, version: row.version };
}

export async function loadSettings(ownerId: string): Promise<Settings> {
  const settings = await readExistingSettings(ownerId);
  if (!settings) {
    const { buildDemoSeedSettings } = await import('./demo-seed');
    const seeded = buildDemoSeedSettings();
    await saveSettings(ownerId, seeded);
    return seeded;
  }
  const { looksLikeFullStarterMenu, buildDemoSeedSettings } = await import('./demo-seed');
  if (looksLikeFullStarterMenu(settings)) {
    const seeded = buildDemoSeedSettings();
    await saveSettings(ownerId, seeded);
    return seeded;
  }
  return settings;
}

export async function readExistingSettings(ownerId: string): Promise<Settings | null> {
  const raw = await settingsStore().get(ownerId, { type: 'text' });
  return raw ? mergeStoredSettings(JSON.parse(raw) as Settings) : null;
}

export async function saveSettings(ownerId: string, value: Settings) {
  await settingsStore().set(ownerId, JSON.stringify(value));
}

function repairPickupNumbers(orders: Order[]): Order[] {
  const byDay = new Map<string, Order[]>();
  for (const order of orders) {
    const day = romeDayKey(order.createdAt);
    const list = byDay.get(day) ?? [];
    list.push(order);
    byDay.set(day, list);
  }
  for (const dayOrders of byDay.values()) {
    const chronological = [...dayOrders].sort(
      (a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id),
    );
    const seen = new Set<number>();
    let max = chronological.reduce(
      (m, o) => (typeof o.pickupNumber === 'number' ? Math.max(m, o.pickupNumber) : m),
      0,
    );
    for (const order of chronological) {
      const n = order.pickupNumber;
      if (typeof n === 'number' && n > 0 && !seen.has(n)) {
        seen.add(n);
        continue;
      }
      max += 1;
      order.pickupNumber = max;
      seen.add(max);
    }
  }
  return orders;
}

export async function listOrders(ownerId: string): Promise<Order[]> {
  const snapshot = await orderSnapshot(ownerId);
  let rows = snapshot.rows;
  if (rows.length === 0) {
    const { buildDemoSeedOrders } = await import('./demo-seed');
    rows = buildDemoSeedOrders(Date.now(), ownerId).map((order) => ({
      id: order.id,
      idempotencyKey: `seed-${order.id}`,
      requestHash: `seed-${order.id}`,
      payload: order,
      status: order.status,
      version: order.version,
      createdAt: order.createdAt,
    }));
    try { snapshot.etag = await writeOrders(ownerId, rows, snapshot.etag); } catch (error) { if (!(error instanceof DomainError) || error.status !== 409) throw error; return (await orderSnapshot(ownerId)).rows.map(hydrateOrder); }
  }
  const orders = repairPickupNumbers(rows.map(hydrateOrder));
  let dirty = false;
  for (const order of orders) {
    const row = rows.find((item) => item.id === order.id);
    if (!row) continue;
    if (row.payload.pickupNumber !== order.pickupNumber) {
      row.payload = { ...row.payload, pickupNumber: order.pickupNumber };
      dirty = true;
    }
  }
  if (dirty) { try { await writeOrders(ownerId, rows, snapshot.etag); } catch (error) { if (!(error instanceof DomainError) || error.status !== 409) throw error; } }
  return orders;
}

export async function createOrder(
  ownerId: string,
  data: {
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
  },
): Promise<Order> {
  if (typeof data.key !== 'string' || !/^[a-zA-Z0-9-]{16,80}$/.test(data.key)) throw new DomainError('Chiave ordine non valida.');
  if (typeof data.customerName !== 'string' || !data.customerName.trim() || data.customerName.length > 50) {
    throw new DomainError('Inserisci un nome fino a 50 caratteri.');
  }
  if (data.customerNote !== undefined && (typeof data.customerNote !== 'string' || data.customerNote.length > 160)) {
    throw new DomainError('La nota può contenere al massimo 160 caratteri.');
  }
  if (typeof data.pickup !== 'string' || !(data.pickup === 'asap' || !Number.isNaN(Date.parse(data.pickup)))) {
    throw new DomainError('Orario di ritiro non valido.');
  }
  if (data.channel !== undefined && !['web', 'counter'].includes(data.channel)) throw new DomainError('Canale ordine non valido.');
  const customerNote = data.customerNote?.trim() ? data.customerNote.trim() : undefined;
  const hashBuffer = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(
      JSON.stringify({
        lines: data.lines,
        customerName: data.customerName.trim(),
        customerNote: customerNote ?? '',
        pickup: data.pickup,
        expectedTotalCents: data.expectedTotalCents,
        channel: data.channel ?? 'web',
        customerId: data.customerId ?? '', accessCustomerId: data.accessCustomerId ?? '', paymentProvider: data.paymentProvider ?? '', paymentMode: data.paymentMode ?? '', promotionCode: data.promotionCode ?? '', rewardCode: data.rewardCode ?? '',
      }),
    ),
  );
  const requestHash = [...new Uint8Array(hashBuffer)].map((b) => b.toString(16).padStart(2, '0')).join('');
  const snapshot = await orderSnapshot(ownerId);
  const rows = snapshot.rows;
  const existing = rows.find((row) => row.idempotencyKey === data.key);
  if (existing) {
    if (existing.requestHash !== requestHash) throw new DomainError('Questa conferma è già associata a un altro ordine.', 409);
    return hydrateOrder(existing);
  }
  const settings = await loadSettings(ownerId);
  const priced = await quoteOrderForPlacement(ownerId, settings, data, rows.map(hydrateOrder));
  if (data.expectedTotalCents !== priced.totalCents) {
    throw new DomainError('Il menu è cambiato: aggiorna il carrello prima di confermare.', 409);
  }
  const orders = rows.map(hydrateOrder);
  let pickupAt: string;
  try {
    pickupAt = validatePickupChoice(settings, data.pickup, orders);
  } catch (error) {
    throw new DomainError(error instanceof Error ? error.message : 'Orario di ritiro non valido.', 409);
  }
  const createdAt = new Date().toISOString();
  const pickupNumber = 1 + rows.filter(row => romeDayKey(row.createdAt) === romeDayKey(createdAt)).reduce((max,row) => Math.max(max, row.payload.pickupNumber ?? 0), 0);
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
  if (rows.some((row) => row.idempotencyKey === data.key)) {
    throw new DomainError('Conferma in conflitto: controlla gli ordini prima di riprovare.', 409);
  }
  rows.unshift({
    id: order.id,
    idempotencyKey: data.key,
    requestHash,
    payload: order,
    status: order.status,
    version: 1,
    createdAt,
  });
  await writeOrders(ownerId, rows, snapshot.etag);
  return order;
}

async function mutateOrder(
  ownerId: string,
  id: string,
  version: number,
  mutate: (order: Order, status: OrderStatus) => Order | void,
) {
  for (let attempt = 0; attempt < 3; attempt++) {
  const snapshot = await orderSnapshot(ownerId);
  const rows = snapshot.rows;
  const index = rows.findIndex((row) => row.id === id);
  if (index < 0) throw new DomainError('Ordine non trovato.', 404);
  const row = rows[index]!;
  if (row.version !== version) throw new DomainError('Ordine aggiornato da un altro dispositivo. Ricarica la schermata.', 409);
  const order = { ...row.payload, status: row.status, version: row.version };
  const result = mutate(order, row.status) ?? order;
  rows[index] = {
    ...row,
    status: result.status,
    version: version + 1,
    payload: { ...result, version: version + 1 },
  };
  try { await writeOrders(ownerId, rows, snapshot.etag); return; }
  catch (error) { if (!(error instanceof DomainError) || error.status !== 409 || attempt === 2) throw error; }
  }
}

export async function updateOrder(
  ownerId: string,
  id: string,
  next: OrderStatus,
  version: number,
  rejectionReason?: string,
  options?: import('./order-transition').TransitionOptions,
) {
  const packingSettings = await loadSettings(ownerId);
  const { checkOrderTransition } = await import('./order-transition');
  await mutateOrder(ownerId, id, version, (order, previous) => {
    checkPacking(order, next, packingSettings);
    checkOrderTransition(order, next, options);
    if (next === 'rejected') {
      if (typeof rejectionReason !== 'string' || rejectionReason.trim().length < 3 || rejectionReason.length > 160) {
        throw new DomainError('Inserisci il motivo del rifiuto.');
      }
      order.rejectionReason = rejectionReason.trim();
    }
    const at = new Date().toISOString();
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
    return order;
  });
}

export async function updateOrderPickup(ownerId: string, id: string, version: number, pickup: string) {
  if (typeof pickup !== 'string' || Number.isNaN(Date.parse(pickup))) throw new DomainError('Orario di ritiro non valido.');
  const pickupTime = new Date(pickup).getTime();
  const now = Date.now();
  if (pickupTime < now - 5 * 60_000 || pickupTime > now + 6 * 60 * 60_000) {
    throw new DomainError('Scegli un orario di ritiro entro le prossime sei ore.');
  }
  await mutateOrder(ownerId, id, version, (order, status) => {
    if (['collected', 'rejected'].includes(status)) throw new DomainError('Non puoi modificare il ritiro di un ordine chiuso.', 409);
    order.pickup = new Date(pickup).toISOString();
    return order;
  });
}

export async function updatePaymentStatus(ownerId: string, id: string, version: number, paymentStatus: PaymentStatus) {
  if (!['unpaid', 'paid', 'refunded'].includes(paymentStatus)) throw new DomainError('Stato pagamento non valido.');
  await mutateOrder(ownerId, id, version, (order) => {
    order.paymentStatus = paymentStatus;
    return order;
  });
}

export async function updatePrepDone(ownerId: string, id: string, version: number, prepDone: number[]) {
  if (!Array.isArray(prepDone) || prepDone.length > 40 || !prepDone.every((n) => Number.isInteger(n) && n >= 0 && n < 40)) {
    throw new DomainError('Progresso preparazione non valido.');
  }
  const unique = [...new Set(prepDone)].sort((a, b) => a - b);
  await mutateOrder(ownerId, id, version, (order, status) => {
    if (!['received', 'preparing'].includes(status)) {
      throw new DomainError('Puoi aggiornare i prodotti solo mentre l’ordine è in lavorazione.', 409);
    }
    if (unique.some((index) => index >= order.lines.length)) throw new DomainError('Prodotto non presente nell’ordine.');
    order.prepDone = unique;
    return order;
  });
}
export async function updatePacking(ownerId: string, id: string, version: number, checked: number[], accessories: boolean) {
  if (!businessSettings(await loadSettings(ownerId)).packing.enabled) throw new BusinessError('Il confezionamento è disattivato.', 409);
  await mutateOrder(ownerId, id, version, order => { Object.assign(order, validatePacking(order, checked, accessories)); });
}
