import type { Order } from './domain.ts';
export function paymentLabel(order: Pick<Order, 'paymentStatus' | 'paymentProvider' | 'paymentMode'>, demo = false) {
  const label = order.paymentStatus === 'paid' ? 'Pagato' : order.paymentStatus === 'refunded' ? 'Rimborsato' : order.paymentProvider ? 'Pagamento in attesa' : 'Da pagare al ritiro';
  return label + (demo ? ' · demo' : order.paymentMode === 'test' ? ' · prova' : '');
}
