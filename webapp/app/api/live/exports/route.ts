import { BusinessError } from '../../../../lib/business-settings';
import { withLiveVenue } from '../../../../lib/live-context';
import { privateHeaders } from '../../../../lib/request-safety';
import { ordersForExport } from '../../../../lib/store-supabase';
import { workspaceScope } from '../../../../lib/workspace-scope';

export const dynamic = 'force-dynamic';
const day = 86_400_000;

export function GET(request: Request) {
  return withLiveVenue(request, async () => {
    const days = Number(new URL(request.url).searchParams.get('days') ?? 7);
    if (!Number.isInteger(days) || days < 1 || days > 31) throw new BusinessError('Scegli un intervallo da 1 a 31 giorni.');
    const until = new Date();
    const orders = await ordersForExport(workspaceScope()!.ownerId, new Date(until.getTime() - days * day).toISOString(), until.toISOString());
    const rows = orders.map(order => [order.createdAt, order.pickup, order.pickupNumber ?? '', order.status, order.paymentStatus, order.channel, order.totalCents].join(','));
    return new Response(['creato_utc,ritiro_utc,numero,stato,pagamento,canale,totale_centesimi', ...rows].join('\r\n'), { headers: { ...privateHeaders, 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="ordini-rebites.csv"' } });
  }, true);
}
