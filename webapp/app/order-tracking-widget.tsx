'use client';

import { useEffect, useState } from 'react';
import { ChevronRight, ChefHat, ClipboardList, ShoppingBag, X } from 'lucide-react';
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
  const eventKey = `${order.id}:${order.status}:${order.pickup}`;
  const [visibleEvent, setVisibleEvent] = useState(eventKey);
  useEffect(() => {
    const timer = setTimeout(() => setVisibleEvent(''), 5500);
    return () => clearTimeout(timer);
  }, [eventKey]);
  // An event change is immediately visible; ordinary polling does not restart the timer.
  const [dismissedEvent, setDismissedEvent] = useState('');
  const [previousEvent, setPreviousEvent] = useState(eventKey);
  if (previousEvent !== eventKey) { setPreviousEvent(eventKey); setVisibleEvent(eventKey); }
  const mobileVisible = visibleEvent === eventKey && dismissedEvent !== eventKey;
  const Icon = icons[order.status];
  const progress = order.status === 'received' ? 28 : order.status === 'preparing' ? 58 : order.status === 'ready' ? 100 : 0;

  return (
    <div className={`order-notice${mobileVisible ? ' mobile-visible' : ''}`} role="status" aria-live="polite">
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
    <button className="order-notice-dismiss" aria-label="Nascondi avviso ordine" onClick={() => setDismissedEvent(eventKey)}><X size={18} /></button>
    </div>
  );
}

function widgetTitle(order: Order) {
  if (order.status === 'ready') return 'Il tuo ordine ti aspetta';
  if (order.status === 'preparing') return 'Stiamo preparando il tuo ordine';
  return 'Il locale ha ricevuto il tuo ordine';
}
