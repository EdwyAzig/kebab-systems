import { billingInfo, prepareBilling } from '../../../../lib/payments/billing-service';
import { requirePlatformAdmin } from '../../../../lib/payments/provider-config';
import { BusinessError } from '../../../../lib/business-settings';
export const dynamic = 'force-dynamic';
export async function GET() { try { await requirePlatformAdmin(); return Response.json(await billingInfo(), { headers: { 'Cache-Control': 'no-store' } }); } catch { return Response.json({ error: 'Accesso riservato.' }, { status: 403 }); } }
export async function POST(request: Request) { try { await requirePlatformAdmin(); if (request.headers.get('origin') !== new URL(request.url).origin) throw new BusinessError('Origine non autorizzata.', 403); const text = await request.text(); if (text.length > 12000) throw new BusinessError('Richiesta troppo grande.', 413); return Response.json(await prepareBilling(JSON.parse(text))); } catch (e) { return Response.json({ error: e instanceof BusinessError ? e.message : 'Configurazione non riuscita.' }, { status: e instanceof BusinessError ? e.status : 503 }); } }
