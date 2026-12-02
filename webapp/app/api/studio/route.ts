import { getChatGPTUser } from '../../chatgpt-auth';
import { loadSettings, listOrders, saveSettings, createOrder, updateOrder, updateOrderPickup, updatePaymentStatus, updatePrepDone, updatePacking } from '../../../lib/store';
import { DomainError, validateSettings } from '../../../lib/domain';
import { BusinessError, businessSettings } from '../../../lib/business-settings';
import { customerProfile } from '../../../lib/customer-service';
export const dynamic = 'force-dynamic';
function response(body: unknown, status = 200) { return Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } }); }
export async function GET() {
  try {
    const user = await getChatGPTUser();
    if (!user) return response({ error: 'Accedi per aprire la demo.' }, 401);
    return response({ settings: await loadSettings(user.userId), orders: await listOrders(user.userId) });
  } catch (e) { console.error('Studio read failed', e instanceof Error ? e.message : 'unknown'); return response({ error: 'Caricamento non riuscito. Riprova tra poco.' }, 503); }
}
export async function POST(request: Request) {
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
    switch (body.action) {
      case 'settings': await saveSettings(user.userId, validateSettings(body.settings)); return response({ ok: true });
      case 'order': {
        const profile = await customerProfile(user);
        const settings = await loadSettings(user.userId);
        const input = { ...body.order, customerId: businessSettings(settings).accounts.enabled ? profile?.value.id : undefined };
        return response({ order: await createOrder(user.userId, input) });
      }
      case 'status': await updateOrder(user.userId, body.id, body.status, body.version, body.rejectionReason); return response({ ok: true });
      case 'pickup': await updateOrderPickup(user.userId, body.id, body.version, body.pickup); return response({ ok: true });
      case 'payment': await updatePaymentStatus(user.userId, body.id, body.version, body.paymentStatus); return response({ ok: true });
      case 'prep': await updatePrepDone(user.userId, body.id, body.version, body.prepDone); return response({ ok: true });
      case 'packing': await updatePacking(user.userId, body.id, body.version, body.checked, body.accessories); return response({ ok: true });
      default: return response({ error: 'Operazione non valida.' }, 400);
    }
  } catch (e) {
    if (e instanceof DomainError || e instanceof BusinessError) return response({ error: e.message }, e.status);
    if (e instanceof SyntaxError) return response({ error: 'Richiesta non valida.' }, 400);
    console.error('Studio write failed', e instanceof Error ? e.message : 'unknown');
    return response({ error: 'Operazione non riuscita. Controlla la connessione e riprova.' }, 503);
  }
}
