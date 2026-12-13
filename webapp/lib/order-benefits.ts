import type { Settings } from './catalog';
import { quote } from './domain';
import type { CartLine, Order } from './domain';
import { BusinessError, businessSettings } from './business-settings';
import { loyaltySnapshot, promotionDiscount } from './business-domain';
import { emptyVenueState, mutateVenue, venueState } from './customer-service';
import { workspaceScope } from './workspace-scope';

export type BusinessOrderInput = { lines: CartLine[]; customerId?: string; promotionCode?: string; rewardCode?: string; paymentProvider?: Order['paymentProvider']; key: string };
export async function quoteBenefits(ownerId: string, settings: Settings, data: BusinessOrderInput, orders: Order[]) {
  if (data.promotionCode !== undefined && (typeof data.promotionCode !== 'string' || data.promotionCode.length > 30)) throw new BusinessError('Codice promozionale non valido.');
  if (data.rewardCode !== undefined && (typeof data.rewardCode !== 'string' || data.rewardCode.length > 40)) throw new BusinessError('Codice premio non valido.');
  if (data.promotionCode && data.rewardCode) throw new BusinessError('Usa un solo codice sconto o premio per ordine.');
  const base = quote(settings, data.lines);
  const priced = promotionDiscount(settings, base.lines, data, orders);
  let rewardCode: string | undefined;
  if (data.rewardCode) {
    const state = (await venueState(ownerId))?.value ?? emptyVenueState();
    const reward = state.rewards.find(r => r.code === data.rewardCode?.trim().toUpperCase() && r.customerId === data.customerId && r.ownerId === ownerId);
    if (!reward || reward.revokedAt || Date.parse(reward.expiresAt) <= Date.now() || (reward.usedByKey && reward.usedByKey !== data.key)) throw new BusinessError('Buono non disponibile, scaduto o già utilizzato.');
    if (reward.source === 'loyalty' && reward.pointDebits?.some(debit => !orders.some(o => o.id === debit.orderId && o.customerId === data.customerId && o.status === 'collected' && o.paymentStatus === 'paid'))) throw new BusinessError('Il buono non è disponibile dopo l’annullamento o il rimborso dell’ordine che ha generato i punti.');
    rewardCode = reward.code;
    priced.discountCents = Math.min(priced.subtotalCents, reward.valueCents);
    priced.totalCents = priced.subtotalCents - priced.discountCents;
  }
  const config = businessSettings(settings);
  if (data.paymentProvider && priced.totalCents < 50) throw new BusinessError('Per questo importo scegli il pagamento al ritiro.');
  if (priced.subtotalCents < config.payments.minimumOrderCents) throw new BusinessError('La spesa minima del locale non è stata raggiunta.');
  if (!data.paymentProvider) {
    if (!config.payments.payAtPickup || (!config.payments.cashAtPickup && !config.payments.cardAtPickup)) throw new BusinessError('Il pagamento al ritiro non è disponibile.');
    if (config.payments.maximumPickupCents > 0 && priced.totalCents > config.payments.maximumPickupCents) throw new BusinessError('Questo ordine supera il limite consentito per il pagamento al ritiro.');
  }
  return { lines: base.lines, ...priced, ...(rewardCode ? { rewardCode } : {}), ...(data.customerId ? { customerId: data.customerId } : {}), loyalty: loyaltySnapshot(settings, priced.totalCents, data.customerId) };
}
type PlacementInput = BusinessOrderInput & { channel?: Order['channel']; accessCustomerId?: string };

export async function quoteOrderForPlacement(ownerId: string, settings: Settings, data: PlacementInput, orders: Order[]) {
  const priced = await quoteBenefits(ownerId, settings, data, orders);
  const scope = workspaceScope();
  const staffCounterOrder = data.channel === 'counter' && scope?.role !== 'customer';
  const requiresAdultAccount = scope?.mode === 'live' && !staffCounterOrder && priced.lines.some(line => line.containsBeer);
  if (requiresAdultAccount && (!scope?.authenticated || !data.accessCustomerId)) {
    throw new BusinessError('Accedi con un’email verificata per ordinare birra.', 401);
  }
  return { ...priced, requiresAdultAccount: requiresAdultAccount || undefined };
}

export async function claimBenefits(ownerId: string, settings: Settings, data: PlacementInput, orders: Order[]) {
  await quoteOrderForPlacement(ownerId, settings, data, orders);
  if (!data.promotionCode && !data.rewardCode) return;
  await mutateVenue(ownerId, state => {
    if (data.promotionCode) {
      const code = data.promotionCode.trim().toUpperCase();
      const promotion = businessSettings(settings).promotions.find(p => p.code === code)!;
      if (!state.claims.some(c => c.key === data.key)) {
        const placed = orders.filter(o => o.promotionCode === code && o.status !== 'rejected').length;
        const pending = state.claims.filter(c => c.code === code && !orders.some(o => o.promotionCode === code && o.idempotencyKey === c.key)).length;
        if (promotion.maximumUses > 0 && placed + pending >= promotion.maximumUses) throw new BusinessError('La promozione ha raggiunto il limite di utilizzi.');
        state.claims.push({ code, key: data.key, createdAt: new Date().toISOString() });
      }
    }
    if (data.rewardCode) {
      const reward = state.rewards.find(r => r.code === data.rewardCode?.trim().toUpperCase() && r.customerId === data.customerId);
      if (!reward || (reward.usedByKey && reward.usedByKey !== data.key)) throw new BusinessError('Questo buono è già stato utilizzato.', 409);
      reward.usedByKey = data.key;
    }
  });
}
export async function releaseBenefits(ownerId: string, data: BusinessOrderInput) {
  if (!data.promotionCode && !data.rewardCode) return;
  await mutateVenue(ownerId, state => { state.claims = state.claims.filter(c => c.key !== data.key); for (const reward of state.rewards) if (reward.usedByKey === data.key) delete reward.usedByKey; });
}
