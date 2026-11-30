'use client';

import { Check, CheckCircle2, ChefHat, ClipboardList, ShoppingBag, X } from 'lucide-react';
import type { OrderStatus } from '../lib/domain';
import { orderStatusLabels, orderStatusTone } from '../lib/order-display';

const icons = {
  received: ClipboardList,
  preparing: ChefHat,
  ready: ShoppingBag,
  collected: Check,
  rejected: X,
} as const;

export default function OrderStatusBadge({ status, compact = false }: { status: OrderStatus; compact?: boolean }) {
  const Icon = status === 'ready' || status === 'collected' ? CheckCircle2 : icons[status];
  return (
    <span className={`order-status-badge tone-${orderStatusTone[status]}${compact ? ' compact' : ''}`}>
      <Icon size={compact ? 13 : 14} />
      {orderStatusLabels[status]}
    </span>
  );
}
