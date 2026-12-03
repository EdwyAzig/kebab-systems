import Stripe from 'stripe';
import { BusinessError } from '../business-settings.ts';

export type StripeConnectMode = 'unconfigured' | 'test' | 'live';
export type StripeConnectionStatus = 'not_connected' | 'onboarding' | 'ready';

export type StripeConnectState = {
  accountId: string;
  connectionStatus: StripeConnectionStatus;
  chargesEnabled: boolean;
  updatedAt: string;
};

export type StripePlatformStatus = {
  configured: boolean;
  mode: StripeConnectMode;
  connectionStatus: StripeConnectionStatus;
  chargesEnabled: boolean;
  accountId: string | null;
  message: string;
};

function secretKey() {
  return process.env.STRIPE_SECRET_KEY?.trim() || '';
}

function webhookSecret() {
  return process.env.STRIPE_WEBHOOK_SECRET?.trim() || '';
}

export function stripeModeFromKey(key = secretKey()): StripeConnectMode {
  if (/^(sk|rk)_live_/.test(key)) return 'live';
  return /^(sk|rk)_test_/.test(key) ? 'test' : 'unconfigured';
}

export function createStripeClient(key = secretKey()) {
  if (stripeModeFromKey(key) === 'unconfigured') throw new BusinessError('Stripe deve essere configurato dall’amministrazione della piattaforma.', 503);
  return new Stripe(key, { typescript: true, httpClient: Stripe.createFetchHttpClient() });
}

export function defaultStripeConnectState(): StripeConnectState {
  return { accountId: '', connectionStatus: 'not_connected', chargesEnabled: false, updatedAt: '' };
}

export function normalizeStripeConnectState(input: Partial<StripeConnectState> | undefined): StripeConnectState {
  const defaults = defaultStripeConnectState();
  if (!input || typeof input !== 'object') return defaults;
  const connectionStatus = input.connectionStatus;
  const validStatus = connectionStatus === 'not_connected' || connectionStatus === 'onboarding' || connectionStatus === 'ready'
    ? connectionStatus
    : 'not_connected';
  return {
    accountId: typeof input.accountId === 'string' && /^acct_[a-zA-Z0-9]+$/.test(input.accountId) ? input.accountId : '',
    connectionStatus: validStatus,
    chargesEnabled: Boolean(input.chargesEnabled),
    updatedAt: typeof input.updatedAt === 'string' ? input.updatedAt.slice(0, 40) : '',
  };
}

export function describeStripeStatus(state: StripeConnectState, key = secretKey()): StripePlatformStatus {
  const mode = stripeModeFromKey(key);
  if (mode === 'unconfigured') {
    return {
      configured: false,
      mode,
      connectionStatus: 'not_connected',
      chargesEnabled: false,
      accountId: null,
      message: 'Chiavi Stripe assenti: il collegamento reale non è attivo. Preferenze e loghi restano solo informativi.',
    };
  }
  if (state.connectionStatus === 'ready' && state.chargesEnabled && state.accountId) {
    return {
      configured: true,
      mode,
      connectionStatus: 'ready',
      chargesEnabled: true,
      accountId: state.accountId,
      message: mode === 'test'
        ? 'Conto Stripe collegato in modalità di test. Gli addebiti non sono produzione.'
        : 'Conto Stripe collegato. Usa solo ambienti e chiavi di produzione collaudati.',
    };
  }
  if (state.accountId) {
    return {
      configured: true,
      mode,
      connectionStatus: 'onboarding',
      chargesEnabled: false,
      accountId: state.accountId,
      message: 'Onboarding Stripe avviato: completa i dati sul conto collegato prima di accettare pagamenti online.',
    };
  }
  return {
    configured: true,
    mode,
    connectionStatus: 'not_connected',
    chargesEnabled: false,
    accountId: null,
    message: mode === 'test'
      ? 'Stripe è configurato in test. Avvia l’onboarding Connect del locale.'
      : 'Stripe è configurato. Avvia l’onboarding Connect del locale.',
  };
}

/** SaaS / direct charges: merchant account with full dashboard (Accounts v2). */
export async function createConnectedMerchantAccount(stripe: Stripe, email?: string, ownerId?: string) {
  const account = await stripe.v2.core.accounts.create({
    contact_email: email || undefined,
    display_name: 'Locale kebab',
    dashboard: 'full',
    identity: { country: 'it' },
    configuration: {
      merchant: {
        capabilities: {
          card_payments: { requested: true },
        },
      },
    },
    defaults: {
      responsibilities: {
        fees_collector: 'stripe',
        losses_collector: 'stripe',
      },
      currency: 'eur',
    },
  }, ownerId ? { idempotencyKey: `merchant:${ownerId}` } : undefined);
  return account;
}

export async function createAccountOnboardingLink(stripe: Stripe, accountId: string, returnUrl: string, refreshUrl: string) {
  const link = await stripe.v2.core.accountLinks.create({
    account: accountId,
    use_case: {
      type: 'account_onboarding',
      account_onboarding: {
        configurations: ['merchant'],
        refresh_url: refreshUrl,
        return_url: returnUrl,
      },
    },
  });
  return link;
}

export async function createDashboardLink(_stripe: Stripe, _accountId: string, _refreshUrl: string) {
  return { url: 'https://dashboard.stripe.com/' };
}

export async function refreshConnectedCapabilities(stripe: Stripe, accountId: string) {
  const account = await stripe.v2.core.accounts.retrieve(accountId, { include: ['configuration.merchant'] });
  const cardStatus = (account as { configuration?: { merchant?: { capabilities?: { card_payments?: { status?: string } } } } })
    .configuration?.merchant?.capabilities?.card_payments?.status;
  return {
    accountId,
    chargesEnabled: cardStatus === 'active',
    connectionStatus: (cardStatus === 'active' ? 'ready' : 'onboarding') as StripeConnectionStatus,
  };
}

export async function createDirectChargePaymentIntent(stripe: Stripe, input: {
  accountId: string;
  amountCents: number;
  currency?: string;
  orderId: string;
  ownerId: string;
  customerName: string;
}) {
  if (!Number.isSafeInteger(input.amountCents) || input.amountCents < 50) {
    throw new BusinessError('Importo pagamento non valido.');
  }
  return stripe.paymentIntents.create({
    amount: input.amountCents,
    currency: input.currency ?? 'eur',
    metadata: {
      orderId: input.orderId,
      ownerId: input.ownerId,
      customerName: input.customerName.slice(0, 80),
    },
    // Direct charge on the connected account (SaaS).
  }, {
    stripeAccount: input.accountId,
    idempotencyKey: `order-pay-${input.ownerId}-${input.orderId}`,
  });
}

export function constructStripeEvent(payload: string | Buffer, signature: string) {
  const secret = webhookSecret();
  if (!secret) throw new BusinessError('Webhook Stripe non configurato (STRIPE_WEBHOOK_SECRET).', 501);
  const stripe = createStripeClient();
  return stripe.webhooks.constructEvent(payload, signature, secret);
}

export function paymentStatusFromIntent(status: string): 'unpaid' | 'paid' | 'refunded' | null {
  if (status === 'succeeded') return 'paid';
  if (status === 'canceled') return 'unpaid';
  return null;
}
