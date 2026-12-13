import { createHash } from 'node:crypto';
import { withDemo } from '../../../lib/demo-context';
import { workspaceOwner, workspaceScope } from '../../../lib/workspace-scope';
import { identityId, orderAccessIds } from '../../../lib/customer-service';
import { getChatGPTUser } from '../../chatgpt-auth';
import { loadSettings, listOrders, findOrder, saveSettings, createOrder, updateOrder, updateOrderPickup, updatePaymentStatus, updatePrepDone, updatePacking } from '../../../lib/store';
import { DomainError, validateSettings } from '../../../lib/domain';
import { BusinessError, businessSettings } from '../../../lib/business-settings';
import { customerProfile } from '../../../lib/customer-service';
import { paymentOptions } from '../../../lib/payments/payment-service';
import { assertMenuReviewed, menuPublicationChanged } from '../../../lib/menu-publication';
import { romeDayKey } from '../../../lib/order-display';
import { publicSettings } from '../../../lib/public-settings';
import { mayWriteStudio } from '../../../lib/venue-access';
import { boundedBody } from '../../../lib/request-safety';
import { checkRate, connectionKey } from '../../../lib/request-rate';
import { reportOperations } from '../../../lib/operations-events';
import { requireAdultCustomer, verifyAdultCustomer, withCustomerAge } from '../../../lib/customer-age';
export const dynamic = 'force-dynamic';
function response(body: unknown, status = 200) { return Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } }); }
export async function GET(request?: Request): Promise<Response> {
  if (!workspaceScope()) return withDemo(() => GET(request));
  try {
    const user = await getChatGPTUser();
    if (!user) return response({ error: 'Accedi per aprire la demo.' }, 401);
    const [settings, allOrders] = await Promise.all([loadSettings(workspaceOwner(user.userId)), listOrders(workspaceOwner(user.userId))]);
    const scope = workspaceScope()!;
    const customer = scope.mode === 'live' && scope.role === 'customer';
    const ids: string[] = customer ? await orderAccessIds(user, scope.guestUserId) : [];
    const visibleOrders = customer ? allOrders.filter(order => [order.accessCustomerId, order.customerId].some(id => id && ids.includes(id))) : allOrders;
    const orders = scope.mode === 'live' ? await withCustomerAge(scope.ownerId, visibleOrders) : visibleOrders;
    const body = { settings: scope.mode === 'live' && scope.role !== 'owner' ? publicSettings(settings) : settings, orders, slotOccupancy: allOrders.filter(order => order.status !== 'rejected' && Date.parse(order.pickup) >= Date.now()).map(order => ({ status: order.status, pickup: order.pickup })), ...(scope.mode === 'demo' ? { demoWorkspaceId: scope.ownerId } : {}) };
    if (scope.mode !== 'live') return response(body);
    const catalogRevision = createHash('sha256').update(scope.ownerId).update('\0').update(JSON.stringify(body.settings)).digest('base64url');
    const { settings: catalog, ...queue } = body;
    const payload = JSON.stringify(request?.headers.get('x-rebites-catalog-revision') === catalogRevision ? queue : { ...queue, settings: catalog });
    const etag = 'W/"' + createHash('sha256').update(scope.user.userId).update('\0').update(catalogRevision).update('\0').update(JSON.stringify(queue)).digest('base64url') + '"';
    const headers = { 'Cache-Control': 'private, no-store', 'Content-Type': 'application/json', ETag: etag, 'X-Rebites-Catalog-Revision': catalogRevision };
    return request?.headers.get('if-none-match') === etag ? new Response(null, { headers, status: 304 }) : new Response(payload, { headers });
  } catch { reportOperations('ticket_sync_failed', 503); return response({ error: 'Caricamento non riuscito. Riprova tra poco.' }, 503); }
}
export async function POST(request: Request): Promise<Response> {
  if (!workspaceScope()) return withDemo(() => POST(request));
  let action: unknown;
  const started = performance.now();
  try {
    const user = await getChatGPTUser();
    if (!user) return response({ error: 'Accedi per modificare la demo.' }, 401);
    const origin = request.headers.get('origin');
    if (origin && origin !== new URL(request.url).origin) return response({ error: 'Origine non autorizzata.' }, 403);
    const body = JSON.parse(new TextDecoder().decode(await boundedBody(request, 2_000_000)));
    if (!body || typeof body !== 'object' || Array.isArray(body)) return response({ error: 'Richiesta non valida.' }, 400);
    action = body.action;
    if (body.action === 'order' && (!body.order || typeof body.order !== 'object')) return response({ error: 'Ordine non valido.' }, 400);
    const scope = workspaceScope()!;
    if (scope.mode === 'live' && !mayWriteStudio(scope.role, body.action)) throw new BusinessError('Operazione riservata al personale autorizzato.', 403);
    if (['status', 'pickup', 'payment', 'prep', 'packing'].includes(body.action) && (typeof body.id !== 'string' || !Number.isSafeInteger(body.version) || body.version < 1)) throw new DomainError('Comanda non valida.');
    if (['prep', 'packing'].includes(body.action)) {
      const current = await findOrder(scope.ownerId, body.id);
      if (current?.paymentProvider && current.paymentStatus !== 'paid') throw new BusinessError('Attendi il pagamento online prima di preparare.', 409);
    }
    switch (body.action) {
      case 'settings': {
        const current = await loadSettings(workspaceOwner(user.userId));
        const next = validateSettings(body.settings);
        // La disponibilità rapida è indipendente dalla bozza del listino.
        for (const [id, product] of Object.entries(next.products)) { if (current.products[id]?.soldOutOn) product.soldOutOn = current.products[id].soldOutOn; else delete product.soldOutOn; }
        if (workspaceScope()?.mode === 'live' && (menuPublicationChanged(current, next) || !current.acceptingOrders && next.acceptingOrders)) assertMenuReviewed(next);
        // Il collegamento Stripe si aggiorna solo dalle API pagamenti, non dalla bozza UI.
        next.business = {
          ...businessSettings(next),
          payments: {
            ...businessSettings(next).payments,
            stripeConnect: businessSettings(current).payments.stripeConnect,
          },
        };
        await saveSettings(workspaceOwner(user.userId), validateSettings(next));
        return response({ ok: true });
      }
      case 'stock': {
        const settings = await loadSettings(workspaceOwner(user.userId));
        if (typeof body.productId !== 'string' || !settings.products[body.productId] || typeof body.soldOut !== 'boolean') throw new DomainError('Prodotto o disponibilità non validi.');
        const item = settings.products[body.productId];
        if (body.soldOut) item.soldOutOn = romeDayKey(new Date().toISOString()); else delete item.soldOutOn;
        await saveSettings(workspaceOwner(user.userId), validateSettings(settings));
        return response({ settings });
      }
      case 'order': {
        if (scope.mode === 'live' && scope.role === 'customer') {
          const connection = connectionKey(request);
          checkRate('order.customer', `${scope.slug}:${user.userId}`, 30, 60_000);
          if (connection !== 'unavailable') checkRate('order.connection', `${scope.slug}:${connection}`, 120, 60_000);
        }
        const profile = await customerProfile(user);
        const settings = await loadSettings(workspaceOwner(user.userId));
        const provider = body.order.paymentProvider;
        const payment = provider === undefined || scope.mode !== 'live' ? undefined : (await paymentOptions(scope.ownerId)).find(option => option.id === provider);
        if (provider !== undefined && !payment) throw new BusinessError('Pagamento online non disponibile.', 409);
        const input = { ...body.order, paymentMode: payment?.mode, customerId: businessSettings(settings).accounts.enabled && (scope.mode !== 'live' || scope.authenticated) ? profile?.value.id : undefined, accessCustomerId: scope.mode === 'live' ? await identityId(user) : undefined, channel: scope.mode === 'live' && scope.role === 'customer' ? 'web' : body.order.channel };
        return response({ order: await createOrder(workspaceOwner(user.userId), input) });
      }
      case 'verify-customer-age': {
        if (scope.mode !== 'live' || scope.role === 'customer' || !scope.authenticated) throw new BusinessError('Operazione riservata al personale del locale.', 403);
        if (typeof body.id !== 'string' || body.documentChecked !== true) throw new BusinessError('Conferma di aver controllato il documento.');
        const order = await findOrder(scope.ownerId, body.id);
        if (!order) throw new BusinessError('Ordine non trovato.', 404);
        const customerAgeVerifiedAt = await verifyAdultCustomer(scope.ownerId, order, await identityId(user));
        return response({ order: { ...order, customerAgeVerifiedAt } });
      }
      case 'status': {
        const order = await findOrder(scope.ownerId, body.id);
        if (order?.paymentProvider && order.paymentStatus !== 'paid' && body.status !== 'rejected') throw new BusinessError('Attendi la conferma del pagamento online.', 409);
        if (order && body.status === 'collected') await requireAdultCustomer(scope.ownerId, order);
        await updateOrder(workspaceOwner(user.userId), body.id, body.status, body.version, body.rejectionReason, { collection: body.collection, acknowledgeScheduled: body.acknowledgeScheduled });
        return response({ order: await findOrder(scope.ownerId, body.id) });
      }
      case 'pickup': await updateOrderPickup(scope.ownerId, body.id, body.version, body.pickup); return response({ order: await findOrder(scope.ownerId, body.id) });
      case 'payment': {
        const order = await findOrder(scope.ownerId, body.id);
        if (order?.paymentProvider) throw new BusinessError('Lo stato del pagamento online viene verificato dal fornitore.', 409);
        if (order && body.paymentStatus === 'paid') await requireAdultCustomer(scope.ownerId, order);
        await updatePaymentStatus(scope.ownerId, body.id, body.version, body.paymentStatus); return response({ order: await findOrder(scope.ownerId, body.id) });
      }
      case 'prep': await updatePrepDone(scope.ownerId, body.id, body.version, body.prepDone); return response({ order: await findOrder(scope.ownerId, body.id) });
      case 'packing': await updatePacking(scope.ownerId, body.id, body.version, body.checked, body.accessories); return response({ order: await findOrder(scope.ownerId, body.id) });
      default: return response({ error: 'Operazione non valida.' }, 400);
    }
  } catch (e) {
    if ((e instanceof DomainError || e instanceof BusinessError) && e.status < 500) return response({ error: e.message }, e.status);
    if (e instanceof SyntaxError) return response({ error: 'Richiesta non valida.' }, 400);
    reportOperations(action === 'order' ? 'checkout_failed' : 'ticket_save_failed', 503, performance.now() - started);
    return response({ error: 'Operazione non riuscita. Controlla la connessione e riprova.' }, 503);
  }
}
