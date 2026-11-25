import { eq, and, desc } from 'drizzle-orm';
import { getDb } from '../db';
import { demoOrders, restaurantSettings } from '../db/schema';
import { defaultSettings, mergeStoredSettings } from './catalog';
import type { Settings } from './catalog';
import { DomainError, nextStatusAllowed, quote } from './domain';
import type { CartLine, Order, OrderStatus } from './domain';
export async function loadSettings(ownerId: string): Promise<Settings> {
  const rows = await getDb().select().from(restaurantSettings).where(eq(restaurantSettings.ownerId, ownerId)).limit(1);
  if (!rows[0]) return defaultSettings();
  const stored = JSON.parse(rows[0].value) as Settings;
  return mergeStoredSettings(stored);
}
export async function saveSettings(ownerId: string, value: Settings) {
  await getDb().insert(restaurantSettings).values({ ownerId, value: JSON.stringify(value), updatedAt: new Date().toISOString() }).onConflictDoUpdate({ target: restaurantSettings.ownerId, set: { value: JSON.stringify(value), updatedAt: new Date().toISOString() } });
}
export async function listOrders(ownerId: string): Promise<Order[]> {
  const rows = await getDb().select().from(demoOrders).where(eq(demoOrders.ownerId, ownerId)).orderBy(desc(demoOrders.createdAt)).limit(100);
  return rows.map((row) => ({ ...JSON.parse(row.payload), status: row.status, version: row.version }));
}
export async function createOrder(ownerId: string, data: { lines: CartLine[]; customerName: string; pickup: string; expectedTotalCents: number; key: string; channel?: 'web' | 'counter' }): Promise<Order> {
  if (typeof data.key !== 'string' || !/^[a-zA-Z0-9-]{16,80}$/.test(data.key)) throw new DomainError('Chiave ordine non valida.');
  if (typeof data.customerName !== 'string' || !data.customerName.trim() || data.customerName.length > 50) throw new DomainError('Inserisci un nome fino a 50 caratteri.');
  if (!['asap', '30', '45', '60'].includes(data.pickup)) throw new DomainError('Orario di ritiro non valido.');
  if (data.channel !== undefined && !['web', 'counter'].includes(data.channel)) throw new DomainError('Canale ordine non valido.');
  const hashBuffer = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify({ lines: data.lines, customerName: data.customerName.trim(), pickup: data.pickup, expectedTotalCents: data.expectedTotalCents, channel: data.channel ?? 'web' })));
  const requestHash = [...new Uint8Array(hashBuffer)].map((b) => b.toString(16).padStart(2, '0')).join('');
  const findExisting = async () => (await getDb().select().from(demoOrders).where(and(eq(demoOrders.ownerId, ownerId), eq(demoOrders.idempotencyKey, data.key))).limit(1))[0];
  const existing = await findExisting();
  if (existing) {
    if (existing.requestHash !== requestHash) throw new DomainError('Questa conferma è già associata a un altro ordine.', 409);
    return { ...JSON.parse(existing.payload), status: existing.status, version: existing.version };
  }
  const settings = await loadSettings(ownerId);
  const priced = quote(settings, data.lines);
  if (data.expectedTotalCents !== priced.totalCents) throw new DomainError('Il menu è cambiato: aggiorna il carrello prima di confermare.', 409);
  const createdAt = new Date().toISOString();
  const order: Order = { id: crypto.randomUUID(), code: `A${crypto.randomUUID().slice(0, 5).toUpperCase()}`, createdAt, status: 'received', paymentStatus: 'unpaid', ...priced, customerName: data.customerName.trim(), pickup: new Date(Date.now() + (data.pickup === 'asap' ? settings.preparationMinutes : Number(data.pickup)) * 60000).toISOString(), version: 1, channel: data.channel ?? 'web' };
  await getDb().insert(demoOrders).values({ id: order.id, ownerId, idempotencyKey: data.key, requestHash, payload: JSON.stringify(order), status: order.status, createdAt }).onConflictDoNothing();
  const saved = await findExisting();
  if (!saved || saved.requestHash !== requestHash) throw new DomainError('Conferma in conflitto: controlla gli ordini prima di riprovare.', 409);
  return { ...JSON.parse(saved.payload), status: saved.status, version: saved.version };
}
export async function updateOrder(ownerId: string, id: string, next: OrderStatus, version: number, rejectionReason?: string) {
  const db = getDb();
  const row = (await db.select().from(demoOrders).where(and(eq(demoOrders.id, id), eq(demoOrders.ownerId, ownerId))).limit(1))[0];
  if (!row) throw new DomainError('Ordine non trovato.', 404);
  if (row.version !== version) throw new DomainError('Ordine aggiornato da un altro dispositivo. Ricarica la schermata.', 409);
  if (!nextStatusAllowed(row.status as OrderStatus, next)) throw new DomainError('Questo cambio di stato non è consentito.', 409);
  const order = JSON.parse(row.payload) as Order;
  if (next === 'rejected') {
    if (typeof rejectionReason !== 'string' || rejectionReason.trim().length < 3 || rejectionReason.length > 160) throw new DomainError('Inserisci il motivo del rifiuto.');
    order.rejectionReason = rejectionReason.trim();
  }
  const changed = await db.update(demoOrders).set({ status: next, version: version + 1, payload: JSON.stringify(order) }).where(and(eq(demoOrders.id, id), eq(demoOrders.ownerId, ownerId), eq(demoOrders.version, version))).returning({ id: demoOrders.id });
  if (!changed.length) throw new DomainError('Ordine aggiornato contemporaneamente. Riprova dopo il caricamento.', 409);
}
