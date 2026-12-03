import { BusinessError } from '../../../../lib/business-settings';
import { isProvider, providerConfig, publicProviderSetup, requirePlatformAdmin, saveProviderConfig, supportedProviders } from '../../../../lib/payments/provider-config';
export const dynamic = 'force-dynamic';
export async function GET() {
  try { await requirePlatformAdmin(); return Response.json({ providers: await Promise.all(supportedProviders.map(async p => ({ ...p, ...publicProviderSetup(p.id, await providerConfig(p.id)) }))) }, { headers: { 'Cache-Control': 'no-store' } }); }
  catch (e) { return Response.json({ error: e instanceof BusinessError ? e.message : 'Configurazione non disponibile.' }, { status: e instanceof BusinessError ? e.status : 503 }); }
}
export async function POST(request: Request) {
  try {
    await requirePlatformAdmin();
    if (request.headers.get('origin') !== new URL(request.url).origin) throw new BusinessError('Origine non autorizzata.', 403);
    const raw = await request.text(); if (raw.length > 24000) throw new BusinessError('Richiesta troppo grande.', 413);
    const body = JSON.parse(raw);
    if (!body || !isProvider(body.provider) || body.provider === 'satispay') throw new BusinessError('Fornitore non valido.');
    return Response.json(await saveProviderConfig(body.provider, body), { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) { return Response.json({ error: e instanceof BusinessError ? e.message : 'Salvataggio non riuscito.' }, { status: e instanceof BusinessError ? e.status : 400 }); }
}
