import { withLiveVenue } from '../../../../lib/live-context';
import { workspaceScope } from '../../../../lib/workspace-scope';
import { identityId } from '../../../../lib/customer-service';
import { listOrders } from '../../../../lib/store';
import { paymentOptions, reconcilePayment, startOrderPayment } from '../../../../lib/payments/payment-service';
import { BusinessError } from '../../../../lib/business-settings';
export const dynamic = 'force-dynamic';
export function GET(request: Request) { return withLiveVenue(request, async () => Response.json({ options: await paymentOptions(workspaceScope()!.ownerId) })); }
export function POST(request: Request) { return withLiveVenue(request, async () => {
  try {
    if (request.headers.get('origin') !== new URL(request.url).origin) throw new BusinessError('Origine non autorizzata.', 403);
    const raw = await request.text(); if (raw.length > 10000) throw new BusinessError('Richiesta troppo grande.', 413);
    const body = JSON.parse(raw); if (!body || typeof body.orderId !== 'string' || !['start', 'verify'].includes(body.action)) throw new BusinessError('Richiesta non valida.');
    const scope = workspaceScope()!; const id = await identityId(scope.user);
    const order = (await listOrders(scope.ownerId)).find(o => o.id === body.orderId && (scope.role === 'owner' || o.accessCustomerId === id || o.customerId === id));
    if (!order) throw new BusinessError('Ordine non trovato.', 404);
    return Response.json(body.action === 'verify' ? await reconcilePayment(scope.ownerId, order.id) : await startOrderPayment(scope.ownerId, order, `/locale/${scope.slug}`));
  } catch (e) { return Response.json({ error: e instanceof BusinessError ? e.message : 'Pagamento non disponibile. Riprova.' }, { status: e instanceof BusinessError ? e.status : 503 }); }
}); }
