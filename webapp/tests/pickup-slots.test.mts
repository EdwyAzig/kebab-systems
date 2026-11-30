import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaultSettings } from '../lib/catalog.ts';
import type { Order } from '../lib/domain.ts';
import {
  countOrdersInSlot,
  formatHm,
  listAvailableSlots,
  parseServiceMinutes,
  romeWallTimeToUtc,
  validatePickupChoice,
} from '../lib/pickup-slots.ts';

function orderAt(pickupIso: string, status: Order['status'] = 'received'): Order {
  return {
    id: crypto.randomUUID(),
    code: 'TEST01',
    createdAt: pickupIso,
    status,
    paymentStatus: 'unpaid',
    statusAt: { received: pickupIso },
    totalCents: 1000,
    lines: [],
    customerName: 'Test',
    pickup: pickupIso,
    version: 1,
    channel: 'web',
  };
}

test('parseServiceMinutes e formatHm restano allineati', () => {
  assert.equal(parseServiceMinutes('11:00'), 660);
  assert.equal(parseServiceMinutes('22:30'), 1350);
  assert.equal(formatHm(660), '11:00');
  assert.equal(formatHm(825), '13:45');
});

test('listAvailableSlots rispetta preparazione, capacità e servizio', () => {
  const settings = defaultSettings();
  settings.preparationMinutes = 15;
  settings.slotMinutes = 15;
  settings.ordersPerSlot = 2;
  settings.serviceHours = { open: '12:00', close: '14:00' };
  settings.scheduledPickupEnabled = true;

  const now = romeWallTimeToUtc(2026, 11, 28, 12, 0);
  const first = romeWallTimeToUtc(2026, 11, 28, 12, 15).toISOString();
  const orders = [orderAt(first), orderAt(first)];
  const slots = listAvailableSlots(settings, orders, now);

  assert.ok(slots.length > 0);
  assert.ok(!slots.some((slot) => slot.startIso === first), 'fascia piena esclusa');
  assert.ok(slots.every((slot) => slot.remaining > 0));
  const labels = slots.map((slot) => slot.label);
  assert.ok(labels.includes('12:30') || labels.includes('12:45') || labels.includes('13:00'));
});

test('scheduled disabilitato non espone fasce', () => {
  const settings = defaultSettings();
  settings.scheduledPickupEnabled = false;
  const now = romeWallTimeToUtc(2026, 11, 28, 12, 0);
  assert.deepEqual(listAvailableSlots(settings, [], now), []);
  assert.throws(() => validatePickupChoice(settings, romeWallTimeToUtc(2026, 11, 28, 13, 0).toISOString(), [], now), /programmato/);
});

test('validatePickupChoice accetta asap e rifiuta slot pieni o fuori fascia', () => {
  const settings = defaultSettings();
  settings.preparationMinutes = 15;
  settings.slotMinutes = 15;
  settings.ordersPerSlot = 1;
  settings.serviceHours = { open: '12:00', close: '15:00' };
  const now = romeWallTimeToUtc(2026, 11, 28, 12, 0);

  const asap = validatePickupChoice(settings, 'asap', [], now);
  assert.ok(Date.parse(asap) > now.getTime());

  const slot = romeWallTimeToUtc(2026, 11, 28, 12, 30).toISOString();
  assert.equal(validatePickupChoice(settings, slot, [], now), slot);
  assert.throws(() => validatePickupChoice(settings, slot, [orderAt(slot)], now), /piena/);
  assert.throws(() => validatePickupChoice(settings, 'orario-non-valido', [], now), /non valido/);
  assert.throws(
    () => validatePickupChoice(settings, romeWallTimeToUtc(2026, 11, 28, 11, 0).toISOString(), [], now),
    /fuori|successivo|preparazione/i,
  );
});

test('countOrdersInSlot ignora gli ordini rifiutati', () => {
  const start = romeWallTimeToUtc(2026, 11, 28, 13, 0).toISOString();
  const orders = [orderAt(start, 'received'), orderAt(start, 'rejected')];
  assert.equal(countOrdersInSlot(orders, start, 15), 1);
});
