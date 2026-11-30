import type { Order, OrderLine } from './domain.ts';
import { formatOrderTime, formatPickupNumber, romeDayKey } from './order-display.ts';

export const KITCHEN_URGENT_MINUTES = 5;

export type KitchenTimerTone = 'ok' | 'urgent' | 'late' | 'ready' | 'closed';

export type KitchenTimer = {
  tone: KitchenTimerTone;
  label: string;
  detail: string;
  msRemaining: number;
};

export type StructuredChoice = {
  kind: 'base' | 'group' | 'omit' | 'extra';
  label: string;
  value?: string;
};

export type ProductionRow = {
  key: string;
  name: string;
  quantity: number;
};

/** Orders held for later prep (scheduled far ahead of fire time). */
export function isScheduledHeld(order: Order, preparationMinutes: number, now = Date.now()) {
  if (order.status !== 'received') return false;
  const fireAt = new Date(order.pickup).getTime() - preparationMinutes * 60_000;
  return fireAt > now + 90_000;
}

export function isKitchenLate(order: Order, now = Date.now()) {
  if (order.status !== 'received' && order.status !== 'preparing') return false;
  return new Date(order.pickup).getTime() < now;
}

/** Board-friendly timers matching the KDS mockup language. */
export function kitchenTimer(order: Order, urgentMinutes = KITCHEN_URGENT_MINUTES, now = Date.now()): KitchenTimer {
  if (order.status === 'collected' || order.status === 'rejected') {
    return {
      tone: 'closed',
      label: formatOrderTime(order.pickup),
      detail: order.status === 'collected' ? 'Consegnato' : 'Rifiutato',
      msRemaining: 0,
    };
  }

  if (order.status === 'ready') {
    const readyAt = order.statusAt?.ready ? new Date(order.statusAt.ready).getTime() : now;
    const elapsed = Math.max(0, now - readyAt);
    const mins = Math.floor(elapsed / 60_000);
    return {
      tone: 'ready',
      label: mins <= 0 ? 'Ora' : `Da ${mins} min`,
      detail: 'In attesa di ritiro',
      msRemaining: -elapsed,
    };
  }

  const remaining = new Date(order.pickup).getTime() - now;
  if (remaining < 0) {
    const mins = Math.max(1, Math.floor(Math.abs(remaining) / 60_000));
    return {
      tone: 'late',
      label: `+${mins} min`,
      detail: 'Orario superato',
      msRemaining: remaining,
    };
  }

  const mins = Math.floor(remaining / 60_000);
  if (mins < urgentMinutes) {
    return {
      tone: 'urgent',
      label: mins <= 0 ? 'Ora' : `${mins} min rim.`,
      detail: 'Meno di 5 min',
      msRemaining: remaining,
    };
  }

  // For brand-new received orders, show age instead of long countdown.
  if (order.status === 'received') {
    const age = Math.max(0, now - new Date(order.createdAt).getTime());
    const ageMin = Math.floor(age / 60_000);
    return {
      tone: 'ok',
      label: ageMin <= 0 ? 'Ora' : `${ageMin} min`,
      detail: 'Dal ricevimento',
      msRemaining: remaining,
    };
  }

  return {
    tone: 'ok',
    label: `${mins} min rim.`,
    detail: 'Oltre 5 min',
    msRemaining: remaining,
  };
}

/** Sort by operational priority: late first, then soonest pickup. */
export function sortByKitchenPriority(orders: Order[], now = Date.now()) {
  return [...orders].sort((a, b) => {
    const aLate = isKitchenLate(a, now) ? 0 : 1;
    const bLate = isKitchenLate(b, now) ? 0 : 1;
    if (aLate !== bLate) return aLate - bLate;
    const pickupDiff = new Date(a.pickup).getTime() - new Date(b.pickup).getTime();
    if (pickupDiff !== 0) return pickupDiff;
    return a.createdAt.localeCompare(b.createdAt);
  });
}

export function kitchenPickupLabel(order: Order, now = new Date()) {
  const n = formatPickupNumber(order.pickupNumber);
  const number = n ? `#${n}` : `#${order.code}`;
  const orderDay = romeDayKey(order.createdAt);
  const today = romeDayKey(now.toISOString());
  if (orderDay === today) return number;
  const day = new Intl.DateTimeFormat('it-IT', {
    timeZone: 'Europe/Rome',
    day: 'numeric',
    month: 'short',
  }).format(new Date(order.createdAt));
  return `${number} · ${day}`;
}

export function channelLabel(order: Order) {
  return order.channel === 'counter' ? 'Al banco' : 'Online';
}

const EXTRA_HINT = /extra|patatine dentro|doppio|aggiunt|supplement/i;
const SIZE_HINT = /arrotolat|panino|normale|maxi|grande|media|piccola|vaschetta|porzione|33 cl|50 cl|66 cl/i;

/** Group line choices into readable kitchen rows. */
export function structureLineChoices(line: OrderLine): StructuredChoice[] {
  const rows: StructuredChoice[] = [];
  const bases: string[] = [];
  const extras: string[] = [];
  const other: string[] = [];

  for (const choice of line.choices) {
    if (EXTRA_HINT.test(choice)) extras.push(choice);
    else if (SIZE_HINT.test(choice) && bases.length < 2) bases.push(choice);
    else other.push(choice);
  }

  if (bases.length) rows.push({ kind: 'base', label: bases.join(' · ') });
  if (other.length) rows.push({ kind: 'group', label: 'Scelte', value: other.join(', ') });
  for (const omit of line.omitted) {
    rows.push({ kind: 'omit', label: omit.replace(/^Senza\s+/i, 'SENZA ').toUpperCase() });
  }
  for (const extra of extras) {
    rows.push({ kind: 'extra', label: extra.startsWith('+') ? extra : `+ ${extra}` });
  }
  return rows;
}

/** One-line summary for compact board cards. */
export function lineBoardSummary(line: OrderLine) {
  const parts = [
    ...line.choices.slice(0, 2),
    ...line.omitted.slice(0, 1).map((item) => item.replace(/^Senza\s+/i, 'Senza ')),
  ];
  return parts.join(' · ') || 'Ricetta base';
}

export function prepProgress(order: Order) {
  const done = new Set(order.prepDone ?? []);
  const total = order.lines.length;
  const complete = order.lines.reduce((sum, _, index) => sum + (done.has(index) ? 1 : 0), 0);
  return { complete, total, ratio: total ? complete / total : 0 };
}

export function productionSummary(orders: Order[]): ProductionRow[] {
  const map = new Map<string, ProductionRow>();
  for (const order of orders) {
    if (order.status !== 'preparing' && order.status !== 'received') continue;
    const done = new Set(order.prepDone ?? []);
    order.lines.forEach((line, index) => {
      if (done.has(index)) return;
      const form = line.choices.find((c) => /arrotolat|panino/i.test(c));
      const name = form ? `${line.name} · ${form}` : line.name;
      const key = `${line.productId}|${form ?? ''}|${line.name}`;
      const existing = map.get(key);
      if (existing) existing.quantity += line.quantity;
      else map.set(key, { key, name, quantity: line.quantity });
    });
  }
  return [...map.values()].sort((a, b) => b.quantity - a.quantity || a.name.localeCompare(b.name, 'it'));
}

export function formatPickupClock(order: Order) {
  return formatOrderTime(order.pickup);
}
