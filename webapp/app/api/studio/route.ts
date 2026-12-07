import { withDemo } from '../../../lib/demo-context';
import { workspaceOwner, workspaceScope } from '../../../lib/workspace-scope';
import { identityId } from '../../../lib/customer-service';
import { getChatGPTUser } from '../../chatgpt-auth';
import { loadSettings, listOrders, saveSettings, createOrder, updateOrder, updateOrderPickup, updatePaymentStatus, updatePrepDone, updatePacking } from '../../../lib/store';
import { DomainError, validateSettings } from '../../../lib/domain';
import { BusinessError, businessSettings } from '../../../lib/business-settings';
import { customerProfile } from '../../../lib/customer-service';
import { paymentOptions } from '../../../lib/payments/payment-service';
import { assertMenuReviewed, menuPublicationChanged } from '../../../lib/menu-publication';
import { romeDayKey } from '../../../lib/order-display';
import { publicSettings } from '../../../lib/public-settings';
export const dynamic = 'force-dynamic';
function response(body: unknown, status = 200) { return Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } }); }
export async function GET(): Promise<Response> {
  if (!workspaceScope()) return withDemo(() => GET());
  try {
    const user = await getChatGPTUser();
    if (!user) return response({ error: 'Accedi per aprire la demo.' }, 401);
    const settings = await loadSettings(workspaceOwner(user.userId)); const allOrders = await listOrders(workspaceOwner(user.userId));
    const customer = workspaceScope()?.mode === 'live' && workspaceScope()?.role !== 'owner';
    const id = customer ? await identityId(user) : '';
    return response({ settings: customer ? publicSettings(settings) : settings, orders: customer ? allOrders.filter(order => order.accessCustomerId === id || order.customerId === id) : allOrders, slotOccupancy: allOrders.map(order => ({ status: order.status, pickup: order.pickup })), ...(workspaceScope()?.mode === 'demo' ? { demoWorkspaceId: workspaceScope()!.ownerId } : {}) });
  } catch (e) { console.error('Studio read failed', e instanceof Error ? e.message : 'unknown'); return response({ error: 'Caricamento non riuscito. Riprova tra poco.' }, 503); }
}
export async function POST(request: Request): Promise<Response> {
  if (!workspaceScope()) return withDemo(() => POST(request));
  try {
    const user = await getChatGPTUser();
    if (!user) return response({ error: 'Accedi per modificare la demo.' }, 401);
    const origin = request.headers.get('origin');
    if (origin && origin !== new URL(request.url).origin) return response({ error: 'Origine non autorizzata.' }, 403);
    if (Number(request.headers.get('content-length') ?? 0) > 2000000) return response({ error: 'Richiesta troppo grande.' }, 413);
    const rawBody = await request.text();
    if (rawBody.length > 2000000) return response({ error: 'Richiesta troppo grande.' }, 413);
    const body = JSON.parse(rawBody);
    if (!body || typeof body !== 'object' || Array.isArray(body)) return response({ error: 'Richiesta non valida.' }, 400);
    if (body.action === 'order' && (!body.order || typeof body.order !== 'object')) return response({ error: 'Ordine non valido.' }, 400);
    if (workspaceScope()?.mode === 'live' && workspaceScope()?.role !== 'owner' && body.action !== 'order') throw new BusinessError('Operazione riservata al gestore.', 403);
    if (['prep', 'packing'].includes(body.action)) {
      const current = (await listOrders(workspaceOwner(user.userId))).find(o => o.id === body.id);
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
        const profile = await customerProfile(user);
        const settings = await loadSettings(workspaceOwner(user.userId));
        if (body.order.paymentProvider !== undefined) {
          if (workspaceScope()?.mode !== 'live' || !(await paymentOptions(workspaceOwner(user.userId))).some(p => p.id === body.order.paymentProvider)) throw new BusinessError('Pagamento online non disponibile.', 409);
        }
        const input = { ...body.order, paymentMode: body.order.paymentProvider ? (await paymentOptions(workspaceOwner(user.userId))).find(p => p.id === body.order.paymentProvider)?.mode : undefined, customerId: businessSettings(settings).accounts.enabled && (workspaceScope()?.mode !== 'live' || workspaceScope()?.authenticated) ? profile?.value.id : undefined, accessCustomerId: workspaceScope()?.mode === 'live' ? await identityId(user) : undefined, channel: workspaceScope()?.mode === 'live' && workspaceScope()?.role !== 'owner' ? 'web' : body.order.channel };
        return response({ order: await createOrder(workspaceOwner(user.userId), input) });
      }
      case 'status': {
        const order = (await listOrders(workspaceOwner(user.userId))).find(o => o.id === body.id);
        if (order?.paymentProvider && order.paymentStatus !== 'paid' && body.status !== 'rejected') throw new BusinessError('Attendi la conferma del pagamento online.', 409);
        await updateOrder(workspaceOwner(user.userId), body.id, body.status, body.version, body.rejectionReason, { collection: body.collection, acknowledgeScheduled: body.acknowledgeScheduled });
        return response({ order: (await listOrders(workspaceOwner(user.userId))).find(o => o.id === body.id) });
      }
      case 'pickup': await updateOrderPickup(workspaceOwner(user.userId), body.id, body.version, body.pickup); return response({ ok: true });
      case 'payment': {
        if ((await listOrders(workspaceOwner(user.userId))).find(o => o.id === body.id)?.paymentProvider) throw new BusinessError('Lo stato del pagamento online viene verificato dal fornitore.', 409);
        await updatePaymentStatus(workspaceOwner(user.userId), body.id, body.version, body.paymentStatus); return response({ ok: true });
      }
      case 'prep': await updatePrepDone(workspaceOwner(user.userId), body.id, body.version, body.prepDone); return response({ ok: true });
      case 'packing': await updatePacking(workspaceOwner(user.userId), body.id, body.version, body.checked, body.accessories); return response({ ok: true });
      default: return response({ error: 'Operazione non valida.' }, 400);
    }
  } catch (e) {
    if (e instanceof DomainError || e instanceof BusinessError) return response({ error: e.message }, e.status);
    if (e instanceof SyntaxError) return response({ error: 'Richiesta non valida.' }, 400);
    console.error('Studio write failed', e instanceof Error ? e.message : 'unknown');
    return response({ error: 'Operazione non riuscita. Controlla la connessione e riprova.' }, 503);
  }
}
