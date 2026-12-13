import assert from 'node:assert/strict';
import { before, after, describe, it } from 'node:test';
import Stripe from 'stripe';
import { businessSettings } from '../lib/business-settings.ts';
import { defaultSettings } from '../lib/catalog.ts';
import type { Order } from '../lib/domain.ts';
import { withWorkspaceScope } from '../lib/workspace-scope.ts';
import { writeSecret, seal, unseal } from '../lib/server-vault.ts';
import { paymentOptions, startOrderPayment, reconcilePayment } from '../lib/payments/payment-service.ts';
import { stripeWebhook } from '../lib/payments/webhook-service.ts';
import { readProviderPayment, createProviderCheckout } from '../lib/payments/remote-providers.ts';
import { qualifyingMonths } from '../lib/billing-domain.ts';
import type { MerchantConnection, PaymentAttempt } from '../lib/payments/payment-service.ts';
import { paymentLabel } from '../lib/payment-display.ts';
import { processBillingInvoice } from '../lib/payments/billing-service.ts';
import { writeRecord, readRecord } from '../lib/platform-store.ts';
import { readProgram } from '../lib/referral-service.ts';
import { venueState } from '../lib/customer-service.ts';
import { POST as businessPost } from '../app/api/business/route.ts';
import { GET as studioGet, POST as studioPost } from '../app/api/studio/route.ts';

