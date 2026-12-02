import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaultSettings } from '../lib/catalog.ts';
import { validateSettings } from '../lib/domain.ts';
import type { Order, OrderLine } from '../lib/domain.ts';
import { defaultBusinessSettings, validateBusinessSettings } from '../lib/business-settings.ts';
import type { Promotion } from '../lib/business-settings.ts';
import { allocateLoyaltyPoints, checkPacking, loyaltyBalance, loyaltySnapshot, promotionDiscount, validatePacking } from '../lib/business-domain.ts';
import type { Reward } from '../lib/business-domain.ts';
import { serviceOpen } from '../lib/service-calendar.ts';
import { listAvailableSlots, romeWallTimeToUtc, validatePickupChoice } from '../lib/pickup-slots.ts';
import { accessibleAccent } from '../lib/brand.ts';
const now = new Date('2026-12-01T11:00:00Z');
function settings() { return { ...defaultSettings(), business: defaultBusinessSettings() }; }
function line(productId = 'pizza-margherita', totalCents = 1001): OrderLine { return { productId, quantity: 1, selections: {}, note: '', name: 'Prodotto di prova', unitPriceCents: totalCents, totalCents, choices: [], omitted: [], allergens: [], mayContain: [], allergensConfirmed: false }; }
function order(overrides: Partial<Order> = {}): Order { return { id: 'order-1', code: 'TEST', createdAt: now.toISOString(), status: 'collected', paymentStatus: 'paid', totalCents: 1000, customerName: 'Cliente di prova', customerId: 'customer-a', lines: [line()], pickup: now.toISOString(), version: 1, ...overrides }; }
function promotion(overrides: Partial<Promotion> = {}): Promotion { return { id: '00000000-0000-4000-8000-000000000001', name: 'Pranzo', code: 'PRANZO', enabled: true, kind: 'percent', value: 10, minimumCents: 500, startsOn: '2026-12-01', endsOn: '2026-12-31', weekdays: [1], startTime: '11:00', endTime: '14:00', productIds: [], firstOrderOnly: false, maximumUses: 0, ...overrides }; }
test('identità e impostazioni vengono validate senza conservare campi segreti aggiunti', () => {
  const s = settings(); s.business.identity.legalName = 'Azienda di prova'; s.business.identity.accent = '#ffffff';
  (s.business.identity as unknown as Record<string, string>).apiKey = 'synthetic-not-a-secret';
  const clean = validateSettings(s);
  assert.equal(clean.business?.identity.legalName, 'Azienda di prova');
  assert.equal('apiKey' in clean.business!.identity, false);
  assert.throws(() => validateBusinessSettings({ ...s.business, identity: { ...s.business.identity, website: 'javascript:alert(1)' } }), /sito|HTTPS/);
  assert.throws(() => validateBusinessSettings({ ...s.business, referrals: { ...s.business.referrals, rewardCents: 1501 } }), /limite|Importo/);
});
test('calendario settimanale, pause e fine turno si applicano anche ad ASAP', () => {
  const s = settings(); s.business.schedule.enabled = true;
  s.business.schedule.week[1] = [{ open: '11:00', close: '14:00' }, { open: '18:00', close: '23:30' }];
  assert.equal(serviceOpen(s, now), true);
  assert.throws(() => validatePickupChoice(s, 'asap', [], new Date('2026-12-01T14:00:00Z')), /chiuso/);
  assert.throws(() => validatePickupChoice(s, 'asap', [], new Date('2026-12-01T12:55:00Z')), /chiusura/);
  const slots = listAvailableSlots(s, [], now);
  assert.ok(slots.some(slot => slot.label === '23:15'), 'il turno settimanale può terminare dopo la vecchia fascia semplice');
  assert.ok(!slots.some(slot => slot.label === '15:00'));
  assert.equal(validatePickupChoice(s, romeWallTimeToUtc(2026, 12, 1, 23, 15).toISOString(), [], now), romeWallTimeToUtc(2026, 12, 1, 23, 15).toISOString());
});
test('eccezioni del calendario prevalgono e non ammettono turni sovrapposti', () => {
  const s = settings(); s.business.schedule.enabled = true; s.business.schedule.exceptions = [{ date: '2026-12-01', label: 'Chiusura di prova', windows: [] }];
  assert.equal(serviceOpen(s, now), false); assert.deepEqual(listAvailableSlots(s, [], now), []);
  assert.throws(() => validatePickupChoice(s, 'asap', [], now), /chiuso/);
  s.business.schedule.week[0] = [{ open: '11:00', close: '15:00' }, { open: '14:00', close: '18:00' }];
  assert.throws(() => validateBusinessSettings(s.business), /sovrappongono/);
});
test('sconto percentuale in centesimi limitato ai prodotti inclusi, senza superare il totale', () => {
  const s = settings(); s.business.promotions = [promotion({ productIds: ['pizza-margherita'] })];
  const result = promotionDiscount(s, [line(), line('water', 200)], { promotionCode: 'pranzo' }, [], now);
  assert.equal(result.subtotalCents, 1201); assert.equal(result.discountCents, 100); assert.equal(result.totalCents, 1101);
  s.business.promotions = [promotion({ kind: 'fixed', value: 5000 })];
  assert.equal(promotionDiscount(s, [line()], { promotionCode: 'PRANZO' }, [], now).totalCents, 0);
});
test('promozioni scadute, minimi, primo ordine e limiti vengono verificati', () => {
  const s = settings(); s.business.promotions = [promotion({ firstOrderOnly: true, maximumUses: 1 })];
  assert.throws(() => promotionDiscount(s, [line()], { promotionCode: 'PRANZO' }, [], now), /account/);
  assert.throws(() => promotionDiscount(s, [line()], { promotionCode: 'PRANZO', customerId: 'customer-a' }, [order()], now), /precedenti/);
  assert.throws(() => promotionDiscount(s, [line()], { promotionCode: 'PRANZO', customerId: 'customer-b' }, [order({ promotionCode: 'PRANZO' })], now), /limite/);
  assert.throws(() => promotionDiscount(s, [line()], { promotionCode: 'PRANZO', customerId: 'customer-b' }, [], new Date('2027-01-01T11:00:00Z')), /momento/);
  assert.throws(() => promotionDiscount(s, [line('water', 100)], { promotionCode: 'PRANZO', customerId: 'customer-b' }, [], now), /minima/);
});
test('i punti sono fotografati all’ordine e maturano solo dopo pagamento e ritiro', () => {
  const s = settings(); s.business.loyalty.enabled = true;
  const snapshot = loyaltySnapshot(s, 1099, 'customer-a', now)!; assert.equal(snapshot.points, 10);
  s.business.loyalty.centsPerPoint = 1; assert.equal(snapshot.points, 10);
  const orders = [order({ loyalty: snapshot }), order({ id: 'unpaid', paymentStatus: 'unpaid', loyalty: snapshot }), order({ id: 'preparing', status: 'preparing', loyalty: snapshot }), order({ id: 'other', customerId: 'customer-b', loyalty: snapshot }), order({ id: 'refunded', paymentStatus: 'refunded', loyalty: snapshot })];
  assert.equal(loyaltyBalance(orders, [], 'customer-a', now).available, 10);
});
test('riscatto consuma i punti con scadenza più vicina e non penalizza nuovi punti dopo la scadenza dei vecchi', () => {
  const orders = [order({ id: 'old', loyalty: { points: 10, expiresAt: '2026-12-02T12:00:00Z', rewardPoints: 5, rewardCents: 100 } }), order({ id: 'new', loyalty: { points: 10, expiresAt: '2027-12-02T12:00:00Z', rewardPoints: 5, rewardCents: 100 } })];
  const debits = allocateLoyaltyPoints(orders, [], 'customer-a', 8, now);
  assert.deepEqual(debits, [{ orderId: 'old', points: 8 }]);
  const reward: Reward = { id: 'reward', code: 'PREMIO-TEST', ownerId: 'venue', customerId: 'customer-a', name: 'Premio', valueCents: 100, source: 'loyalty', pointsSpent: 8, pointDebits: debits, createdAt: now.toISOString(), expiresAt: '2027-01-01T00:00:00Z' };
  assert.equal(loyaltyBalance(orders, [reward], 'customer-a', now).available, 12);
  assert.equal(loyaltyBalance(orders, [reward], 'customer-a', new Date('2026-12-03T00:00:00Z')).available, 10);
  assert.throws(() => allocateLoyaltyPoints(orders, [reward], 'customer-a', 13, now), /abbastanza/);
});
test('confezionamento facoltativo: pronto bloccato solo quando attivo e incompleto', () => {
  const s = settings(); const o = order({ status: 'preparing' });
  assert.doesNotThrow(() => checkPacking(o, 'ready', s));
  s.business.packing.enabled = true;
  assert.throws(() => checkPacking(o, 'ready', s), /sacchetto/);
  Object.assign(o, validatePacking(o, [0], true)); assert.doesNotThrow(() => checkPacking(o, 'ready', s));
  assert.throws(() => validatePacking(o, [1], true), /non validi/);
  assert.throws(() => validatePacking({ ...o, status: 'collected' }, [0], true), /preparazione/);
});
test('il colore dei pulsanti mantiene contrasto leggibile anche con un marchio chiaro', () => {
  assert.notEqual(accessibleAccent('#ffffff'), '#ffffff');
  assert.match(accessibleAccent('#ffffff'), /^#[0-9a-f]{6}$/);
  assert.equal(accessibleAccent('#000000'), '#000000');
});


test('preparazione aggregata disattiva per dati precedenti e valida la preferenza', () => {
  const legacy = defaultBusinessSettings(); delete (legacy as Partial<typeof legacy>).kitchen;
  assert.equal(validateBusinessSettings(legacy).kitchen.batchPreparationEnabled, false);
  const enabled=defaultBusinessSettings(); enabled.kitchen.batchPreparationEnabled=true;
  assert.equal(validateBusinessSettings(enabled).kitchen.batchPreparationEnabled,true);
  assert.throws(()=>validateBusinessSettings({...enabled,kitchen:{batchPreparationEnabled:'yes' as unknown as boolean}}),/Preferenza/);
});
