import { BusinessError } from '../../../../lib/business-settings';
import { authClient, cookieValue, createLoginSession, customerSessionCookie, loginCookie, revokeLoginSession } from '../../../../lib/live-auth';
import { withLiveVenue } from '../../../../lib/live-context';
import { checkRate, connectionKey } from '../../../../lib/request-rate';
import { readJsonObject } from '../../../../lib/request-safety';
import { workspaceScope } from '../../../../lib/workspace-scope';

export const dynamic = 'force-dynamic';

export function GET(request: Request) {
  return withLiveVenue(request, async () => {
    const scope = workspaceScope()!;
    return Response.json({ authenticated: scope.authenticated, email: scope.authenticated ? scope.user.email : null });
  });
}

export function POST(request: Request) {
  return withLiveVenue(request, async () => {
    const scope = workspaceScope()!;
    if (scope.role !== 'customer') throw new BusinessError('Apri il menù come cliente per accedere.', 403);
    const body = await readJsonObject(request, 3000);
    const previous = cookieValue(request.headers.get('cookie'), customerSessionCookie);
    if (body.action === 'logout') {
      await revokeLoginSession(previous, 'customer');
      return Response.json({ authenticated: false }, { headers: { 'Set-Cookie': loginCookie('', request, true, 'customer') } });
    }
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    if (email.length > 150 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new BusinessError('Controlla il tuo indirizzo email.');
    const connection = connectionKey(request);
    if (body.action === 'send') {
      if (connection !== 'unavailable') checkRate('customer-otp.send.connection', connection, 25, 15 * 60_000);
      checkRate('customer-otp.send.email', email, 4, 15 * 60_000);
      const { error } = await authClient().auth.signInWithOtp({ email, options: { shouldCreateUser: true } });
      if (error?.status === 429) throw new BusinessError('Attendi qualche minuto prima di chiedere un altro codice.', 429);
      if (error) throw new BusinessError('Invio del codice non disponibile. Riprova tra poco.', 503);
      return Response.json({ sent: true });
    }
    if (body.action !== 'verify' || typeof body.code !== 'string' || !/^\d{6,10}$/.test(body.code)) {
      throw new BusinessError('Inserisci il codice ricevuto per email.');
    }
    if (connection !== 'unavailable') checkRate('customer-otp.verify.connection', connection, 60, 15 * 60_000);
    checkRate('customer-otp.verify.email', email, 10, 15 * 60_000);
    const { data, error } = await authClient().auth.verifyOtp({ email, token: body.code, type: 'email' });
    if (error || !data.session || !data.user?.email_confirmed_at || !data.user.email) {
      throw new BusinessError('Codice scaduto o non valido. Riprova oppure chiedine un altro.', 401);
    }
    await revokeLoginSession(previous, 'customer');
    const token = await createLoginSession(data.session, 'customer');
    return Response.json({ authenticated: true, email: data.user.email }, { headers: { 'Set-Cookie': loginCookie(token, request, false, 'customer') } });
  });
}