const originalFetch = globalThis.fetch;
const tables: Record<string, Record<string, unknown>[]> = { platform_records: [], restaurant_settings: [], demo_orders: [] };
const calls: { host: string; path: string; method: string; body: string }[] = [];
let stripeTotal = 1000; let stripeRefunded = false; let stripePaid = true;
let mollieProfile = 'pfl_one'; let paypalPayee = 'merchant_one'; let paypalCaptured = false;
let firstMonthRefunded = false;
const json = (value: unknown) => Response.json(value);
const scope = { mode: 'live' as const, ownerId: 'owner-one', user: { userId: 'owner-one', email: 'synthetic@example.test', displayName: 'Prova', fullName: null }, role: 'owner' as const, authenticated: true, slug: 'locale-prova' };
const order: Order = { id: 'order-one', code: 'A001', pickupNumber: 1, totalCents: 1000, subtotalCents: 1000, discountCents: 0, customerName: 'Prova', createdAt: new Date().toISOString(), pickup: new Date().toISOString(), status: 'received', paymentStatus: 'unpaid', paymentProvider: 'stripe', paymentMode: 'test', version: 1, lines: [], channel: 'web' };
before(async () => {
  process.env.REBITES_STRIPE_CHECKOUT = 'test';
  process.env.SUPABASE_URL = 'https://synthetic.supabase.co'; process.env.SUPABASE_SERVICE_ROLE_KEY = 'synthetic-server-key'; process.env.KEBAB_PERSISTENCE = 'supabase'; process.env.PLATFORM_VAULT_KEY = Buffer.alloc(32, 7).toString('base64');
  globalThis.fetch = async (input, init = {}) => {
    const url = new URL(typeof input === 'string' || input instanceof URL ? input : input.url); const method = init.method ?? 'GET'; const body = typeof init.body === 'string' ? init.body : ''; calls.push({ host: url.hostname, path: url.pathname, method, body });
    if (url.hostname === 'synthetic.supabase.co') {
      const table = tables[url.pathname.split('/').at(-1)!]; if (!table) throw new Error('Unexpected database table');
      const filtered = () => table.filter(row => [...url.searchParams].every(([key,v]) => v.startsWith('eq.') ? String(row[key]) === v.slice(3) : v.startsWith('in.(') ? v.slice(4, -1).split(',').includes(String(row[key])) : true));
      if (method === 'POST') { const data = JSON.parse(body); if (table.some(row => row.id && row.id === data.id)) return Response.json({ code: '23505' }, { status: 409 }); table.push(data); return json([data]); }
      if (method === 'PATCH') { const rows = filtered(); for (const row of rows) Object.assign(row, JSON.parse(body)); return json(rows); }
      const rows = filtered(); return json(new Headers(init.headers).get('accept')?.includes('vnd.pgrst.object') ? rows[0] ?? null : rows);
    }
    if (url.hostname === 'api.stripe.com') {
      if (url.pathname === '/v1/subscriptions/sub_one') return json({ id:'sub_one',customer:'cus_one',metadata:{ownerId:'new-venue',planId:'essential',referralId:'ref_one'} });
      const month = url.pathname.includes('month2') || url.searchParams.get('invoice') === 'in_month2' ? 2 : 1;
      if (/^\/v1\/invoices\/in_month[12]$/.test(url.pathname)) return json({id:`in_month${month}`,parent:{subscription_details:{subscription:'sub_one'}},customer:'cus_one',livemode:true,status:'paid',amount_paid:month===1?8000:3000,total:month===1?8000:3000,currency:'eur',billing_reason:month===1?'subscription_create':'subscription_cycle'});
      if (/^\/v1\/invoices\/in_month[12]\/lines$/.test(url.pathname)) return json({data:[{id:`line_${month}`,pricing:{price_details:{price:'price_month'}},amount:3000,period:{start:month*30*86400,end:(month+1)*30*86400},parent:{subscription_item_details:{proration:false}}},...(month===1?[{pricing:{price_details:{price:'price_setup'}},amount:5000}]:[])],has_more:false});
      if (url.pathname === '/v1/invoice_payments') return json({data:[{id:`inpay_${month}`,status:'paid',amount_paid:month===1?8000:3000,payment:{type:'payment_intent',payment_intent:`pi_month${month}`}}],has_more:false});
      if (/^\/v1\/payment_intents\/pi_month[12]$/.test(url.pathname)) return json({id:`pi_month${month}`,status:'succeeded',amount_received:month===1?8000:3000,latest_charge:{id:`ch_month${month}`,paid:true,amount_refunded:month===1&&firstMonthRefunded?8000:0,disputed:false}});
      if (url.pathname === '/v1/accounts/acct_one') return json({ id: 'acct_one', charges_enabled: true });
      if (url.pathname === '/v1/checkout/sessions' && method === 'POST') { const form = new URLSearchParams(body); assert.equal(form.get('line_items[0][price_data][unit_amount]'), '1000'); assert.equal(new Headers(init.headers).get('stripe-account'), 'acct_one'); return json({ id: 'cs_one', url: 'https://checkout.stripe.com/c/pay/synthetic' }); }
      if (url.pathname === '/v1/checkout/sessions/cs_one') return json({ id: 'cs_one', amount_total: stripeTotal, currency: 'eur', payment_status: stripePaid ? 'paid' : 'unpaid', livemode: false, metadata: { ownerId: 'owner-one', orderId: 'order-one' }, payment_intent: { id: 'pi_one', latest_charge: { id: 'ch_one', refunded: stripeRefunded } } });
    }
    if (url.hostname === 'api.mollie.com' && url.pathname === '/v2/payments/tr_one') return json({ id: 'tr_one', profileId: mollieProfile, mode: 'test', status: 'paid', amount: { value: '10.00', currency: 'EUR' }, metadata: { ownerId: 'owner-one', orderId: 'order-one' } });
    if (url.hostname === 'api-m.sandbox.paypal.com') {
      if (url.pathname === '/v1/oauth2/token') return json({ access_token: 'synthetic-token' });
      if (url.pathname === '/v2/checkout/orders/pp_one/capture') { paypalCaptured = true; assert.equal(new Headers(init.headers).get('PayPal-Request-Id')?.length, 38); }
      if (url.pathname.startsWith('/v2/checkout/orders/pp_one')) return json({ id: 'pp_one', status: paypalCaptured ? 'COMPLETED' : 'APPROVED', purchase_units: [{ custom_id: 'order-one', payee: { merchant_id: paypalPayee }, amount: { value: '10.00', currency_code: 'EUR' }, ...(paypalCaptured ? { payments: { captures: [{ id: 'cap_one', status: 'COMPLETED', amount: { value: '10.00', currency_code: 'EUR' } }] } } : {}) }] });
    }
    throw new Error(`Unexpected outbound request: ${url.hostname}${url.pathname}`);
  };
  for (const owner of ['owner-one', 'owner-two']) { const settings = defaultSettings(); settings.business = businessSettings(settings); settings.business.payments.providers = ['stripe']; tables.restaurant_settings.push({ owner_id: owner, value: JSON.stringify(settings) }); }
  tables.demo_orders.push({ id: order.id, owner_id: 'owner-one', payload: JSON.stringify(order), status: order.status, version: 1 });
  await writeSecret('platform-payments', 'stripe', { mode: 'test', secretKey: 'sk_test_synthetic', webhookSecret: 'whsec_synthetic', publicUrl: 'https://app.example.test' });
  await writeSecret('owner-one', 'payment:stripe', { provider: 'stripe', mode: 'test', status: 'ready', accountId: 'acct_one', updatedAt: new Date().toISOString() });
});
after(() => { globalThis.fetch = originalFetch; });
describe('checkout e conferma con trasporti simulati', () => {
  it('cifra le credenziali e respinge un archivio alterato', async () => { const envelope = await seal({ secret: 'private-test-value' }); assert.equal(JSON.stringify(envelope).includes('private-test-value'), false); assert.deepEqual(await unseal(envelope), { secret: 'private-test-value' }); await assert.rejects(() => unseal({ ...envelope, payload: Buffer.alloc(64).toString('base64') })); });
  it('offre solo i conti del locale corretto', async () => { await withWorkspaceScope(scope, async () => { assert.equal((await paymentOptions('owner-one'))[0]?.id, 'stripe'); assert.deepEqual(await paymentOptions('owner-two'), []); }); });
  it('blocca Stripe se il locale deve ancora verificare il cliente', async () => {
    const pending: Order = { ...order, id: 'beer-order', requiresAdultAccount: true, accessCustomerId: 'unverified-customer' };
    const outboundBefore = calls.filter(call => call.host === 'api.stripe.com').length;
    await withWorkspaceScope(scope, () => assert.rejects(() => startOrderPayment(scope.ownerId, pending, '/locale/locale-prova'), /maggiore età/));
    assert.equal(calls.filter(call => call.host === 'api.stripe.com').length, outboundBefore);
  });
  it('usa importi server e riusa il checkout senza creare due addebiti', async () => { await withWorkspaceScope(scope, async () => { const a = await startOrderPayment('owner-one', order, '/locale/locale-prova'); const b = await startOrderPayment('owner-one', order, '/locale/locale-prova'); assert.deepEqual(a, b); assert.equal(calls.filter(c => c.path === '/v1/checkout/sessions' && c.method === 'POST').length, 1); }); });
  it('non conferma importi diversi e non accetta un evento per un altro conto', async () => { await withWorkspaceScope(scope, async () => { stripeTotal = 999; await assert.rejects(() => reconcilePayment('owner-one', 'order-one'), /Importo/); stripeTotal = 1000; const payload = JSON.stringify({ id: 'evt_other', type: 'checkout.session.completed', livemode: false, account: 'acct_other', data: { object: { id: 'cs_one', metadata: { ownerId: 'owner-one', orderId: 'order-one' } } } }); const signature = Stripe.webhooks.generateTestHeaderString({ payload, secret: 'whsec_synthetic' }); await assert.rejects(() => stripeWebhook(new Request('https://app.example.test/api/payments/stripe/webhook', { method: 'POST', headers: { 'stripe-signature': signature }, body: payload })), /non corrispondente/); assert.equal(JSON.parse(String(tables.demo_orders[0].payload)).paymentStatus, 'unpaid'); }); });
  it('rifiuta firme alterate e non marca pagato finché il fornitore è in attesa', async () => { await withWorkspaceScope(scope, async () => { await assert.rejects(() => stripeWebhook(new Request('https://app.example.test/api/payments/stripe/webhook', { method: 'POST', headers: { 'stripe-signature': 't=1,v1=invalid' }, body: '{}' })), /Firma non valida/); stripePaid = false; assert.deepEqual(await reconcilePayment('owner-one', 'order-one'), { status: 'pending' }); assert.equal(JSON.parse(String(tables.demo_orders[0].payload)).paymentStatus, 'unpaid'); stripePaid = true; }); });
  it('conferma e riconcilia una consegna ripetuta, poi un rimborso', async () => { await withWorkspaceScope(scope, async () => { assert.deepEqual(await reconcilePayment('owner-one','order-one'), { status: 'paid' }); const version = tables.demo_orders[0].version; await reconcilePayment('owner-one','order-one'); assert.equal(tables.demo_orders[0].version, version); stripeRefunded = true; await reconcilePayment('owner-one','order-one'); assert.equal(JSON.parse(String(tables.demo_orders[0].payload)).paymentStatus, 'refunded'); }); });
});
describe('Mollie e PayPal', () => {
  const attempt: PaymentAttempt = { id: '12345678-1234-1234-1234-123456789012', ownerId: 'owner-one', orderId: 'order-one', provider: 'mollie', remoteId: 'tr_one', checkoutUrl: '', amountCents: 1000, currency: 'EUR', mode: 'test', status: 'pending', createdAt: new Date().toISOString() };
  const merchant: MerchantConnection = { provider: 'mollie', mode: 'test', status: 'ready', accountId: 'org_one', profileId: 'pfl_one', accessToken: 'synthetic-token', expiresAt: Date.now()+3600000, updatedAt: '' };
  it('legge Mollie dal server e rifiuta profili differenti', async () => { assert.equal((await readProviderPayment(attempt, { mode: 'test' }, merchant)).status, 'paid'); mollieProfile = 'pfl_other'; await assert.rejects(() => readProviderPayment(attempt, { mode: 'test' }, merchant), /non corrispondente/); mollieProfile = 'pfl_one'; });
  it('non acquisisce PayPal per un beneficiario differente', async () => { paypalPayee='other'; await assert.rejects(() => readProviderPayment({ ...attempt, provider: 'paypal', remoteId: 'pp_one' }, { mode: 'test', clientId: 'test-client', clientSecret: 'test-secret', partnerApproved: true }, { ...merchant, merchantId: 'merchant_one' }), /non corrispondente/); assert.equal(paypalCaptured,false); paypalPayee='merchant_one'; });
  it('acquisisce PayPal dopo approvazione e verifica il risultato canonico', async () => { const result = await readProviderPayment({ ...attempt, provider:'paypal',remoteId:'pp_one' }, { mode:'test',clientId:'test-client',clientSecret:'test-secret',partnerApproved:true }, {...merchant,merchantId:'merchant_one'}); assert.equal(result.status,'paid'); assert.equal(result.amountCents,1000); });
  it('respinge servizi che non hanno un adattatore operativo', async () => { await assert.rejects(() => createProviderCheckout('satispay',{mode:'test'},merchant,attempt,'https://app.example.test'), /non disponibile/); });
});
describe('premi referral', () => {
  const month = (n: number) => ({invoiceId: `in_${n}`,periodStart:n*30*86400,periodEnd:(n+1)*30*86400,valid:true,setupPaid:n===1,live:true});
  it('conta mesi distinti e pagati, con costo iniziale pagato', () => { assert.equal(qualifyingMonths([month(1),month(1),month(2)]),2); assert.equal(qualifyingMonths([{...month(1),valid:false},month(2)]),0); assert.equal(qualifyingMonths([{...month(1),live:false},month(2)]),0); assert.equal(qualifyingMonths([month(1),{...month(2),periodEnd:month(2).periodStart+86400}]),1); });
  it('distingue demo, prova del fornitore e incasso', () => { assert.equal(paymentLabel({...order,paymentStatus:'paid'}),'Pagato · prova'); assert.equal(paymentLabel({...order,paymentMode:'live',paymentStatus:'paid'}),'Pagato'); assert.match(paymentLabel(order,true),/demo/); });
  it('emette un solo buono dopo due fatture canoniche e lo revoca al rimborso', async () => {
    await writeSecret('platform-payments','billing',{mode:'live',prices:{essential:{monthly:'price_month',setup:'price_setup'}},termsUrl:'https://example.test/terms'});
    await writeRecord('subscription','new-venue','new-venue',{attemptId:'synthetic',ownerId:'new-venue',planId:'essential',referralId:'ref_one',sessionId:'cs_subscription',mode:'live',createdAt:new Date().toISOString(),invoices:[]});
    await writeRecord('referral-program','platform-v1','platform-v1',{leads:[],referrals:[{id:'ref_one',ownerId:'owner-one',customerId:'customer_one',restaurantName:'Nuovo locale',status:'pending',paidMonths:0,createdAt:new Date().toISOString(),terms:{paidMonths:2,rewardCents:1500,expiryDays:90}}]});
    const stripe = new Stripe('sk_live_synthetic',{httpClient:Stripe.createFetchHttpClient()});
    await processBillingInvoice(stripe,'in_month1'); assert.equal((await venueState('owner-one'))?.value.rewards.length ?? 0,0);
    await processBillingInvoice(stripe,'in_month2'); await processBillingInvoice(stripe,'in_month2');
    const rewards=(await venueState('owner-one'))!.value.rewards; assert.equal(rewards.length,1); assert.equal(rewards[0].valueCents,1500); assert.equal((await readProgram('platform-v1')).referrals[0].status,'rewarded');
    firstMonthRefunded=true; await processBillingInvoice(stripe,'in_month1');
    assert.ok((await venueState('owner-one'))!.value.rewards[0].revokedAt); assert.equal((await readProgram('platform-v1')).referrals[0].paidMonths,0);
    assert.equal((await readRecord<{invoices:unknown[]}>('subscription','new-venue','new-venue'))!.value.invoices.length,2);
  });
});
describe('permessi cliente nel locale risolto dal server', () => {
  const customerScope = { ...scope, role: 'customer' as const, user: { ...scope.user, userId: 'customer-user' } };
  const request = (body: unknown) => new Request('https://app.example.test/api/live/business', {method:'POST',headers:{origin:'https://app.example.test','Content-Type':'application/json'},body:JSON.stringify(body)});
  it('salva il profilo nel locale senza cercare un locale intestato al cliente', async () => { await withWorkspaceScope(customerScope,async()=>{const r=await businessPost(request({action:'profile',name:'Cliente sintetico',consentMarketing:false})); assert.equal(r.status,200);}); });
  it('non consente agli ospiti di scrivere profili e ai clienti di cambiare il menù', async () => { await withWorkspaceScope({...customerScope,authenticated:false},async()=>assert.equal((await businessPost(request({action:'profile',name:'Ospite',consentMarketing:false}))).status,401)); await withWorkspaceScope(customerScope,async()=>assert.equal((await studioPost(request({action:'settings',settings:defaultSettings()}))).status,403)); });
  it('non mostra gli ordini di altri clienti', async () => { await withWorkspaceScope(customerScope,async()=>{const r=await studioGet();const b=await r.json() as {orders:Order[]};assert.deepEqual(b.orders,[]);}); });
});

