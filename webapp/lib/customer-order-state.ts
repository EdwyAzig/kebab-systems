import type { Order } from './domain.ts';
import { isActiveOrder } from './order-display.ts';

/** A read may lag behind the successful checkout response. Keep that receipt. */
export function mergeConfirmedOrder(orders: Order[], confirmed: Order | null): Order[] {
  if (!confirmed) return orders;
  const remote = orders.find(order => order.id === confirmed.id);
  const current = remote && remote.version >= confirmed.version ? remote : confirmed;
  return [current, ...orders.filter(order => order.id !== confirmed.id)];
}

/** Follow this customer's latest checkout, independently of API list ordering. */
export function selectTrackingOrder(orders: Order[], confirmedId: string | null): Order | undefined {
  const confirmed = orders.find(order => order.id === confirmedId && isActiveOrder(order));
  if (confirmed) return confirmed;
  return orders.filter(isActiveOrder).reduce<Order | undefined>((latest, order) => {
    if (!latest) return order;
    return Date.parse(order.createdAt) > Date.parse(latest.createdAt) ? order : latest;
  }, undefined);
}
