import { DomainError, nextStatusAllowed } from './domain.ts';
import type { Order, OrderStatus } from './domain.ts';

export type TransitionOptions = {
  acknowledgeScheduled?: boolean;
  collection?: { mode: 'paid' | 'unpaid_override'; reason?: string };
};

/** Applied inside the version-checked write, together with the order status. */
export function checkOrderTransition(order: Order, next: OrderStatus, options: TransitionOptions = {}) {
  if (options.acknowledgeScheduled === true) {
    if (order.status !== 'received' || next !== 'received') throw new DomainError('Puoi confermare solo un nuovo ordine programmato.', 409);
    order.acknowledgedAt = new Date().toISOString();
    return;
  }
  if (!nextStatusAllowed(order.status, next)) throw new DomainError('Questo cambio di stato non è consentito.', 409);
  if (order.paymentProvider && order.paymentStatus !== 'paid' && next !== 'rejected') throw new DomainError('Attendi la conferma del pagamento online.', 409);
  if (next !== 'collected' || order.paymentStatus === 'paid') return;
  if (order.paymentStatus !== 'unpaid') throw new DomainError('Controlla il pagamento prima della consegna.', 409);
  if (options.collection?.mode === 'paid') {
    order.paymentStatus = 'paid';
    order.collection = { at: new Date().toISOString(), mode: 'paid' };
  } else if (options.collection?.mode === 'unpaid_override') {
    const reason = options.collection.reason;
    if (typeof reason !== 'string' || reason.trim().length < 5 || reason.length > 160) throw new DomainError('Scrivi il motivo della consegna senza incasso (5–160 caratteri).');
    order.collection = { at: new Date().toISOString(), mode: 'unpaid_override', reason: reason.trim() };
  } else {
    throw new DomainError('Incassa prima del ritiro oppure conferma esplicitamente la consegna senza incasso.', 409);
  }
}
