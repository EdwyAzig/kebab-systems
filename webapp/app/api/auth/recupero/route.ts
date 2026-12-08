import { acceptPasswordRecovery, clearPendingRecovery } from '../../../../lib/password-recovery';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const sessionCookie = await acceptPasswordRecovery(request).catch(() => null);
  const location = new URL(sessionCookie ? '/accedi?mode=reset' : '/accedi?mode=recover&reason=link', request.url);
  const headers = new Headers({ Location: location.href, 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' });
  if (sessionCookie) {
    headers.append('Set-Cookie', sessionCookie);
    headers.append('Set-Cookie', clearPendingRecovery(request));
  }
  return new Response(null, { status: 303, headers });
}
