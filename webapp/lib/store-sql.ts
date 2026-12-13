import { liveWorkspace } from './workspace-scope';
import { eq, and, desc } from 'drizzle-orm';
import { getDb } from '../db/d1';
import { demoOrders, restaurantSettings } from '../db/schema';
import { mergeStoredSettings } from './catalog';
import type { Settings } from './catalog';
import { DomainError, quote } from './domain';
import type { CartLine, Order, OrderStatus, PaymentStatus } from './domain';
import { romeDayKey } from './order-display';
import { validatePickupChoice } from './pickup-slots';
import { quoteOrderForPlacement } from './order-benefits';
import { checkPacking, validatePacking } from './business-domain';
import { BusinessError, businessSettings } from './business-settings';

export async function loadSettings(ownerId: string): Promise<Settings> {
  const rows = await getDb().select().from(restaurantSettings).where(eq(restaurantSettings.ownerId, ownerId)).limit(1);
  if (!rows[0]) {
    if (liveWorkspace()) throw new DomainError('Completa prima la configurazione del locale.', 409);
    const { buildDemoSeedSettings } = await import('./demo-seed');
    const seeded = buildDemoSeedSettings();
    await saveSettings(ownerId, seeded);
    return seeded;
  }
  return mergeStoredSettings(JSON.parse(rows[0].value) as Settings);
}

export async function saveSettings(ownerId: string, value: Settings) {
  await getDb().insert(restaurantSettings).values({ ownerId, value: JSON.stringify(value), updatedAt: new Date().toISOString() }).onConflictDoUpdate({ target: restaurantSettings.ownerId, set: { value: JSON.stringify(value), updatedAt: new Date().toISOString() } });
}

function hydrateOrder(row: { payload: string; status: string; version: number }): Order {
  const order = JSON.parse(row.payload) as Order;
  return { ...order, status: row.status as OrderStatus, version: row.version };
}

export async function listOrders(ownerId: string): Promise<Order[]> {
  const db = getDb();
  let rows = await db.select().from(demoOrders).where(eq(demoOrders.ownerId, ownerId)).orderBy(desc(demoOrders.createdAt)).limit(100);
  if (rows.length === 0 && !liveWorkspace()) {
    const { buildDemoSeedOrders } = await import('./demo-seed');
    for (const order of buildDemoSeedOrders(Date.now(), ownerId)) {
      await db.insert(demoOrders).values({
        id: order.id,
        ownerId,
        idempotencyKey: `seed-${order.id}`,
        requestHash: `seed-${order.id}`,
        payload: JSON.stringify(order),
        status: order.status,
        version: order.version,
        createdAt: order.createdAt,
      }).onConflictDoNothing();
    }
    rows = await db.select().from(demoOrders).where(eq(demoOrders.ownerId, ownerId)).orderBy(desc(demoOrders.createdAt)).limit(100);
  }
  const orders = rows.map(hydrateOrder);
  await backfillPickupNumbers(ownerId, rows, orders);
  await repairDuplicatePickupNumbers(ownerId, rows, orders);
  return orders;
}

/** Assign daily pickup numbers to legacy demo orders that predate D26. */
async function backfillPickupNumbers(ownerId: string, rows: { id: string; payload: string; version: number }[], orders: Order[]) {
  const byDay = new Map<string, Order[]>();
  for (const order of orders) {
    const day = romeDayKey(order.createdAt);
    const list = byDay.get(day) ?? [];
    list.push(order);
    byDay.set(day, list);
  }
  const db = getDb();
  for (const dayOrders of byDay.values()) {
    const chronological = [...dayOrders].sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id));
    let maxAssigned = chronological.reduce((max, order) => typeof order.pickupNumber === 'number' ? Math.max(max, order.pickupNumber) : max, 0);
    let next = maxAssigned;
    for (const order of chronological) {
      if (typeof order.pickupNumber === 'number' && order.pickupNumber > 0) continue;
      next += 1;
      order.pickupNumber = next;
      const row = rows.find((item) => item.id === order.id);
      if (!row) continue;
      const payload = { ...(JSON.parse(row.payload) as Order), pickupNumber: next };
      await db.update(demoOrders).set({ payload: JSON.stringify(payload) }).where(and(eq(demoOrders.id, order.id), eq(demoOrders.ownerId, ownerId)));
    }
  }
}

