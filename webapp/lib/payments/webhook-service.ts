import Stripe from 'stripe';
import { BusinessError } from '../business-settings';
import { readRecord } from '../platform-store';
import { withWorkspaceScope } from '../workspace-scope';
import { providerConfig } from './provider-config';
import { attemptFor, connection, reconcilePayment } from './payment-service';
import { paypalBase, paypalToken, providerRequest } from './remote-providers';
import { boundedBody } from '../request-safety';

export function withPaymentOwner<T>(ownerId: string, action: () => Promise<T>) {
  return withWorkspaceScope({ mode: 'live', ownerId, user: { userId: 'payment-webhook', email: '', displayName: '', fullName: null }, authenticated: false, role: 'customer' }, action);
}
export async function stripeWebhook(request: Request) {
  const config = await providerConfig('stripe'); const signature = request.headers.get('stripe-signature');
  if (!config?.secretKey || !config.webhookSecret) throw new BusinessError('Webhook non configurato.', 503);
  if (!signature) throw new BusinessError('Firma assente.', 400);
  const raw = new TextDecoder().decode(await boundedBody(request, 1_000_000));
  const stripe = new Stripe(config.secretKey, { httpClient: Stripe.createFetchHttpClient() });
  let event: Stripe.Event;
  try { event = await stripe.webhooks.constructEventAsync(raw, signature, config.webhookSecret); } catch { throw new BusinessError('Firma non valida.', 400); }
  if (!event.account || !['checkout.session.completed', 'checkout.session.async_payment_succeeded', 'checkout.session.async_payment_failed', 'charge.refunded'].includes(event.type)) return;
  let metadata: Stripe.Metadata | null | undefined; let remoteId: string | undefined;
  if (event.type === 'charge.refunded') {
    const charge = event.data.object as Stripe.Charge;
    if (typeof charge.payment_intent !== 'string') return;
    metadata = (await stripe.paymentIntents.retrieve(charge.payment_intent, {}, { stripeAccount: event.account })).metadata;
  } else { const session = event.data.object as Stripe.Checkout.Session; metadata = session.metadata; remoteId = session.id; }
  const ownerId = metadata?.ownerId; const orderId = metadata?.orderId; if (!ownerId || !orderId) return;
  await withPaymentOwner(ownerId, async () => {
    const [merchant, attempt] = await Promise.all([connection(ownerId, 'stripe'), attemptFor(ownerId, orderId)]);
    if (!attempt || attempt.value.provider !== 'stripe' || merchant?.accountId !== event.account || attempt.value.mode !== (event.livemode ? 'live' : 'test') || (remoteId && attempt.value.remoteId !== remoteId)) throw new BusinessError('Pagamento non corrispondente.', 409);
    await reconcilePayment(ownerId, orderId);
  });
}
export async function mollieWebhook(request: Request) {
  const url = new URL(request.url); const ownerId = url.searchParams.get('owner'); const orderId = url.searchParams.get('order'); const token = url.searchParams.get('token');
  if (!ownerId || !orderId || !token) throw new BusinessError('Riferimento non valido.', 400);
  const raw = await request.text(); if (raw.length > 2000) throw new BusinessError('Richiesta troppo grande.', 413);
  const id = new URLSearchParams(raw).get('id');
  await withPaymentOwner(ownerId, async () => { const attempt = await attemptFor(ownerId, orderId); if (!attempt || attempt.value.provider !== 'mollie' || attempt.value.id !== token || attempt.value.remoteId !== id) throw new BusinessError('Pagamento non corrispondente.', 400); await reconcilePayment(ownerId, orderId); });
}
export async function paypalWebhook(request: Request) {
  const config = await providerConfig('paypal'); if (!config?.webhookId) throw new BusinessError('Webhook non configurato.', 503);
  const raw = await request.text(); if (raw.length > 1000000) throw new BusinessError('Richiesta troppo grande.', 413);
  const event = JSON.parse(raw);
  const token = await paypalToken(config);
  const verified = await providerRequest<{ verification_status: string }>(`${paypalBase(config.mode)}/v1/notifications/verify-webhook-signature`, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ auth_algo: request.headers.get('paypal-auth-algo'), cert_url: request.headers.get('paypal-cert-url'), transmission_id: request.headers.get('paypal-transmission-id'), transmission_sig: request.headers.get('paypal-transmission-sig'), transmission_time: request.headers.get('paypal-transmission-time'), webhook_id: config.webhookId, webhook_event: event }) });
  if (verified.verification_status !== 'SUCCESS') throw new BusinessError('Firma non valida.', 400);
  if (!['CHECKOUT.ORDER.APPROVED', 'PAYMENT.CAPTURE.COMPLETED', 'PAYMENT.CAPTURE.REFUNDED', 'PAYMENT.CAPTURE.REVERSED'].includes(event.event_type)) return;
  const remoteId = event.event_type === 'CHECKOUT.ORDER.APPROVED' ? event.resource?.id : event.resource?.supplementary_data?.related_ids?.order_id;
  if (typeof remoteId !== 'string') return;
  const index = await readRecord<{ ownerId: string; orderId: string }>('payment-remote', `paypal:${remoteId}`, 'platform-payments');
  if (!index) throw new BusinessError('Pagamento in preparazione. Riprovare.', 503);
  await withPaymentOwner(index.value.ownerId, () => reconcilePayment(index.value.ownerId, index.value.orderId));
}
