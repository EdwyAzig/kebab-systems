import Stripe from 'stripe';
import type { ChatGPTUser } from '../../app/chatgpt-auth';
import { BusinessError, businessSettings } from '../business-settings';
import { commercialPlans, referralBusiness, sameBusinessLocation } from '../referral-domain';
import { mutateProgram, programContext, readProgram } from '../referral-service';
import { identityId, mutateVenue } from '../customer-service';
import { readSecret, writeSecret } from '../server-vault';
import { readRecord, writeRecord } from '../platform-store';
import { loadSettings } from '../store';
import { ownedVenue } from '../venue-registry';
import { qualifyingMonths, type BillingMonth } from '../billing-domain';
import { providerConfig, requirePlatformAdmin } from './provider-config';

type BillingConfig = { mode: 'test' | 'live'; termsUrl: string; taxBehavior: 'inclusive' | 'exclusive'; webhookSecret: string; prices: Record<string, { monthly: string; setup: string }> };
type SubscriptionLink = { attemptId: string; ownerId: string; planId: string; referralId?: string; sessionId: string; customerId?: string; subscriptionId?: string; mode: 'test' | 'live'; createdAt: string; termsUrl: string; invoices: (BillingMonth & { chargeId: string })[] };
export const billingConfig = () => readSecret<BillingConfig>('platform-payments', 'billing');
export async function billingInfo(ownerId?: string) {
  const [config, stripe] = await Promise.all([billingConfig(), providerConfig('stripe')]);
  const record = ownerId ? await readRecord<SubscriptionLink>('subscription', ownerId, ownerId) : null;
  return { configured: Boolean(config && stripe?.secretKey && config.mode === stripe.mode && stripe.publicUrl), mode: config?.mode, termsUrl: config?.termsUrl, taxBehavior: config?.taxBehavior, plans: commercialPlans, subscribed: Boolean(record?.value.subscriptionId), pending: Boolean(record?.value.sessionId && !record.value.subscriptionId) };
}
export async function prepareBilling(body: Record<string, unknown>) {
  await requirePlatformAdmin(); const config = await providerConfig('stripe');
  if (!config?.secretKey || !config.publicUrl) throw new BusinessError('Configura prima Stripe.', 409);
  if (typeof body.termsUrl !== 'string' || !['inclusive', 'exclusive'].includes(String(body.taxBehavior)) || body.taxReady !== true || typeof body.webhookSecret !== 'string' || !body.webhookSecret.startsWith('whsec_')) throw new BusinessError('Completa condizioni, imposte e webhook.');
  const terms = new URL(body.termsUrl); if (terms.protocol !== 'https:' || terms.username || terms.password) throw new BusinessError('Le condizioni devono avere un indirizzo HTTPS.');
  const stripe = new Stripe(config.secretKey, { httpClient: Stripe.createFetchHttpClient() }); const prices: BillingConfig['prices'] = {};
  for (const plan of commercialPlans) {
    const product = await stripe.products.create({ name: `Gestionale ${plan.name}`, metadata: { planId: plan.id } }, { idempotencyKey: `saas-product-v1:${config.mode}:${plan.id}` });
    const monthly = await stripe.prices.create({ product: product.id, currency: 'eur', unit_amount: plan.monthlyCents, recurring: { interval: 'month' }, tax_behavior: body.taxBehavior as 'inclusive' | 'exclusive' }, { idempotencyKey: `saas-monthly-v1:${config.mode}:${plan.id}:${body.taxBehavior}` });
    const setup = await stripe.prices.create({ product: product.id, currency: 'eur', unit_amount: plan.setupCents, tax_behavior: body.taxBehavior as 'inclusive' | 'exclusive' }, { idempotencyKey: `saas-setup-v1:${config.mode}:${plan.id}:${body.taxBehavior}` });
    prices[plan.id] = { monthly: monthly.id, setup: setup.id };
  }
  await writeSecret('platform-payments', 'billing', { mode: config.mode, termsUrl: terms.href, taxBehavior: body.taxBehavior, webhookSecret: body.webhookSecret, prices });
  return { ok: true };
}
export async function subscribe(user: ChatGPTUser, body: Record<string, unknown>) {
  const venue = await ownedVenue(user.userId); if (!venue) throw new BusinessError('Crea prima il locale.', 409);
  const [config, platform] = await Promise.all([billingConfig(), providerConfig('stripe')]);
  if (!config || !platform?.secretKey || config.mode !== platform.mode || !platform.publicUrl || !config.prices[String(body.planId)]) throw new BusinessError('Le attivazioni a pagamento non sono ancora aperte.', 409);
  if (body.acceptTerms !== true) throw new BusinessError('Accetta le condizioni del servizio.');
  const old = await readRecord<SubscriptionLink>('subscription', venue.ownerId, venue.ownerId); const stripe = new Stripe(platform.secretKey, { httpClient: Stripe.createFetchHttpClient() });
  if (old?.value.subscriptionId) { const customer = old.value.customerId; if (!customer) throw new BusinessError('Abbonamento già attivo.', 409); return { url: (await stripe.billingPortal.sessions.create({ customer, return_url: `${platform.publicUrl}/gestione?section=restaurant` })).url }; }
  if (old?.value.sessionId) { const previous = await stripe.checkout.sessions.retrieve(old.value.sessionId); if (previous.status === 'open' && previous.url) return { url: previous.url }; if (previous.status === 'complete') throw new BusinessError('Pagamento ricevuto, attendo la conferma del fornitore.', 409); }
  const settings = await loadSettings(venue.ownerId); const identity = businessSettings(settings).identity;
  const location = referralBusiness({ restaurantName: settings.name, city: identity.city, address: identity.address });
  let referralId: string | undefined;
  if (body.inviteToken) {
    const referral = (await readProgram(programContext(null).scope)).referrals.find(r => r.inviteToken === body.inviteToken);
    if (!referral || referral.status !== 'pending' || !sameBusinessLocation(referral.businessKey, location.businessKey) || referral.ownerId === venue.ownerId || referral.customerId === await identityId(user)) throw new BusinessError('L’invito non è attribuibile a questo locale.', 409);
    referralId = referral.id;
    const claim = await readRecord<{ ownerId: string }>('referral-subscription', referralId, 'platform-payments');
    if (claim && claim.value.ownerId !== venue.ownerId) throw new BusinessError('L’invito è già associato a un’attivazione.', 409);
    if (!claim) await writeRecord('referral-subscription', referralId, 'platform-payments', { ownerId: venue.ownerId });
  }
  const reservation: SubscriptionLink = { attemptId: old?.value.sessionId ? crypto.randomUUID() : old?.value.attemptId ?? crypto.randomUUID(), ownerId: venue.ownerId, planId: String(body.planId), referralId, sessionId: '', mode: config.mode, createdAt: new Date().toISOString(), termsUrl: config.termsUrl, invoices: [] };
  if (old && !old.value.sessionId && Date.now() - Date.parse(old.value.createdAt) < 30000) throw new BusinessError('Attivazione in corso. Riprova tra pochi secondi.', 409);
  const reserved = await writeRecord('subscription', venue.ownerId, venue.ownerId, reservation, old?.version ?? 0);
  const price = config.prices[reservation.planId];
  const session = await stripe.checkout.sessions.create({ mode: 'subscription', client_reference_id: venue.ownerId, customer_email: user.email, line_items: [{ price: price.monthly, quantity: 1 }, { price: price.setup, quantity: 1 }], billing_address_collection: 'required', tax_id_collection: { enabled: true }, automatic_tax: { enabled: true }, subscription_data: { metadata: { ownerId: venue.ownerId, planId: reservation.planId, referralId: referralId ?? '' } }, metadata: { ownerId: venue.ownerId }, success_url: `${platform.publicUrl}/gestione?section=restaurant&abbonamento=ritorno`, cancel_url: `${platform.publicUrl}/gestione?section=restaurant` }, { idempotencyKey: `subscription:${reservation.attemptId}` });
  await writeRecord('subscription', venue.ownerId, venue.ownerId, { ...reservation, sessionId: session.id }, reserved.version);
  if (!session.url) throw new BusinessError('Checkout non disponibile.', 502);
  return { url: session.url };
}
export async function processBillingInvoice(stripe: Stripe, invoiceId: string) {
  const invoice = await stripe.invoices.retrieve(invoiceId); const parent = invoice.parent?.subscription_details; const subscriptionId = typeof parent?.subscription === 'string' ? parent.subscription : parent?.subscription.id;
  if (!subscriptionId) return;
  const subscription = await stripe.subscriptions.retrieve(subscriptionId); const ownerId = subscription.metadata.ownerId; if (!ownerId) return;
  const stored = await readRecord<SubscriptionLink>('subscription', ownerId, ownerId); const config = await billingConfig();
  if (!stored || !config || invoice.livemode !== (stored.value.mode === 'live') || stored.value.planId !== subscription.metadata.planId || config.mode !== stored.value.mode) return;
  const saved = stored.value; const prices = config.prices[saved.planId]; const customer = typeof invoice.customer === 'string' ? invoice.customer : invoice.customer?.id;
  const stripeCustomer = typeof subscription.customer === 'string' ? subscription.customer : subscription.customer.id;
  if (!prices || customer !== stripeCustomer || (saved.customerId && saved.customerId !== customer) || (saved.subscriptionId && saved.subscriptionId !== subscriptionId)) throw new BusinessError('Fattura non corrispondente al locale.', 409);
  const lines = await stripe.invoices.listLineItems(invoice.id, { limit: 100 });
  const monthly = lines.data.find(line => (typeof line.pricing?.price_details?.price === 'string' ? line.pricing.price_details.price : line.pricing?.price_details?.price.id) === prices.monthly && !line.parent?.subscription_item_details?.proration);
  if (!monthly) return;
  const payments = await stripe.invoicePayments.list({ invoice: invoice.id, limit: 100 });
  const intentId = payments.data.find(p => p.status === 'paid' && (p.amount_paid ?? 0) >= invoice.total && p.payment.type === 'payment_intent')?.payment.payment_intent;
  const intent = intentId ? await stripe.paymentIntents.retrieve(typeof intentId === 'string' ? intentId : intentId.id, { expand: ['latest_charge'] }) : null;
  const charge = intent && typeof intent.latest_charge === 'object' ? intent.latest_charge : null;
  const plan = commercialPlans.find(p => p.id === saved.planId)!;
  const month: BillingMonth & { chargeId: string } = { invoiceId, periodStart: monthly.period.start, periodEnd: monthly.period.end, live: invoice.livemode, setupPaid: lines.data.some(line => (typeof line.pricing?.price_details?.price === 'string' ? line.pricing.price_details.price : line.pricing?.price_details?.price.id) === prices.setup && line.amount >= plan.setupCents), valid: invoice.status === 'paid' && invoice.amount_paid >= invoice.total && invoice.total > 0 && invoice.currency === 'eur' && ['subscription_create', 'subscription_cycle'].includes(invoice.billing_reason ?? '') && monthly.amount >= plan.monthlyCents && Boolean(charge?.paid && !charge.amount_refunded && !charge.disputed && intent?.status === 'succeeded' && intent.amount_received >= invoice.total), chargeId: charge?.id ?? '' };
  for (let retry = 0; retry < 4; retry++) { const current = await readRecord<SubscriptionLink>('subscription', ownerId, ownerId); if (!current) return; const next = { ...current.value, subscriptionId, customerId: customer, invoices: [...current.value.invoices.filter(i => i.invoiceId !== invoiceId), month] }; try { await writeRecord('subscription', ownerId, ownerId, next, current.version); break; } catch (e) { if (!(e instanceof BusinessError) || e.status !== 409 || retry === 3) throw e; } }
  if (charge && !(await readRecord('billing-charge', charge.id, 'platform-payments'))) await writeRecord('billing-charge', charge.id, 'platform-payments', { invoiceId, ownerId });
  if (!saved.referralId || !invoice.livemode) return;
  const current = (await readRecord<SubscriptionLink>('subscription', ownerId, ownerId))!; const count = qualifyingMonths(current.value.invoices); const scope = programContext(null).scope;
  const referral = (await readProgram(scope)).referrals.find(r => r.id === saved.referralId); if (!referral || referral.status === 'rejected') return;
  const rewardId = `referral-${referral.id}`; const qualified = count >= referral.terms.paidMonths;
  await mutateVenue(referral.ownerId, state => {
    state.referralRevisions ??= {}; if ((state.referralRevisions[referral.id] ?? 0) > current.version) return; state.referralRevisions[referral.id] = current.version;
    const reward = state.rewards.find(r => r.id === rewardId); if (reward) { if (!qualified) reward.revokedAt = new Date().toISOString(); else delete reward.revokedAt; return; }
    if (!qualified) return; const now = new Date(); state.rewards.push({ id: rewardId, code: `INVITO-${referral.id.replaceAll('-', '').slice(0,12).toUpperCase()}`, customerId: referral.customerId, ownerId: referral.ownerId, name: 'Un locale in più, un menù per te', valueCents: Math.min(1500, referral.terms.rewardCents), source: 'referral', pointsSpent: 0, createdAt: now.toISOString(), expiresAt: new Date(now.getTime() + referral.terms.expiryDays * 86400000).toISOString() });
  });
  await mutateProgram(scope, p => { const r = p.referrals.find(r => r.id === referral.id)!; if ((r.billingRevision ?? 0) > current.version) return; r.billingRevision = current.version; r.paidMonths = count; r.stage = 'subscribed'; r.status = qualified ? 'rewarded' : 'pending'; r.rewardId = qualified ? rewardId : undefined; r.updatedAt = new Date().toISOString(); });
}
export async function billingWebhook(request: Request) {
  const [config, platform] = await Promise.all([billingConfig(), providerConfig('stripe')]); const signature = request.headers.get('stripe-signature');
  if (!config?.webhookSecret || !platform?.secretKey || !signature) throw new BusinessError('Webhook non configurato o firma assente.', 400);
  const raw = await request.text(); if (raw.length > 1000000) throw new BusinessError('Richiesta troppo grande.', 413);
  const stripe = new Stripe(platform.secretKey, { httpClient: Stripe.createFetchHttpClient() }); let event: Stripe.Event; try { event = await stripe.webhooks.constructEventAsync(raw, signature, config.webhookSecret); } catch { throw new BusinessError('Firma non valida.', 400); }
  if (event.account || event.livemode !== (config.mode === 'live')) return;
  if (event.type === 'invoice.paid') await processBillingInvoice(stripe, (event.data.object as Stripe.Invoice).id);
  if (['charge.refunded', 'charge.dispute.created'].includes(event.type)) { const object = event.data.object as unknown as { id: string; charge?: string }; const id = object.charge ?? object.id; const index = await readRecord<{ invoiceId: string }>('billing-charge', id, 'platform-payments'); if (index) await processBillingInvoice(stripe, index.value.invoiceId); }
}