async function nextPickupNumber(ownerId: string, createdAt: string): Promise<number> {
  const day = romeDayKey(createdAt);
  const rows = await getDb().select().from(demoOrders).where(eq(demoOrders.ownerId, ownerId)).orderBy(desc(demoOrders.createdAt)).limit(500);
  const used = new Set<number>();
  let max = 0;
  for (const row of rows) {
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

/** Repair duplicate daily pickup numbers (legacy race / concurrent creates). */
async function repairDuplicatePickupNumbers(ownerId: string, rows: { id: string; payload: string }[], orders: Order[]) {
  const byDay = new Map<string, Order[]>();
  for (const order of orders) {
    const day = romeDayKey(order.createdAt);
    const list = byDay.get(day) ?? [];
    list.push(order);
    byDay.set(day, list);
  }
  const db = getDb();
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
      const row = rows.find((item) => item.id === order.id);
      if (!row) continue;
      const payload = { ...(JSON.parse(row.payload) as Order), pickupNumber: max };
      await db.update(demoOrders).set({ payload: JSON.stringify(payload) }).where(and(eq(demoOrders.id, order.id), eq(demoOrders.ownerId, ownerId)));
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
  const requestHash = [...new Uint8Array(hashBuffer)].map((b) => b.toString(16).padStart(2, '0')).join('');
  const findExisting = async () => (await getDb().select().from(demoOrders).where(and(eq(demoOrders.ownerId, ownerId), eq(demoOrders.idempotencyKey, data.key))).limit(1))[0];
  const existing = await findExisting();
  if (existing) {
    if (existing.requestHash !== requestHash) throw new DomainError('Questa conferma è già associata a un altro ordine.', 409);
    return hydrateOrder(existing);
  }
  const settings = await loadSettings(ownerId);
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
  const pickupNumber = await nextPickupNumber(ownerId, createdAt);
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
  await getDb().insert(demoOrders).values({ id: order.id, ownerId, idempotencyKey: data.key, requestHash, payload: JSON.stringify(order), status: order.status, createdAt }).onConflictDoNothing();
  const saved = await findExisting();
  if (!saved || saved.requestHash !== requestHash) throw new DomainError('Conferma in conflitto: controlla gli ordini prima di riprovare.', 409);
  return hydrateOrder(saved);
}

export async function updateOrder(ownerId: string, id: string, next: OrderStatus, version: number, rejectionReason?: string, options?: import('./order-transition').TransitionOptions) {
  const db = getDb();
  const row = (await db.select().from(demoOrders).where(and(eq(demoOrders.id, id), eq(demoOrders.ownerId, ownerId))).limit(1))[0];
  if (!row) throw new DomainError('Ordine non trovato.', 404);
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
  const changed = await db.update(demoOrders).set({ status: next, version: version + 1, payload: JSON.stringify(order) }).where(and(eq(demoOrders.id, id), eq(demoOrders.ownerId, ownerId), eq(demoOrders.version, version))).returning({ id: demoOrders.id });
  if (!changed.length) throw new DomainError('Ordine aggiornato contemporaneamente. Riprova dopo il caricamento.', 409);
}

export async function updateOrderPickup(ownerId: string, id: string, version: number, pickup: string) {
  if (typeof pickup !== 'string' || Number.isNaN(Date.parse(pickup))) throw new DomainError('Orario di ritiro non valido.');
  const pickupTime = new Date(pickup).getTime();
  const now = Date.now();
  if (pickupTime < now - 5 * 60_000 || pickupTime > now + 6 * 60 * 60_000) throw new DomainError('Scegli un orario di ritiro entro le prossime sei ore.');
  const db = getDb();
  const row = (await db.select().from(demoOrders).where(and(eq(demoOrders.id, id), eq(demoOrders.ownerId, ownerId))).limit(1))[0];
  if (!row) throw new DomainError('Ordine non trovato.', 404);
  if (row.version !== version) throw new DomainError('Ordine aggiornato da un altro dispositivo. Ricarica la schermata.', 409);
  if (['collected', 'rejected'].includes(row.status)) throw new DomainError('Non puoi modificare il ritiro di un ordine chiuso.', 409);
  const order = JSON.parse(row.payload) as Order;
  order.pickup = new Date(pickup).toISOString();
  const changed = await db.update(demoOrders).set({ version: version + 1, payload: JSON.stringify(order) }).where(and(eq(demoOrders.id, id), eq(demoOrders.ownerId, ownerId), eq(demoOrders.version, version))).returning({ id: demoOrders.id });
  if (!changed.length) throw new DomainError('Ordine aggiornato contemporaneamente. Riprova dopo il caricamento.', 409);
}

export async function updatePaymentStatus(ownerId: string, id: string, version: number, paymentStatus: PaymentStatus) {
  if (!['unpaid', 'paid', 'refunded'].includes(paymentStatus)) throw new DomainError('Stato pagamento non valido.');
  const db = getDb();
  const row = (await db.select().from(demoOrders).where(and(eq(demoOrders.id, id), eq(demoOrders.ownerId, ownerId))).limit(1))[0];
  if (!row) throw new DomainError('Ordine non trovato.', 404);
  if (row.version !== version) throw new DomainError('Ordine aggiornato da un altro dispositivo. Ricarica la schermata.', 409);
  const order = JSON.parse(row.payload) as Order;
  order.paymentStatus = paymentStatus;
  const changed = await db.update(demoOrders).set({ version: version + 1, payload: JSON.stringify(order) }).where(and(eq(demoOrders.id, id), eq(demoOrders.ownerId, ownerId), eq(demoOrders.version, version))).returning({ id: demoOrders.id });
  if (!changed.length) throw new DomainError('Ordine aggiornato contemporaneamente. Riprova dopo il caricamento.', 409);
}

export async function updatePrepDone(ownerId: string, id: string, version: number, prepDone: number[]) {
  if (!Array.isArray(prepDone) || prepDone.length > 40 || !prepDone.every((n) => Number.isInteger(n) && n >= 0 && n < 40)) {
    throw new DomainError('Progresso preparazione non valido.');
  }
  const unique = [...new Set(prepDone)].sort((a, b) => a - b);
  const db = getDb();
  const row = (await db.select().from(demoOrders).where(and(eq(demoOrders.id, id), eq(demoOrders.ownerId, ownerId))).limit(1))[0];
  if (!row) throw new DomainError('Ordine non trovato.', 404);
  if (row.version !== version) throw new DomainError('Ordine aggiornato da un altro dispositivo. Ricarica la schermata.', 409);
  if (!['received', 'preparing'].includes(row.status)) throw new DomainError('Puoi aggiornare i prodotti solo mentre l’ordine è in lavorazione.', 409);
  const order = JSON.parse(row.payload) as Order;
  if (unique.some((index) => index >= order.lines.length)) throw new DomainError('Prodotto non presente nell’ordine.');
  order.prepDone = unique;
  const changed = await db.update(demoOrders).set({ version: version + 1, payload: JSON.stringify(order) }).where(and(eq(demoOrders.id, id), eq(demoOrders.ownerId, ownerId), eq(demoOrders.version, version))).returning({ id: demoOrders.id });
  if (!changed.length) throw new DomainError('Ordine aggiornato contemporaneamente. Riprova dopo il caricamento.', 409);
}
export async function updatePacking(ownerId: string, id: string, version: number, checked: number[], accessories: boolean) {
  if (!businessSettings(await loadSettings(ownerId)).packing.enabled) throw new BusinessError('Il confezionamento è disattivato.', 409);
  const db = getDb();
  const row = (await db.select().from(demoOrders).where(and(eq(demoOrders.id, id), eq(demoOrders.ownerId, ownerId))).limit(1))[0];
  if (!row) throw new DomainError('Ordine non trovato.', 404);
  const order = hydrateOrder(row);
  const packing = validatePacking(order, checked, accessories);
  const changed = await db.update(demoOrders).set({ payload: JSON.stringify({ ...order, ...packing }), version: version + 1 }).where(and(eq(demoOrders.id, id), eq(demoOrders.ownerId, ownerId), eq(demoOrders.version, version))).returning({ id: demoOrders.id });
  if (!changed.length) throw new DomainError('Ordine aggiornato da un altro dispositivo. Ricarica.', 409);
}
