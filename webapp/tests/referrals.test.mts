import { test } from 'node:test';
import assert from 'node:assert/strict';
import { assertReferralAvailable, commercialPlans, directoryEntry, merchantRequest, referralBusiness } from '../lib/referral-domain.ts';
import type { Referral } from '../lib/referral-domain.ts';
const business = { restaurantName: 'Kèbab di Prova', city: 'Torino', address: 'Via Esempio 12' };
const key = referralBusiness(business).businessKey;
const now = new Date('2026-12-02T12:00:00Z');
function referral(overrides: Partial<Referral> = {}): Referral { return { id: 'ref', customerId: 'customer', createdAt: now.toISOString(), status: 'pending', paidMonths: 0, ...referralBusiness(business), ...overrides }; }
test('nomi con accenti, punteggiatura e spazi non aggirano il controllo della sede', () => {
  assert.equal(referralBusiness({ restaurantName: 'KEBAB DI PROVA', city: ' TORINO ', address: 'Via Esempio, 12' }).businessKey, key);
  assert.throws(() => assertReferralAvailable([referral()], key, 'another-customer', now), /già/);
  const renamed = referralBusiness({ ...business, restaurantName: 'Altro nome' }).businessKey;
  assert.throws(() => assertReferralAvailable([referral()], renamed, 'another-customer', now), /già/);
  assert.doesNotThrow(() => assertReferralAvailable([referral()], referralBusiness({ ...business, address: 'Via Esempio 13' }).businessKey, 'another-customer', now));
});
test('una sede premiata resta esclusa; una rinuncia ha un tempo di attesa e non perde l’esito storico', () => {
  assert.throws(() => assertReferralAvailable([referral({ status: 'rewarded' })], key, 'other', now), /già/);
  assert.throws(() => assertReferralAvailable([referral({ status: 'rejected', retryAfter: '2027-03-02T12:00:00Z' })], key, 'other', now), /Attendi/);
  assert.throws(() => assertReferralAvailable([referral({ status: 'rejected' })], key, 'other', now), /Attendi/);
  assert.doesNotThrow(() => assertReferralAvailable([referral({ status: 'rejected', retryAfter: '2026-12-01T12:00:00Z' })], key, 'other', now));
});
test('limite delle richieste include qualifiche in emissione ma non esiti conclusi', () => {
  const open = Array.from({ length: 5 }, (_, i) => referral({ id: String(i), businessKey: `other-${i}|city|street-${i}`, status: i === 4 ? 'qualified' : 'pending' }));
  assert.throws(() => assertReferralAvailable(open, key, 'customer', now), /cinque/);
  assert.doesNotThrow(() => assertReferralAvailable(open, key, 'other-customer', now));
});
test('registro pubblico non espone identità del referente, token, pagamenti o evidenze', () => {
  const exposed = directoryEntry(referral({ inviteToken: 'private-token', evidence: 'private-payment-reference', rewardId: 'private-reward', reason: 'private-review-reason' }));
  for (const field of ['customerId', 'inviteToken', 'evidence', 'rewardId', 'reason', 'paidMonths']) assert.equal(field in exposed, false, field);
});
test('richiesta commerciale richiede sede, contatti, scelta esplicita e consenso di contatto', () => {
  const body = { ...business, contactName: 'Gestore di prova', email: 'gestore@example.invalid', phone: '+39 000 000000', contactConsent: true, requestId: '00000000-0000-4000-8000-000000000001', planId: 'essential' };
  assert.equal(merchantRequest(body).planId, 'essential');
  for (const patch of [{ email: 'invalid' }, { phone: 'abcdefg' }, { contactConsent: false }, { planId: 'forged' }, { website: 'bot.example' }, { address: 'Senza civico' }, { requestId: '../../wrong' }]) assert.throws(() => merchantRequest({ ...body, ...patch }));
  assert.throws(() => referralBusiness({ ...business, city: 'a\nb' }));
});
test('canoni e costi sito conservano le due proposte richieste in centesimi', () => {
  assert.deepEqual(commercialPlans.map(p => [p.monthlyCents, p.setupCents]), [[3000, 5000], [5000, 10000]]);
});
