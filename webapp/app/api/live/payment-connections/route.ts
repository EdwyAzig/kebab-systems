import { withLiveVenue } from '../../../../lib/live-context';
import { workspaceScope } from '../../../../lib/workspace-scope';
import { beginConnection, connectSummary, refreshConnection } from '../../../../lib/payments/connect-service';
import { isProvider } from '../../../../lib/payments/provider-config';
import { BusinessError } from '../../../../lib/business-settings';
export const dynamic = 'force-dynamic';
export function GET(request: Request) { return withLiveVenue(request, async () => Response.json({ providers: await connectSummary(workspaceScope()!.ownerId) }), true); }
export function POST(request: Request) { return withLiveVenue(request, async () => {
  try { if (request.headers.get('origin') && request.headers.get('origin') !== new URL(request.url).origin) throw new BusinessError('Origine non autorizzata.', 403); const text = await request.text(); if (text.length > 12000) throw new BusinessError('Richiesta troppo grande.', 413); const body = JSON.parse(text); if (!isProvider(body.provider)) throw new BusinessError('Fornitore non valido.'); const scope = workspaceScope()!; return Response.json(body.action === 'refresh' ? await refreshConnection(body.provider, scope.ownerId) : await beginConnection(body.provider, scope.user, scope.ownerId, body.consent)); }
  catch (error) { return Response.json({ error: error instanceof BusinessError ? error.message : 'Collegamento non riuscito.' }, { status: error instanceof BusinessError ? error.status : 503 }); }
}, true); }
