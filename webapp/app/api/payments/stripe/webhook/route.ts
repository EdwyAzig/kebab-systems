import { stripeWebhook } from '../../../../../lib/payments/webhook-service';
import { BusinessError } from '../../../../../lib/business-settings';
import { reportOperations } from '../../../../../lib/operations-events';
export const dynamic = 'force-dynamic';
export async function POST(request: Request) {
  try { await stripeWebhook(request); return Response.json({ received: true }); }
  catch (error) {
    const status = error instanceof BusinessError ? error.status : 503;
    if (status >= 500) reportOperations('webhook_retry', status);
    return Response.json({ error: error instanceof BusinessError && status < 500 ? error.message : 'Webhook da riprovare.' }, { status });
  }
}
