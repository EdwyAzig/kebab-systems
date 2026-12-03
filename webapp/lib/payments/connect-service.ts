import { BusinessError } from '../business-settings';
import { readRecord, writeRecord } from '../platform-store';
import { writeSecret } from '../server-vault';
import type { ChatGPTUser } from '../../app/chatgpt-auth';
import { providerConfig, publicProviderSetup, supportedProviders, type ProviderId } from './provider-config';
import { connection, type MerchantConnection } from './payment-service';
import { mollieToken, paypalBase, paypalToken, providerRequest } from './remote-providers';

type OAuthState = { provider: ProviderId; ownerId: string; userId: string; trackingId: string; expiresAt: number; used: boolean };
export async function connectSummary(ownerId: string) {
  return Promise.all(supportedProviders.map(async provider => {
    const [config, merchant] = await Promise.all([providerConfig(provider.id), connection(ownerId, provider.id)]);
    return { ...provider, ...publicProviderSetup(provider.id, config), status: merchant && merchant.mode === config?.mode ? merchant.status : 'not_connected', updatedAt: merchant?.updatedAt ?? null };
  }));
}
export async function refreshConnection(provider: ProviderId, ownerId: string) {
  const [config, merchant] = await Promise.all([providerConfig(provider), connection(ownerId, provider)]);
  if (!config || !merchant || config.mode !== merchant.mode) throw new BusinessError('Collega prima il conto del locale.', 409);
  let ready = false; let profileId = merchant.profileId;
  if (provider === 'mollie') {
    const token = await mollieToken(config, merchant, ownerId); const headers = { Authorization: `Bearer ${token}` };
    const [onboarding, profiles] = await Promise.all([providerRequest<{ canReceivePayments: boolean }>('https://api.mollie.com/v2/onboarding/me', { headers }), providerRequest<{ _embedded: { profiles: { id: string; status: string }[] } }>('https://api.mollie.com/v2/profiles', { headers })]);
    const profile = profiles._embedded.profiles.find(p => p.status === 'verified') ?? (config.mode === 'test' ? profiles._embedded.profiles[0] : undefined); profileId = profile?.id; ready = Boolean(profile && (config.mode === 'test' || onboarding.canReceivePayments));
  } else if (provider === 'paypal') {
    const token = await paypalToken(config); const details = await providerRequest<{ merchant_id: string; payments_receivable: boolean; primary_email_confirmed: boolean; oauth_integrations?: unknown[] }>(`${paypalBase(config.mode)}/v1/customer/partners/${encodeURIComponent(config.partnerId!)}/merchant-integrations/${encodeURIComponent(merchant.merchantId!)}`, { headers: { Authorization: `Bearer ${token}` } });
    ready = details.merchant_id === merchant.merchantId && details.payments_receivable && details.primary_email_confirmed && Boolean(details.oauth_integrations?.length);
  } else throw new BusinessError('Usa la verifica dedicata di Stripe.');
  // mollieToken può avere appena ruotato le credenziali.
  const latest = await connection(ownerId, provider);
  await writeSecret(ownerId, `payment:${provider}`, { ...latest, profileId, status: ready ? 'ready' : 'onboarding', updatedAt: new Date().toISOString() });
  return { status: ready ? 'ready' : 'onboarding' };
}
async function reserveState(provider: ProviderId, user: ChatGPTUser, ownerId: string) {
  const state = Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString('hex');
  const value: OAuthState = { provider, ownerId, userId: user.userId, trackingId: `venue-${ownerId}-${state.slice(0, 16)}`, expiresAt: Date.now() + 15 * 60000, used: false };
  await writeRecord('payment-oauth', state, user.userId, value);
  return { state, value };
}
export async function beginConnection(provider: ProviderId, user: ChatGPTUser, ownerId: string, consent: unknown) {
  const config = await providerConfig(provider);
  if (!publicProviderSetup(provider, config).configured || !config?.publicUrl) throw new BusinessError('La piattaforma deve prima attivare questo fornitore.', 409);
  const { state, value } = await reserveState(provider, user, ownerId);
  if (provider === 'mollie') {
    const url = new URL('https://my.mollie.com/oauth2/authorize');
    url.search = new URLSearchParams({ client_id: config.clientId!, redirect_uri: `${config.publicUrl}/api/payments/mollie/callback`, response_type: 'code', scope: 'payments.read payments.write profiles.read organizations.read onboarding.read', state }).toString();
    return { url: url.href };
  }
  if (provider === 'paypal') {
    if (consent !== true) throw new BusinessError('Conferma la condivisione dei dati per il collegamento PayPal.');
    const token = await paypalToken(config);
    const referral = await providerRequest<{ links: { rel: string; href: string }[] }>(`${paypalBase(config.mode)}/v2/customer/partner-referrals`, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', 'PayPal-Request-Id': state.slice(0, 36) }, body: JSON.stringify({ tracking_id: value.trackingId, partner_config_override: { return_url: `${config.publicUrl}/api/payments/paypal/callback?state=${state}` }, operations: [{ operation: 'API_INTEGRATION', api_integration_preference: { rest_api_integration: { integration_method: 'PAYPAL', integration_type: 'THIRD_PARTY', third_party_details: { features: ['PAYMENT', 'REFUND'] } } } }], products: ['PPCP'], legal_consents: [{ type: 'SHARE_DATA_CONSENT', granted: true }] }) });
    const link = referral.links.find(item => item.rel === 'action_url'); if (!link || new URL(link.href).protocol !== 'https:' || !new URL(link.href).hostname.endsWith('.paypal.com')) throw new BusinessError('Collegamento PayPal non disponibile.', 502);
    return { url: link.href };
  }
  throw new BusinessError('Usa il collegamento dedicato a Stripe.', 400);
}
async function registerAccount(provider: ProviderId, accountId: string, ownerId: string) {
  const saved = await readRecord<{ ownerId: string }>('payment-account', `${provider}:${accountId}`, 'platform-payments');
  if (saved && saved.value.ownerId !== ownerId) throw new BusinessError('Questo conto è già associato a un altro locale. Contatta la piattaforma.', 409);
  if (!saved) await writeRecord('payment-account', `${provider}:${accountId}`, 'platform-payments', { ownerId });
}
export async function finishConnection(provider: 'mollie' | 'paypal', request: Request, user: ChatGPTUser) {
  const url = new URL(request.url); const state = url.searchParams.get('state');
  if (!state || !/^[a-f0-9]{64}$/.test(state)) throw new BusinessError('Autorizzazione non valida.', 403);
  const saved = await readRecord<OAuthState>('payment-oauth', state, user.userId);
  if (!saved || saved.value.provider !== provider || saved.value.userId !== user.userId || saved.value.used || saved.value.expiresAt < Date.now()) throw new BusinessError('Autorizzazione scaduta. Avvia di nuovo il collegamento.', 403);
  const config = await providerConfig(provider); if (!config) throw new BusinessError('Fornitore non configurato.', 503);
  await writeRecord('payment-oauth', state, user.userId, { ...saved.value, used: true }, saved.version);
  let merchant: MerchantConnection;
  if (provider === 'mollie') {
    const code = url.searchParams.get('code'); if (!code || code.length > 2000) throw new BusinessError('Autorizzazione Mollie non completata.');
    const tokens = await providerRequest<{ access_token: string; refresh_token: string; expires_in: number }>('https://api.mollie.com/oauth2/tokens', { method: 'POST', headers: { Authorization: `Basic ${Buffer.from(`${config.clientId}:${config.clientSecret}`).toString('base64')}`, 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'authorization_code', code, redirect_uri: `${config.publicUrl}/api/payments/mollie/callback` }).toString() });
    const headers = { Authorization: `Bearer ${tokens.access_token}` };
    const [organization, onboarding, profiles] = await Promise.all([
      providerRequest<{ id: string }>('https://api.mollie.com/v2/organizations/me', { headers }),
      providerRequest<{ canReceivePayments: boolean }>('https://api.mollie.com/v2/onboarding/me', { headers }),
      providerRequest<{ _embedded: { profiles: { id: string; status: string }[] } }>('https://api.mollie.com/v2/profiles', { headers }),
    ]);
    const profile = profiles._embedded.profiles.find(item => item.status === 'verified') ?? (config.mode === 'test' ? profiles._embedded.profiles[0] : undefined);
    await registerAccount(provider, organization.id, saved.value.ownerId);
    merchant = { provider, accountId: organization.id, profileId: profile?.id, mode: config.mode, status: profile && (config.mode === 'test' || onboarding.canReceivePayments) ? 'ready' : 'onboarding', accessToken: tokens.access_token, refreshToken: tokens.refresh_token, expiresAt: Date.now() + tokens.expires_in * 1000, updatedAt: new Date().toISOString() };
  } else {
    const token = await paypalToken(config);
    const headers = { Authorization: `Bearer ${token}` };
    const lookup = await providerRequest<{ merchant_id?: string; merchant_integrations?: { merchant_id: string }[] }>(`${paypalBase(config.mode)}/v1/customer/partners/${encodeURIComponent(config.partnerId!)}/merchant-integrations?tracking_id=${encodeURIComponent(saved.value.trackingId)}`, { headers });
    const merchantId = lookup.merchant_id ?? lookup.merchant_integrations?.[0]?.merchant_id;
    if (!merchantId) throw new BusinessError('Completa prima l’autorizzazione su PayPal.', 409);
    const details = await providerRequest<{ merchant_id: string; payments_receivable: boolean; primary_email_confirmed: boolean; oauth_integrations?: unknown[] }>(`${paypalBase(config.mode)}/v1/customer/partners/${encodeURIComponent(config.partnerId!)}/merchant-integrations/${encodeURIComponent(merchantId)}`, { headers });
    if (details.merchant_id !== merchantId) throw new BusinessError('Conto PayPal non corrispondente.', 409);
    await registerAccount(provider, merchantId, saved.value.ownerId);
    merchant = { provider, merchantId, accountId: merchantId, mode: config.mode, status: details.payments_receivable && details.primary_email_confirmed && details.oauth_integrations?.length ? 'ready' : 'onboarding', updatedAt: new Date().toISOString() };
  }
  await writeSecret(saved.value.ownerId, `payment:${provider}`, merchant);
  return { status: merchant.status, ownerId: saved.value.ownerId };
}
