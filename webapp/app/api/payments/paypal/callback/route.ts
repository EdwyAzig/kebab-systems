import { liveUser } from '../../../../../lib/live-auth';
import { finishConnection } from '../../../../../lib/payments/connect-service';
export async function GET(request: Request) {
  const user = await liveUser(); if (!user) return Response.redirect(new URL('/accedi?returnTo=/gestione', request.url));
  try { await finishConnection('paypal', request, user); return Response.redirect(new URL('/gestione?section=payments&collegato=paypal', request.url)); } catch { return Response.redirect(new URL('/gestione?section=payments&collegamento=non-completato', request.url)); }
}
