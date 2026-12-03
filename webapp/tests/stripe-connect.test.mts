import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  defaultStripeConnectState,
  describeStripeStatus,
  normalizeStripeConnectState,
  paymentStatusFromIntent,
  stripeModeFromKey,
} from '../lib/payments/stripe-connect.ts';

describe('stripe connect helpers', () => {
  it('treats missing keys as unconfigured', () => {
    assert.equal(stripeModeFromKey(''), 'unconfigured');
    const status = describeStripeStatus(defaultStripeConnectState());
    assert.equal(status.configured, false);
    assert.match(status.message, /Chiavi Stripe assenti/);
  });

  it('detects test and live key prefixes', () => {
    assert.equal(stripeModeFromKey('sk_test_123'), 'test');
    assert.equal(stripeModeFromKey('rk_live_123'), 'live');
  });

  it('normalizes connect state and rejects bad account ids', () => {
    assert.deepEqual(normalizeStripeConnectState({ accountId: 'nope', connectionStatus: 'ready', chargesEnabled: true }), {
      accountId: '',
      connectionStatus: 'ready',
      chargesEnabled: true,
      updatedAt: '',
    });
    assert.equal(normalizeStripeConnectState({ accountId: 'acct_123ABC' }).accountId, 'acct_123ABC');
  });

  it('maps payment intent status without trusting the browser', () => {
    assert.equal(paymentStatusFromIntent('succeeded'), 'paid');
    assert.equal(paymentStatusFromIntent('canceled'), 'unpaid');
    assert.equal(paymentStatusFromIntent('processing'), null);
  });
});
