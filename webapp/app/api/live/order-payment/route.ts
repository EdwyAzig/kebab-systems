import { withLiveVenue } from '../../../../lib/live-context';
import { workspaceScope } from '../../../../lib/workspace-scope';
import { orderAccessIds } from '../../../../lib/customer-service';
import { findOrder } from '../../../../lib/store';
import { paymentOptions, reconcilePayment, startOrderPayment } from '../../../../lib/payments/payment-service';
import { BusinessError } from '../../../../lib/business-settings';
import { defaultTenantDomain, publicVenueLinks, tenantSlugFromHost } from '../../../../lib/tenant-host';
export const dynamic = 'force-dynamic';
export function GET(request: Request) { return withLiveVenue(request, async () => Response.json({ options: await paymentOptions(workspaceScope()!.ownerId) })); }
export function POST(request: Request) { return withLiveVenue(request, async () => {
  try {
    if (request.headers.get('origin') !== new URL(request.url).origin) throw new BusinessError('Origine non autorizzata.', 403);
    const raw = await request.text(); if (raw.length > 10000) throw new BusinessError('Richiesta troppo grande.', 413);
    const body = JSON.parse(raw); if (!body || typeof body.orderId !== 'string' || !['start', 'verify'].includes(body.action)) throw new BusinessError('Richiesta non valida.');
    const scope = workspaceScope()!;
    const ids = await orderAccessIds(scope.user, scope.guestUserId);
    const order = await findOrder(scope.ownerId, body.orderId);
    if (!order || !(scope.role === 'owner' || [order.accessCustomerId, order.customerId].some(id => id && ids.includes(id)))) throw new BusinessError('Ordine non trovato.', 404);
    if (body.action === 'verify') return Response.json(await reconcilePayment(scope.ownerId, order.id));
    const url = new URL(request.url);
    const domain = process.env.REBITES_TENANT_DOMAIN ?? defaultTenantDomain;
    const origin = scope.slug && url.protocol === 'https:' && tenantSlugFromHost(url.host, domain) === scope.slug
      ? new URL(publicVenueLinks(scope.slug, url.origin, domain).menu).origin : undefined;
    return Response.json(await startOrderPayment(scope.ownerId, order, `/locale/${scope.slug}`, origin));
  } catch (e) { return Response.json({ error: e instanceof BusinessError ? e.message : 'Pagamento non disponibile. Riprova.' }, { status: e instanceof BusinessError ? e.status : 503 }); }
}); }
