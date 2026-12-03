import { workspaceScope } from '../../../../lib/workspace-scope';
import { BusinessError } from '../../../../lib/business-settings';
import { providerConfig, publicProviderSetup } from '../../../../lib/payments/provider-config';
import { connection } from '../../../../lib/payments/payment-service';
import { writeSecret } from '../../../../lib/server-vault';
import { createAccountOnboardingLink, createConnectedMerchantAccount, createStripeClient, refreshConnectedCapabilities } from '../../../../lib/payments/stripe-connect';
export const dynamic = 'force-dynamic';
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
export async function GET() {
  if (workspaceScope()?.mode !== 'live' || workspaceScope()?.role !== 'owner') return json({ configured: false });
  const config = await providerConfig('stripe'); const merchant = await connection(workspaceScope()!.ownerId, 'stripe');
  return json({ ...publicProviderSetup('stripe', config), connectionStatus: merchant?.mode === config?.mode ? merchant?.status : 'not_connected' });
}
export async function POST(request: Request) {
  try {
    const scope = workspaceScope(); if (scope?.mode !== 'live' || scope.role !== 'owner') throw new BusinessError('Accedi come gestore.', 403);
    if (request.headers.get('origin') !== new URL(request.url).origin) throw new BusinessError('Origine non autorizzata.', 403);
    const raw = await request.text(); if (raw.length > 12000) throw new BusinessError('Richiesta troppo grande.', 413);
    const body = JSON.parse(raw); if (!body || !['onboarding', 'refresh'].includes(body.action)) throw new BusinessError('Operazione non valida.');
    const config = await providerConfig('stripe'); if (!config || !publicProviderSetup('stripe', config).configured || !config.publicUrl) throw new BusinessError('La piattaforma deve prima attivare Stripe.', 409);
    const stripe = createStripeClient(config.secretKey); let merchant = await connection(scope.ownerId, 'stripe');
    if (merchant?.mode !== config.mode) merchant = null;
    if (!merchant?.accountId && body.action === 'refresh') return json({ status: 'not_connected' });
    if (!merchant?.accountId) {
      const account = await createConnectedMerchantAccount(stripe, scope.user.email, `${config.mode}:${scope.ownerId}`);
      merchant = { provider: 'stripe', mode: config.mode, status: 'onboarding', accountId: account.id, updatedAt: new Date().toISOString() };
      await writeSecret(scope.ownerId, 'payment:stripe', merchant);
    }
    const status = await refreshConnectedCapabilities(stripe, merchant.accountId!);
    merchant = { ...merchant, status: status.connectionStatus === 'ready' ? 'ready' : 'onboarding', updatedAt: new Date().toISOString() };
    await writeSecret(scope.ownerId, 'payment:stripe', merchant);
    if (body.action === 'refresh') return json({ status: merchant.status });
    const base = `${config.publicUrl}/gestione?section=payments`;
    const url = merchant.status === 'ready' ? 'https://dashboard.stripe.com/' : (await createAccountOnboardingLink(stripe, merchant.accountId!, `${base}&stripe=return`, `${base}&stripe=refresh`)).url;
    return json({ status: merchant.status, url });
  } catch (e) { return json({ error: e instanceof BusinessError ? e.message : 'Collegamento Stripe non riuscito.' }, e instanceof BusinessError ? e.status : 503); }
}
