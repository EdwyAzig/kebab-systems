import { BusinessError } from '../business-settings';
import { writeSecret } from '../server-vault';
import type { ProviderConfig, ProviderId } from './provider-config';
import type { MerchantConnection, PaymentAttempt } from './payment-service';

type Json = Record<string, unknown>;
export async function providerRequest<T>(url: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(url, { ...init, signal: AbortSignal.timeout(15000), redirect: 'error' });
  if (!response.ok) throw new BusinessError(response.status === 401 || response.status === 403 ? 'Autorizzazione del fornitore da rinnovare.' : 'Il fornitore non ha completato la richiesta. Riprova.', response.status === 401 || response.status === 403 ? 409 : 502);
  return response.json() as Promise<T>;
}
const basic = (id: string, secret: string) => `Basic ${Buffer.from(`${id}:${secret}`).toString('base64')}`;
export const paypalBase = (mode: 'test' | 'live') => mode === 'live' ? 'https://api-m.paypal.com' : 'https://api-m.sandbox.paypal.com';
export async function paypalToken(config: ProviderConfig) {
  if (!config.clientId || !config.clientSecret) throw new BusinessError('PayPal non configurato.', 503);
  return (await providerRequest<{ access_token: string }>(`${paypalBase(config.mode)}/v1/oauth2/token`, { method: 'POST', headers: { Authorization: basic(config.clientId, config.clientSecret), 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'grant_type=client_credentials' })).access_token;
}
export function paypalAssertion(clientId: string, merchantId: string) { return `${Buffer.from(JSON.stringify({ alg: 'none' })).toString('base64url')}.${Buffer.from(JSON.stringify({ iss: clientId, payer_id: merchantId })).toString('base64url')}.`; }
function paypalHeaders(config: ProviderConfig, token: string, merchant: MerchantConnection, key?: string) {
  if (!config.clientId || !merchant.merchantId || !config.partnerApproved) throw new BusinessError('Collegamento PayPal da completare.', 409);
  return { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', 'PayPal-Auth-Assertion': paypalAssertion(config.clientId, merchant.merchantId), ...(config.attributionId ? { 'PayPal-Partner-Attribution-Id': config.attributionId } : {}), ...(key ? { 'PayPal-Request-Id': key } : {}) };
}
export async function mollieToken(config: ProviderConfig, merchant: MerchantConnection, ownerId: string) {
  if (!merchant.accessToken) throw new BusinessError('Collega prima Mollie.', 409);
  if ((merchant.expiresAt ?? 0) > Date.now() + 60000) return merchant.accessToken;
  if (!config.clientId || !config.clientSecret || !merchant.refreshToken) throw new BusinessError('Autorizza di nuovo Mollie.', 409);
  const tokens = await providerRequest<{ access_token: string; refresh_token: string; expires_in: number }>('https://api.mollie.com/oauth2/tokens', { method: 'POST', headers: { Authorization: basic(config.clientId, config.clientSecret), 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: merchant.refreshToken }).toString() });
  await writeSecret(ownerId, 'payment:mollie', { ...merchant, accessToken: tokens.access_token, refreshToken: tokens.refresh_token, expiresAt: Date.now() + tokens.expires_in * 1000, updatedAt: new Date().toISOString() });
  return tokens.access_token;
}
function money(cents: number) { return (cents / 100).toFixed(2); }
export function cents(value: unknown) { if (typeof value !== 'string' || !/^\d+\.\d{2}$/.test(value)) throw new BusinessError('Importo del fornitore non valido.', 502); return Number(value.split('.')[0]) * 100 + Number(value.split('.')[1]); }
export async function createProviderCheckout(provider: ProviderId, config: ProviderConfig, merchant: MerchantConnection, attempt: PaymentAttempt, returnUrl: string) {
  const webhook = `${config.publicUrl}/api/payments/${provider}/webhook?owner=${encodeURIComponent(attempt.ownerId)}&order=${encodeURIComponent(attempt.orderId)}&token=${encodeURIComponent(attempt.id)}`;
  if (provider === 'mollie') {
    const token = await mollieToken(config, merchant, attempt.ownerId);
    const payment = await providerRequest<{ id: string; _links: { checkout?: { href: string } } }>('https://api.mollie.com/v2/payments', { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', 'Idempotency-Key': attempt.id }, body: JSON.stringify({ amount: { currency: 'EUR', value: money(attempt.amountCents) }, description: `Ordine ${attempt.orderId}`, redirectUrl: returnUrl, webhookUrl: webhook, profileId: merchant.profileId, testmode: config.mode === 'test', metadata: { orderId: attempt.orderId, ownerId: attempt.ownerId } }) });
    if (!payment._links.checkout?.href) throw new BusinessError('Mollie non ha aperto il checkout.', 502);
    return { remoteId: payment.id, checkoutUrl: payment._links.checkout.href };
  }
  if (provider === 'paypal') {
    const token = await paypalToken(config);
    const order = await providerRequest<{ id: string; links: { rel: string; href: string }[] }>(`${paypalBase(config.mode)}/v2/checkout/orders`, { method: 'POST', headers: paypalHeaders(config, token, merchant, attempt.id), body: JSON.stringify({ intent: 'CAPTURE', purchase_units: [{ reference_id: attempt.orderId, custom_id: attempt.orderId, payee: { merchant_id: merchant.merchantId }, amount: { currency_code: 'EUR', value: money(attempt.amountCents) } }], payment_source: { paypal: { experience_context: { user_action: 'PAY_NOW', shipping_preference: 'NO_SHIPPING', return_url: returnUrl, cancel_url: returnUrl + '&annullato=1' } } } }) });
    const link = order.links.find(item => item.rel === 'payer-action' || item.rel === 'approve'); if (!link) throw new BusinessError('PayPal non ha aperto il checkout.', 502);
    return { remoteId: order.id, checkoutUrl: link.href };
  }
  throw new BusinessError('Fornitore non disponibile.', 409);
}
export async function readProviderPayment(attempt: PaymentAttempt, config: ProviderConfig, merchant: MerchantConnection): Promise<{ status: 'paid' | 'pending' | 'refunded'; amountCents: number; currency: string }> {
  if (attempt.provider === 'mollie') {
    const token = await mollieToken(config, merchant, attempt.ownerId);
    const payment = await providerRequest<{ id: string; status: string; mode: string; amount: { value: string; currency: string }; amountRefunded?: { value: string }; metadata?: Json; profileId?: string }>(`https://api.mollie.com/v2/payments/${encodeURIComponent(attempt.remoteId)}${config.mode === 'test' ? '?testmode=true' : ''}`, { headers: { Authorization: `Bearer ${token}` } });
    if (payment.id !== attempt.remoteId || payment.profileId !== merchant.profileId || payment.mode !== config.mode || payment.metadata?.orderId !== attempt.orderId || payment.metadata?.ownerId !== attempt.ownerId) throw new BusinessError('Mollie: pagamento non corrispondente all’ordine.', 409);
    const amountCents = cents(payment.amount.value); const refunded = payment.amountRefunded ? cents(payment.amountRefunded.value) : 0;
    return { status: refunded >= amountCents ? 'refunded' : payment.status === 'paid' ? 'paid' : 'pending', amountCents, currency: payment.amount.currency };
  }
  if (attempt.provider === 'paypal') {
    const token = await paypalToken(config); const headers = paypalHeaders(config, token, merchant);
    type PaypalOrder = { id: string; status: string; purchase_units: { custom_id?: string; payee?: { merchant_id?: string }; amount?: { value: string; currency_code: string }; payments?: { captures?: { id: string; status: string; amount: { value: string; currency_code: string } }[] } }[] };
    let order = await providerRequest<PaypalOrder>(`${paypalBase(config.mode)}/v2/checkout/orders/${encodeURIComponent(attempt.remoteId)}`, { headers });
    if (order.id !== attempt.remoteId || order.purchase_units.length !== 1 || order.purchase_units[0].custom_id !== attempt.orderId || order.purchase_units[0].payee?.merchant_id !== merchant.merchantId) throw new BusinessError('PayPal: pagamento non corrispondente all’ordine.', 409);
    if (order.status === 'APPROVED') order = await providerRequest<PaypalOrder>(`${paypalBase(config.mode)}/v2/checkout/orders/${encodeURIComponent(attempt.remoteId)}/capture`, { method: 'POST', headers: paypalHeaders(config, token, merchant, `c-${attempt.id}`), body: '{}' });
    if (order.id !== attempt.remoteId || order.purchase_units.length !== 1 || order.purchase_units[0].custom_id !== attempt.orderId || order.purchase_units[0].payee?.merchant_id !== merchant.merchantId) throw new BusinessError('Acquisizione PayPal non corrispondente all’ordine.', 409);
    const unit = order.purchase_units[0]; const capture = unit.payments?.captures?.[0];
    const amount = capture?.amount ?? unit.amount; if (!amount) throw new BusinessError('Importo PayPal non disponibile.', 502);
    return { status: capture?.status === 'REFUNDED' ? 'refunded' : order.status === 'COMPLETED' && capture?.status === 'COMPLETED' ? 'paid' : 'pending', amountCents: cents(amount.value), currency: amount.currency_code };
  }
  throw new BusinessError('Pagamento non supportato.', 409);
}
