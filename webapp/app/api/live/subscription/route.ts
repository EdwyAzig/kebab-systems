import { withLiveVenue } from '../../../../lib/live-context';
import { workspaceScope } from '../../../../lib/workspace-scope';
import { billingInfo, subscribe } from '../../../../lib/payments/billing-service';
import { BusinessError } from '../../../../lib/business-settings';
export const dynamic = 'force-dynamic';
export function GET(request: Request) { return withLiveVenue(request, async () => Response.json(await billingInfo(workspaceScope()!.ownerId)), true); }
export function POST(request: Request) { return withLiveVenue(request, async () => { try { if (request.headers.get('origin') !== new URL(request.url).origin) throw new BusinessError('Origine non autorizzata.', 403); const text = await request.text(); if (text.length > 12000) throw new BusinessError('Richiesta troppo grande.', 413); return Response.json(await subscribe(workspaceScope()!.user, JSON.parse(text))); } catch (e) { return Response.json({ error: e instanceof BusinessError ? e.message : 'Attivazione non riuscita.' }, { status: e instanceof BusinessError ? e.status : 503 }); } }, true); }
