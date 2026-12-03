import type { Settings } from './catalog.ts';
import type { CartLine, Order, OrderLine } from './domain.ts';
import { BusinessError, businessSettings } from './business-settings.ts';
import { serviceDate } from './service-calendar.ts';

export type OrderBenefits = { customerId?: string; promotionCode?: string; rewardCode?: string };
export type Reward = { id: string; code: string; customerId: string; ownerId: string; name: string; valueCents: number; createdAt: string; expiresAt: string; source: 'loyalty' | 'referral'; pointsSpent: number; pointDebits?: { orderId: string; points: number }[]; usedByKey?: string; revokedAt?: string };
export function promotionDiscount(settings: Settings, lines: OrderLine[], options: OrderBenefits, previousOrders: Order[], now = new Date()) {
  const subtotalCents = lines.reduce((sum, line) => sum + line.totalCents, 0);
  const code = options.promotionCode?.trim().toUpperCase();
  if (!code) return { subtotalCents, discountCents: 0, totalCents: subtotalCents };
  const p = businessSettings(settings).promotions.find(p => p.enabled && p.code === code);
  if (!p) throw new BusinessError('Codice promozionale non valido o disattivato.');
  const day = serviceDate(now);
  if ((p.startsOn && day.day < p.startsOn) || (p.endsOn && day.day > p.endsOn) || !p.weekdays.includes(day.weekday) || day.time < p.startTime || day.time > p.endTime) throw new BusinessError('La promozione non è valida in questo momento.');
  if (subtotalCents < p.minimumCents) throw new BusinessError('La spesa minima della promozione non è stata raggiunta.');
  const accepted = previousOrders.filter(o => o.status !== 'rejected');
  if (p.maximumUses > 0 && accepted.filter(o => o.promotionCode === code).length >= p.maximumUses) throw new BusinessError('La promozione ha raggiunto il limite di utilizzi.');
  if (p.firstOrderOnly && (!options.customerId || accepted.some(o => o.customerId === options.customerId))) throw new BusinessError('Questa promozione richiede un account senza ordini precedenti nel locale.');
  const eligible = lines.filter(line => p.productIds.length === 0 || p.productIds.includes(line.productId)).reduce((sum, line) => sum + line.totalCents, 0);
  if (!eligible) throw new BusinessError('Il carrello non contiene i prodotti della promozione.');
  const discountCents = Math.min(eligible, p.kind === 'percent' ? Math.floor(eligible * p.value / 100) : p.value);
  return { subtotalCents, discountCents, totalCents: subtotalCents - discountCents, promotionCode: code };
}
export function loyaltySnapshot(settings: Settings, totalCents: number, customerId?: string, now = new Date()): Order['loyalty'] {
  const config = businessSettings(settings).loyalty;
  if (!config.enabled || !customerId) return undefined;
  return { points: Math.floor(totalCents / config.centsPerPoint), expiresAt: new Date(now.getTime() + config.expiryDays * 86400000).toISOString(), rewardPoints: config.rewardPoints, rewardCents: config.rewardCents };
}
export function loyaltyBalance(orders: Order[], rewards: Reward[], customerId: string, now = new Date()) {
  const eligible = orders.filter(o => o.customerId === customerId && o.status === 'collected' && o.paymentStatus === 'paid' && o.loyalty && Date.parse(o.loyalty.expiresAt) > now.getTime());
  const earned = eligible.reduce((sum, o) => sum + (o.loyalty?.points ?? 0), 0);
  const spent = rewards.filter(r => r.customerId === customerId && r.source === 'loyalty').flatMap(r => r.pointDebits ?? []).filter(debit => eligible.some(o => o.id === debit.orderId)).reduce((sum, debit) => sum + debit.points, 0);
  return { earned, spent, available: Math.max(0, earned - spent) };
}
export function allocateLoyaltyPoints(orders: Order[], rewards: Reward[], customerId: string, points: number, now = new Date()) {
  let remaining = points;
  const result: { orderId: string; points: number }[] = [];
  const eligible = orders.filter(o => o.customerId === customerId && o.status === 'collected' && o.paymentStatus === 'paid' && o.loyalty && Date.parse(o.loyalty.expiresAt) > now.getTime()).sort((a, b) => (a.loyalty?.expiresAt ?? '').localeCompare(b.loyalty?.expiresAt ?? ''));
  for (const order of eligible) {
    const spent = rewards.filter(r => r.customerId === customerId && r.source === 'loyalty').flatMap(r => r.pointDebits ?? []).filter(d => d.orderId === order.id).reduce((sum, d) => sum + d.points, 0);
    const take = Math.min(remaining, Math.max(0, (order.loyalty?.points ?? 0) - spent));
    if (take) result.push({ orderId: order.id, points: take });
    remaining -= take;
    if (!remaining) return result;
  }
  throw new BusinessError('Non hai abbastanza punti validi.');
}
export function checkPacking(order: Order, next: string, settings: Settings) {
  if (next !== 'ready' || !businessSettings(settings).packing.enabled) return;
  if (order.lines.some((_, i) => !order.packingChecked?.includes(i)) || (businessSettings(settings).packing.checkAccessories && !order.packingAccessories)) throw new BusinessError('Completa il controllo del sacchetto prima di segnare l’ordine pronto.', 409);
}
export function validatePacking(order: Order, checked: unknown, accessories: unknown) {
  if (!['received', 'preparing'].includes(order.status)) throw new BusinessError('Il confezionamento è modificabile durante la preparazione.', 409);
  if (!Array.isArray(checked) || checked.length > order.lines.length || checked.some(i => !Number.isInteger(i) || i < 0 || i >= order.lines.length) || typeof accessories !== 'boolean') throw new BusinessError('Controlli del confezionamento non validi.');
  return { packingChecked: [...new Set(checked)] as number[], packingAccessories: accessories };
}
export function safeFavorite(line: CartLine) {
  if (!line || typeof line.productId !== 'string' || typeof line.note !== 'string' || line.note.length > 160 || !Number.isInteger(line.quantity) || line.quantity < 1 || line.quantity > 20 || !line.selections || typeof line.selections !== 'object' || Array.isArray(line.selections) || Object.entries(line.selections).some(([id, values]) => id.length > 100 || !Array.isArray(values) || values.length > 40 || values.some(v => typeof v !== 'string' || v.length > 100))) throw new BusinessError('Preferito non valido.');
  return { productId: line.productId, quantity: line.quantity, note: line.note, selections: line.selections };
}
