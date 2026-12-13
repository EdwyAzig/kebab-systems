import Stripe from 'stripe';
import type { Order } from '../domain';
import { BusinessError, businessSettings } from '../business-settings';
import { listOrders, loadSettings, updatePaymentStatus } from '../store';
import { readRecord, writeRecord } from '../platform-store';
import { providerConfig, publicProviderSetup, type ProviderId } from './provider-config';
import { readSecret } from '../server-vault';
import { workspaceScope } from '../workspace-scope';
import { requireAdultCustomer } from '../customer-age';

export type PaymentAttempt = { id: string; ownerId: string; orderId: string; provider: ProviderId; remoteId: string; checkoutUrl: string; amountCents: number; currency: 'EUR'; mode: 'test' | 'live'; status: 'creating' | 'pending' | 'paid' | 'refunded' | 'failed'; createdAt: string };
export type MerchantConnection = { provider: ProviderId; mode: 'test' | 'live'; status: 'onboarding' | 'ready' | 'revoked'; accountId?: string; profileId?: string; accessToken?: string; refreshToken?: string; expiresAt?: number; merchantId?: string; updatedAt: string };
export async function connection(ownerId: string, provider: ProviderId) {
  const saved = await readSecret<MerchantConnection>(ownerId, `payment:${provider}`);
  if (saved) return saved;
  return null;
}
export async function paymentOptions(ownerId: string) {
  const release = process.env.REBITES_STRIPE_CHECKOUT;
  if (release !== 'test' && release !== 'live') return [];
  if (release === 'live' && process.env.REBITES_DATA_ENV === 'staging') return [];
  const selected = businessSettings(await loadSettings(ownerId)).payments.providers;
  if (!selected.includes('stripe')) return [];
  const [merchant, config] = await Promise.all([connection(ownerId, 'stripe'), providerConfig('stripe')]);
  if (!config || config.mode !== release || merchant?.mode !== release || merchant.status !== 'ready' || !publicProviderSetup('stripe', config).configured) return [];
  return [{ id: 'stripe' as const, mode: release, ready: true }];
}
export async function attemptFor(ownerId: string, orderId: string) { return readRecord<PaymentAttempt>('order-payment', `${ownerId}:${orderId}`, ownerId); }
function safeCheckoutUrl(value: string, provider: ProviderId) {
  const url = new URL(value); const hosts: Record<ProviderId, string[]> = { stripe: ['checkout.stripe.com'], mollie: ['mollie.com'], paypal: ['paypal.com'], satispay: ['satispay.com'] };
  if (url.protocol !== 'https:' || !hosts[provider].some(host => url.hostname === host || url.hostname.endsWith(`.${host}`))) throw new BusinessError('Il fornitore ha restituito un collegamento non valido.', 502);
  return value;
}
export async function startOrderPayment(ownerId: string, order: Order, returnPath: string, returnOrigin?: string) {
  if (!order.paymentProvider) throw new BusinessError('Scegli un pagamento online.');
  await requireAdultCustomer(ownerId, order);
  const provider = order.paymentProvider;
  if (!(await paymentOptions(ownerId)).some(option => option.id === provider && option.mode === order.paymentMode)) throw new BusinessError('Il pagamento online non è abilitato per questo locale.', 409);
  const [config, merchant] = await Promise.all([providerConfig(provider), connection(ownerId, provider)]);
  if (!config || !merchant || merchant.status !== 'ready' || merchant.mode !== config.mode) throw new BusinessError('Questo pagamento non è disponibile. Il locale deve completare il collegamento.', 409);
  if (workspaceScope()?.mode !== 'live') throw new BusinessError('I pagamenti reali non si attivano nella demo.', 403);
  if (!config.publicUrl) throw new BusinessError('La piattaforma deve configurare l’indirizzo pubblico dei pagamenti.', 503);
  if (!Number.isSafeInteger(order.totalCents) || order.totalCents < 50 || order.paymentStatus === 'refunded' || order.status === 'rejected') throw new BusinessError('Ordine non pagabile.', 409);
  const previous = await attemptFor(ownerId, order.id);
  if (previous && previous.value.mode !== config.mode) throw new BusinessError('Il fornitore ha cambiato ambiente. Crea un nuovo ordine.', 409);
  if (previous?.value.status === 'paid' || order.paymentStatus === 'paid') return { paid: true };
  if (previous?.value.checkoutUrl) return { url: previous.value.checkoutUrl };
  if (previous && Date.now() - Date.parse(previous.value.createdAt) < 30000) throw new BusinessError('Pagamento in preparazione. Riprova tra pochi secondi.', 409);
  const attempt: PaymentAttempt = previous?.value ?? { id: crypto.randomUUID(), ownerId, orderId: order.id, provider, remoteId: '', checkoutUrl: '', amountCents: order.totalCents, currency: 'EUR', mode: config.mode, status: 'creating', createdAt: new Date().toISOString() };
  if (attempt.provider !== provider || attempt.amountCents !== order.totalCents) throw new BusinessError('Il pagamento non corrisponde all’ordine.', 409);
  const reserved = await writeRecord('order-payment', `${ownerId}:${order.id}`, ownerId, attempt, previous?.version ?? 0);
  const base = returnOrigin ?? config.publicUrl; const path = returnPath.startsWith('/') && !returnPath.startsWith('//') ? returnPath : '/gestione';
  const returnUrl = `${base}${path}${path.includes('?') ? '&' : '?'}ordine=${encodeURIComponent(order.id)}&pagamento=ritorno`;
  let remoteId: string; let checkoutUrl: string;
  if (provider === 'stripe') {
    if (!config.secretKey || !merchant.accountId) throw new BusinessError('Stripe non configurato.', 503);
    const stripe = new Stripe(config.secretKey, { httpClient: Stripe.createFetchHttpClient() });
    const account = await stripe.accounts.retrieve(merchant.accountId);
    if ('deleted' in account || !account.charges_enabled) throw new BusinessError('Stripe sta verificando il locale.', 409);
    const session = await stripe.checkout.sessions.create({ mode: 'payment', line_items: [{ price_data: { currency: 'eur', unit_amount: order.totalCents, product_data: { name: `Ordine ${order.pickupNumber ?? order.code}` } }, quantity: 1 }], metadata: { ownerId, orderId: order.id }, payment_intent_data: { metadata: { ownerId, orderId: order.id } }, success_url: returnUrl, cancel_url: returnUrl + '&annullato=1' }, { stripeAccount: merchant.accountId, idempotencyKey: `checkout:${attempt.id}` });
    if (!session.url) throw new BusinessError('Checkout non disponibile.', 502);
    remoteId = session.id; checkoutUrl = session.url;
  } else {
    const { createProviderCheckout } = await import('./remote-providers');
    ({ remoteId, checkoutUrl } = await createProviderCheckout(provider, config, merchant, attempt, returnUrl));
  }
  const ready: PaymentAttempt = { ...attempt, remoteId, checkoutUrl: safeCheckoutUrl(checkoutUrl, provider), status: 'pending' };
  await writeRecord('order-payment', `${ownerId}:${order.id}`, ownerId, ready, reserved.version);
  const index = await readRecord<{ ownerId: string; orderId: string }>('payment-remote', `${provider}:${remoteId}`, 'platform-payments');
  if (!index) await writeRecord('payment-remote', `${provider}:${remoteId}`, 'platform-payments', { ownerId, orderId: order.id });
  return { url: ready.checkoutUrl };
}
export async function reconcilePayment(ownerId: string, orderId: string) {
  const stored = await attemptFor(ownerId, orderId); if (!stored?.value.remoteId) throw new BusinessError('Pagamento non trovato.', 404);
  const attempt = stored.value; const [config, merchant] = await Promise.all([providerConfig(attempt.provider), connection(ownerId, attempt.provider)]);
  if (!config || !merchant || config.mode !== attempt.mode || merchant.mode !== attempt.mode) throw new BusinessError('Collegamento del pagamento non valido.', 409);
  let status: 'paid' | 'pending' | 'refunded'; let amountCents: number; let currency: string;
  if (attempt.provider === 'stripe') {
    const stripe = new Stripe(config.secretKey!, { httpClient: Stripe.createFetchHttpClient() });
    const session = await stripe.checkout.sessions.retrieve(attempt.remoteId, { expand: ['payment_intent.latest_charge'] }, { stripeAccount: merchant.accountId });
    const intent = typeof session.payment_intent === 'object' ? session.payment_intent : null;
    const charge = intent && typeof intent.latest_charge === 'object' ? intent.latest_charge : null;
    status = charge?.refunded ? 'refunded' : session.payment_status === 'paid' ? 'paid' : 'pending'; amountCents = session.amount_total ?? -1; currency = session.currency ?? '';
    if (session.id !== attempt.remoteId || session.metadata?.ownerId !== ownerId || session.metadata?.orderId !== orderId || session.livemode !== (attempt.mode === 'live')) throw new BusinessError('Il pagamento non appartiene a questo ordine.', 409);
  } else { const { readProviderPayment } = await import('./remote-providers'); ({ status, amountCents, currency } = await readProviderPayment(attempt, config, merchant)); }
  if (amountCents !== attempt.amountCents || currency.toUpperCase() !== attempt.currency) throw new BusinessError('Importo o valuta del pagamento non corrispondenti.', 409);
  if (status !== 'pending') {
    for (let retry = 0; retry < 4; retry++) {
      const order = (await listOrders(ownerId)).find(item => item.id === orderId); if (!order || order.totalCents !== amountCents || order.paymentProvider !== attempt.provider) throw new BusinessError('Ordine non corrispondente al pagamento.', 409);
      if (order.paymentStatus === status || order.paymentStatus === 'refunded') break;
      if (status === 'paid') await requireAdultCustomer(ownerId, order);
      try { await updatePaymentStatus(ownerId, orderId, order.version, status); break; } catch (error) { if (retry === 3 || !(error instanceof Error && 'status' in error && error.status === 409)) throw error; }
    }
    const current = await attemptFor(ownerId, orderId); if (current && current.value.status !== 'refunded') await writeRecord('order-payment', `${ownerId}:${orderId}`, ownerId, { ...current.value, status }, current.version);
  }
  return { status };
}
