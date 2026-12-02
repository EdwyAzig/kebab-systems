import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Order, OrderLine } from '../lib/domain.ts';
import {
  kitchenAttention,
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


test('quantita somma tre comande con ricetta identica e conserva le destinazioni', () => {
  const orders = Array.from({ length: 3 }, (_, i) => order({ id: 'batch-' + i, status: 'preparing', lines: [line({ name: 'Kebap', choices: ['Arrotolato', 'Pollo', 'Yogurt'], selections: { sauce: ['yogurt'], meat: ['chicken'] } })] }));
  const rows = productionSummary(orders);
  assert.equal(rows.length, 1); assert.equal(rows[0].quantity, 3); assert.equal(rows[0].members.length, 3);
  assert.deepEqual(rows[0].members.map(m => m.orderId), ['batch-0','batch-1','batch-2']);
});
test('quantita separa salse, esclusioni, allergeni e ricette fotografate diverse', () => {
  const base = line({ name: 'Kebap', choices: ['Pollo', 'Yogurt'], selections: { sauce: ['yogurt'] } });
  const variations = [base, { ...base, selections: { sauce: ['hot'] }, choices: ['Pollo', 'Piccante'] }, { ...base, omitted: ['Senza cipolla'] }, { ...base, allergens: ['gluten'] as OrderLine['allergens'] }, { ...base, choices: ['Vitello', 'Yogurt'] }];
  assert.equal(productionSummary(variations.map((item,i) => order({ id: 'variation-' + i, status: 'preparing', lines: [item] }))).length, 5);
});
test('istruzioni libere restano per singola comanda anche se il testo coincide', () => {
  const items = [order({ status: 'preparing', customerNote: 'Attenzione alla nota', lines: [line({ name: 'Kebap' })] }), order({ status: 'preparing', customerNote: 'Attenzione alla nota', lines: [line({ name: 'Kebap' })] }), order({ status: 'preparing', lines: [line({ name: 'Kebap', note: 'Taglia a meta' })] }), order({ status: 'preparing', lines: [line({ name: 'Kebap', note: 'Taglia a meta' })] })];
  assert.equal(productionSummary(items).length, 4);
});
test('riepilogo normalizza ordine delle selezioni ma esclude non accettati e righe finite', () => {
  const first = line({ name: 'Kebap', selections: { meat: ['chicken'], sauce: ['hot','yogurt'] }, choices: ['Pollo','Piccante','Yogurt'] });
  const second = { ...first, selections: { sauce: ['yogurt','hot'], meat: ['chicken'] }, choices: ['Yogurt','Pollo','Piccante'] };
  const orders = [order({ status: 'preparing', lines: [first] }), order({ status: 'preparing', lines: [second] }), order({ status: 'received', lines: [first] }), order({ status: 'ready', lines: [first] }), order({ status: 'preparing', prepDone: [0], lines: [first] })];
  const before = JSON.stringify(orders); assert.equal(productionSummary(orders)[0].quantity, 2); assert.equal(JSON.stringify(orders), before);
});
test('produzione da priorita al ritiro vicino prima del gruppo piu numeroso', () => {
  const now=Date.now();
  const rows=productionSummary([order({ status:'preparing', pickup:new Date(now+600000).toISOString(), lines:[line({ name:'Grande gruppo', quantity:10 })] }), order({ status:'preparing', pickup:new Date(now+60000).toISOString(), lines:[line({ name:'Urgente', quantity:1 })] })]);
  assert.equal(rows[0].name,'Urgente');
});
test('richiamo nuovi dopo due minuti, senza anticipare i programmati', () => {
  const now=Date.now(), createdAt=new Date(now-120000).toISOString();
  assert.match(kitchenAttention(order({ createdAt }),15,now)!, /Da accettare/);
  assert.equal(kitchenAttention(order({ createdAt:new Date(now-119000).toISOString() }),15,now),null);
  assert.equal(kitchenAttention(order({ createdAt, pickup:new Date(now+3*3600000).toISOString() }),15,now),null);
});
test('richiami distinguono ritiro superato, preparazione lunga e attesa ritiro', () => {
  const now=Date.now();
  assert.match(kitchenAttention(order({ status:'preparing',pickup:new Date(now-60000).toISOString() }),15,now)!, /Ritiro superato/);
  assert.match(kitchenAttention(order({ status:'preparing',statusAt:{preparing:new Date(now-16*60000).toISOString()} }),15,now)!, /In preparazione da 16/);
  assert.match(kitchenAttention(order({ status:'ready',statusAt:{ready:new Date(now-11*60000).toISOString()} }),15,now)!, /attende il ritiro/);
  for(const status of ['collected','rejected'] as const) assert.equal(kitchenAttention(order({status,pickup:new Date(now-60000).toISOString()}),15,now),null);
});
