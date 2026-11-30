import type { Order, OrderStatus } from './domain.ts';

/** Labels and copy for customer-facing order status. Kitchen may use shorter labels. */
export const orderStatusLabels: Record<OrderStatus, string> = {
  received: 'Ordine ricevuto',
  preparing: 'In preparazione',
  ready: 'Pronto al ritiro',
  collected: 'Ritirato',
  rejected: 'Annullato',
};

export const kitchenStatusLabels: Record<OrderStatus, string> = {
  received: 'Ricevuto',
  preparing: 'In preparazione',
  ready: 'Pronto al ritiro',
  collected: 'Consegnato',
  rejected: 'Rifiutato',
};

export const orderStatusMessages: Record<OrderStatus, string> = {
  received: 'Il locale ha ricevuto il tuo ordine.',
  preparing: 'Stiamo preparando il tuo ordine.',
  ready: 'Il tuo ordine ti aspetta al banco!',
  collected: 'Buon appetito e grazie per averci scelto!',
  rejected: 'Mostra la motivazione ed eventuale rimborso.',
};

export const orderStatusTone: Record<OrderStatus, 'blue' | 'orange' | 'green' | 'neutral' | 'red'> = {
  received: 'blue',
  preparing: 'orange',
  ready: 'green',
  collected: 'neutral',
  rejected: 'red',
};

export const trackingSteps: OrderStatus[] = ['received', 'preparing', 'ready', 'collected'];

export function isActiveOrder(order: Order) {
  return order.status === 'received' || order.status === 'preparing' || order.status === 'ready';
}

export function formatPickupNumber(value?: number) {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 1) return null;
  return String(value).padStart(3, '0');
}

export function pickupLabel(order: Order) {
  const n = formatPickupNumber(order.pickupNumber);
  return n ? `#${n}` : `#${order.code}`;
}

export function romeDayKey(iso: string) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Rome',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(iso));
}

export function formatOrderTime(iso: string) {
  return new Date(iso).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Rome' });
}

export function formatOrderDayTime(iso: string) {
  const day = new Intl.DateTimeFormat('it-IT', { timeZone: 'Europe/Rome', day: 'numeric', month: 'short' }).format(new Date(iso));
  const today = new Intl.DateTimeFormat('it-IT', { timeZone: 'Europe/Rome', day: 'numeric', month: 'short' }).format(new Date());
  const prefix = day === today ? 'Oggi' : day;
  return `${prefix}, ${formatOrderTime(iso)}`;
}

export function isPickupLate(order: Order, now = Date.now()) {
  if (!isActiveOrder(order) || order.status === 'ready') return false;
  return new Date(order.pickup).getTime() < now - 60_000;
}

export function minutesUntilPickup(order: Order, now = Date.now()) {
  return Math.round((new Date(order.pickup).getTime() - now) / 60_000);
}

export function estimatedPickupRange(order: Order, preparationMinutes: number) {
  const remaining = minutesUntilPickup(order);
  if (order.status === 'ready') return 'Pronto ora';
  if (remaining <= 0) return 'In ritardo rispetto alla stima';
  const span = Math.max(3, Math.round(preparationMinutes / 3));
  const low = Math.max(1, remaining - Math.floor(span / 2));
  const high = Math.max(low + 2, remaining + Math.ceil(span / 2));
  return `Ritiro previsto tra ${low}-${high} min`;
}

export function lineSummary(choices: string[], omitted: string[] = []) {
  const parts = [...choices.slice(0, 3)];
  if (omitted.length) parts.push(omitted[0]);
  return parts.join(' · ') || 'Ricetta base';
}

export function productCount(order: Order) {
  return order.lines.reduce((sum, line) => sum + line.quantity, 0);
}
