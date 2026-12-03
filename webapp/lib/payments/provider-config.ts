import { BusinessError } from '../business-settings';
import { readSecret, writeSecret } from '../server-vault';
import { liveUser } from '../live-auth';

export type ProviderId = 'stripe' | 'mollie' | 'paypal' | 'satispay';
export type ProviderConfig = { mode: 'test' | 'live'; secretKey?: string; webhookSecret?: string; webhookId?: string; clientId?: string; clientSecret?: string; partnerId?: string; attributionId?: string; partnerApproved?: boolean; publicUrl?: string };
export const supportedProviders = [{ id: 'stripe', name: 'Stripe', hint: 'Carte, Apple Pay e Google Pay' }, { id: 'mollie', name: 'Mollie', hint: 'Carte e metodi locali' }, { id: 'paypal', name: 'PayPal', hint: 'Conto PayPal e carte' }] as const;
export function isProvider(value: unknown): value is ProviderId { return ['stripe', 'mollie', 'paypal', 'satispay'].includes(String(value)); }
export async function providerConfig(provider: ProviderId): Promise<ProviderConfig | null> {
  const saved = await readSecret<ProviderConfig>('platform-payments', provider);
  if (saved) return saved;
  if (provider === 'stripe' && /^(sk|rk)_(test|live)_/.test(process.env.STRIPE_SECRET_KEY ?? '')) return { mode: process.env.STRIPE_SECRET_KEY!.includes('_live_') ? 'live' : 'test', secretKey: process.env.STRIPE_SECRET_KEY, webhookSecret: process.env.STRIPE_WEBHOOK_SECRET, publicUrl: process.env.APP_PUBLIC_URL };
  return null;
}
export async function requirePlatformAdmin() {
  const user = await liveUser();
  if (!user || !process.env.PLATFORM_ADMIN_USER_ID || user.userId !== process.env.PLATFORM_ADMIN_USER_ID) throw new BusinessError('Accesso riservato all’amministrazione della piattaforma.', 403);
  return user;
}
export function publicProviderSetup(provider: ProviderId, config: ProviderConfig | null) {
  const configured = Boolean(config?.publicUrl && (provider === 'stripe' ? config.secretKey && config.webhookSecret : provider === 'mollie' ? config.clientId && config.clientSecret : provider === 'paypal' ? config.clientId && config.clientSecret && config.partnerId && config.webhookId && config.partnerApproved : false));
  return { provider, configured, mode: config?.mode ?? null, publicUrl: config?.publicUrl ?? null };
}
export async function saveProviderConfig(provider: ProviderId, body: Record<string, unknown>) {
  await requirePlatformAdmin();
  if (body.mode !== 'test' && body.mode !== 'live') throw new BusinessError('Scegli prova o produzione.');
  if (typeof body.publicUrl !== 'string') throw new BusinessError('Indica l’indirizzo pubblico della piattaforma.');
  const url = new URL(body.publicUrl);
  if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash) throw new BusinessError('Serve un indirizzo HTTPS pubblico, senza parametri.');
  const previous = await providerConfig(provider); const clean: ProviderConfig = { mode: body.mode, publicUrl: url.origin };
  for (const key of ['secretKey', 'webhookSecret', 'webhookId', 'clientId', 'clientSecret', 'partnerId', 'attributionId'] as const) {
    const value = body[key]; if (value !== undefined && (typeof value !== 'string' || value.length > 5000)) throw new BusinessError('Credenziale non valida.');
    clean[key] = typeof value === 'string' && value.trim() ? value.trim() : previous?.[key];
  }
  if (provider === 'stripe' && !new RegExp(`^(sk|rk)_${body.mode}_`).test(clean.secretKey ?? '')) throw new BusinessError('La chiave Stripe non corrisponde alla modalità scelta.');
  clean.partnerApproved = provider === 'paypal' && body.partnerApproved === true;
  await writeSecret('platform-payments', provider, clean);
  return publicProviderSetup(provider, clean);
}
