'use client';

import { ChevronRight, ChefHat, ClipboardList, ShoppingBag } from 'lucide-react';
import type { Order } from '../lib/domain';
import {
  estimatedPickupRange,
  orderStatusLabels,
  orderStatusTone,
  pickupLabel,
} from '../lib/order-display';

const icons = {
  received: ClipboardList,
  preparing: ChefHat,
  ready: ShoppingBag,
  collected: ClipboardList,
  rejected: ClipboardList,
} as const;

export default function OrderTrackingWidget({
  order,
  preparationMinutes,
  onOpen,
}: {
  order: Order;
  preparationMinutes: number;
  onOpen: () => void;
}) {
  const Icon = icons[order.status];
  const progress = order.status === 'received' ? 28 : order.status === 'preparing' ? 58 : order.status === 'ready' ? 100 : 0;

  return (
    <button
      type="button"
      className={`order-tracking-widget tone-${orderStatusTone[order.status]}`}
      onClick={onOpen}
      aria-label={`${orderStatusLabels[order.status]}, ordine ${pickupLabel(order)}`}
    >
      <span className="order-tracking-widget-icon"><Icon size={20} /></span>
      <span className="order-tracking-widget-copy">
        <strong>{widgetTitle(order)}</strong>
        <small>{pickupLabel(order)} · {estimatedPickupRange(order, preparationMinutes)}</small>
      </span>
      <ChevronRight size={18} />
      <i className="order-tracking-widget-progress" style={{ width: `${progress}%` }} />
    </button>
  );
}

function widgetTitle(order: Order) {
  if (order.status === 'ready') return 'Il tuo ordine ti aspetta';
  if (order.status === 'preparing') return 'Stiamo preparando il tuo ordine';
  return 'Il locale ha ricevuto il tuo ordine';
}