it('qualifica il premio collaboratore dopo una mensilità canonica, senza duplicarlo',async()=>{
  firstMonthRefunded=false;
  const saved=(await readRecord<Record<string,unknown>>('subscription','new-venue','new-venue'))!;
  await writeRecord('subscription','new-venue','new-venue',{...saved.value,referralId:'ref_one_month',invoices:[]},saved.version);
  const previous=(await readRecord('referral-program','platform-v1','platform-v1'))!;
  await writeRecord('referral-program','platform-v1','platform-v1',{leads:[],referrals:[{id:'ref_one_month',ownerId:'collaborator:winner',customerId:'winner_customer',restaurantName:'Locale sintetico',status:'pending',paidMonths:0,createdAt:new Date().toISOString(),terms:{paidMonths:1,rewardCents:1500,expiryDays:90}}]},previous.version);
  const stripe=new Stripe('sk_live_synthetic',{httpClient:Stripe.createFetchHttpClient()});
  await processBillingInvoice(stripe,'in_month1');await processBillingInvoice(stripe,'in_month1');
  const state=(await venueState('collaborator:winner'))!.value;
  assert.equal(state.rewards.length,1);assert.equal(state.rewards[0].customerId,'winner_customer');assert.equal(state.rewards[0].valueCents,1500);
  assert.equal((await readProgram('platform-v1')).referrals[0].paidMonths,1);assert.equal((await readProgram('platform-v1')).referrals[0].status,'rewarded');
  firstMonthRefunded=true;await processBillingInvoice(stripe,'in_month1');assert.ok((await venueState('collaborator:winner'))!.value.rewards[0].revokedAt);
});
