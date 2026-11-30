import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Order, OrderLine } from '../lib/domain.ts';
import {
  isKitchenLate,
  isScheduledHeld,
  kitchenPickupLabel,
  kitchenTimer,
  productionSummary,
  sortByKitchenPriority,
  structureLineChoices,
} from '../lib/kitchen.ts';

function line(partial: Partial<OrderLine> & Pick<OrderLine, 'name'>): OrderLine {
  return {
    productId: 'wrap-classic',
    quantity: 1,
    selections: {},
    note: '',
    unitPriceCents: 500,
    totalCents: 500,
    choices: [],
    omitted: [],
    allergens: [],
    mayContain: [],
    allergensConfirmed: false,
    ...partial,
  };
}

function order(partial: Partial<Order>): Order {
  return {
    id: crypto.randomUUID(),
    code: 'ATEST1',
    pickupNumber: 1,
    createdAt: new Date().toISOString(),
    status: 'received',
    paymentStatus: 'unpaid',
    totalCents: 1000,
    lines: [line({ name: 'Kebap' })],
    customerName: 'Marco',
    pickup: new Date(Date.now() + 15 * 60_000).toISOString(),
    version: 1,
    channel: 'web',
    ...partial,
  };
}

test('timer distingue regolare, urgente e ritardo', () => {
  const now = Date.now();
  assert.equal(kitchenTimer(order({ pickup: new Date(now + 12 * 60_000).toISOString() }), 5, now).tone, 'ok');
  assert.equal(kitchenTimer(order({ pickup: new Date(now + 2 * 60_000).toISOString() }), 5, now).tone, 'urgent');
  assert.equal(kitchenTimer(order({ pickup: new Date(now - 3 * 60_000).toISOString(), status: 'preparing' }), 5, now).tone, 'late');
  assert.equal(
    kitchenTimer(order({ status: 'ready', statusAt: { ready: new Date(now - 4 * 60_000).toISOString() } }), 5, now).tone,
    'ready',
  );
});

test('nello storico il timer resta fermo', () => {
  const now = Date.now();
  const pickup = new Date(now - 90 * 60_000).toISOString();
  const collected = kitchenTimer(order({ status: 'collected', pickup }), 5, now);
  const later = kitchenTimer(order({ status: 'collected', pickup }), 5, now + 60_000);
  assert.equal(collected.tone, 'closed');
  assert.equal(collected.detail, 'Consegnato');
  assert.equal(collected.label, later.label);
  assert.equal(collected.msRemaining, 0);
  assert.equal(kitchenTimer(order({ status: 'rejected', pickup }), 5, now).detail, 'Rifiutato');
});

test('priorità mette i ritardi prima degli ordini regolari', () => {
  const now = Date.now();
  const late = order({ id: 'late', status: 'preparing', pickup: new Date(now - 60_000).toISOString() });
  const soon = order({ id: 'soon', status: 'preparing', pickup: new Date(now + 5 * 60_000).toISOString() });
  const later = order({ id: 'later', status: 'preparing', pickup: new Date(now + 20 * 60_000).toISOString() });
  assert.deepEqual(sortByKitchenPriority([later, soon, late], now).map((item) => item.id), ['late', 'soon', 'later']);
});

test('ordini programmati restano in attesa fino al momento di preparazione', () => {
  const now = Date.now();
  const held = order({ pickup: new Date(now + 3 * 60 * 60_000).toISOString() });
  const due = order({ pickup: new Date(now + 10 * 60_000).toISOString() });
  assert.equal(isScheduledHeld(held, 15, now), true);
  assert.equal(isScheduledHeld(due, 15, now), false);
  assert.equal(isKitchenLate(held, now), false);
});

test('personalizzazioni evidenziano esclusioni ed extra', () => {
  const rows = structureLineChoices(
    line({
      name: 'Menù Kebap',
      choices: ['Arrotolato', 'Yogurt', 'Patatine dentro'],
      omitted: ['Senza cipolla'],
    }),
  );
  assert(rows.some((row) => row.kind === 'omit' && /SENZA CIPOLLA/i.test(row.label)));
  assert(rows.some((row) => row.kind === 'extra'));
  assert(rows.some((row) => row.kind === 'base' && /Arrotolato/.test(row.label)));
});

test('riepilogo produzione ignora righe già completate e somma le quantità', () => {
  const a = order({
    status: 'preparing',
    prepDone: [1],
    lines: [
      line({ name: 'Kebap', quantity: 2, choices: ['Arrotolato'] }),
      line({ name: 'Patatine', quantity: 1 }),
      line({ name: 'Kebap', quantity: 1, choices: ['Arrotolato'] }),
    ],
  });
  const rows = productionSummary([a]);
  assert.equal(rows.find((row) => /Kebap/.test(row.name))?.quantity, 3);
  assert.equal(rows.some((row) => row.name === 'Patatine'), false);
});

test('etichetta ritiro distingue giornate diverse con lo stesso numero', () => {
  const today = order({ pickupNumber: 2, createdAt: new Date().toISOString() });
  const yesterday = order({
    pickupNumber: 2,
    createdAt: new Date(Date.now() - 36 * 60 * 60_000).toISOString(),
  });
  assert.equal(kitchenPickupLabel(today), '#002');
  assert.match(kitchenPickupLabel(yesterday), /#002 · /);
});
