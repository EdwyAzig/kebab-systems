import { billingWebhook } from '../../../../../lib/payments/billing-service';
import { BusinessError } from '../../../../../lib/business-settings';
export const dynamic = 'force-dynamic';
export async function POST(request: Request) { try { await billingWebhook(request); return Response.json({ received: true }); } catch (e) { return Response.json({ error: e instanceof BusinessError ? e.message : 'Webhook da riprovare.' }, { status: e instanceof BusinessError ? e.status : 503 }); } }
