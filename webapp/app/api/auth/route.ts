import { authClient, cookieValue, createLoginSession, liveUser, loginCookie, revokeLoginSession, sessionCookie } from '../../../lib/live-auth';
import { BusinessError } from '../../../lib/business-settings';
import { beginPasswordRecovery, completePasswordRecovery } from '../../../lib/password-recovery';
import { privateHeaders, readJsonObject, requireSameOrigin } from '../../../lib/request-safety';
import { checkRate, connectionKey } from '../../../lib/request-rate';
export const dynamic = 'force-dynamic';
export async function GET() { try { const user = await liveUser(); return Response.json({ authenticated: Boolean(user), email: user?.email ?? null }, { headers: { 'Cache-Control': 'no-store' } }); } catch { return Response.json({ authenticated: false, configured: false }); } }
export async function POST(request: Request) {
  try {
    requireSameOrigin(request);
    const body = await readJsonObject(request, 16_000);
    if (body.action === 'signup') throw new BusinessError('Gli accessi REBITES vengono forniti dal team. Richiedi un accesso sul sito Reflaxel.', 403);
    if (body.action === 'logout') { await revokeLoginSession(cookieValue(request.headers.get('cookie'), sessionCookie)); return Response.json({ ok: true }, { headers: { 'Set-Cookie': loginCookie('', request, true) } }); }
    if (body.action === 'reset') {
      checkRate('reset', connectionKey(request), 40, 60_000);
      if (typeof body.password !== 'string' || body.password.length < 10 || body.password.length > 200) throw new BusinessError('Scegli una password di almeno 10 caratteri.');
      const recoveryCookie = await completePasswordRecovery(request, body.password);
      const headers = new Headers({ 'Cache-Control': 'no-store' });
      headers.append('Set-Cookie', recoveryCookie);
      headers.append('Set-Cookie', loginCookie('', request, true));
      return Response.json({ ok: true }, { headers });
    }
    const email = typeof body.email === 'string' ? body.email.trim() : '';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 150) throw new BusinessError('Controlla il tuo indirizzo email.');
    const key = connectionKey(request);
    if (body.action === 'login') {
      checkRate('auth.connection', key, key === 'unavailable' ? 1000 : 80, 60_000);
      checkRate('auth.login', `${key}:${email.toLowerCase()}`, 12, 15 * 60_000);
    }
    if (body.action === 'recover' || body.action === 'resend') {
      checkRate('auth.email.connection', key, key === 'unavailable' ? 1000 : 60, 60_000);
      checkRate('auth.email', `${key}:${email.toLowerCase()}`, 5, 15 * 60_000);
    }
    if (body.action === 'recover') {
      const requestCookie = await beginPasswordRecovery(request, email);
      return Response.json({ ok: true }, { headers: { 'Set-Cookie': requestCookie, 'Cache-Control': 'no-store' } });
    }
    const client = authClient();
    const emailRedirectTo = new URL('/accedi', request.url).href;
    if (body.action === 'resend') {
      const { error } = await client.auth.resend({ type: 'signup', email, options: { emailRedirectTo } });
      if (error?.status === 429) throw new BusinessError('Attendi qualche minuto prima di chiedere un’altra email.', 429);
      if (error && (!error.status || error.status >= 500)) throw new BusinessError('Impossibile inviare l’email. Riprova tra poco.', 503);
      return Response.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } });
    }
    if (typeof body.password !== 'string' || !body.password || body.password.length > 200) throw new BusinessError('Controlla email e password.');
    if (body.action !== 'login') throw new BusinessError('Operazione non valida.');
    const { data, error } = await client.auth.signInWithPassword({ email, password: body.password });
    if (error || !data.session || !data.user?.email_confirmed_at) throw new BusinessError('Email o password non valide, oppure email ancora da confermare.', 401);
    const token = await createLoginSession(data.session);
    return Response.json({ ok: true }, { headers: { 'Set-Cookie': loginCookie(token, request), 'Cache-Control': 'no-store' } });
  } catch (error) {
    if (error instanceof SyntaxError) return Response.json({ error: 'Richiesta non valida.' }, { status: 400 });
    return Response.json({ error: error instanceof BusinessError ? error.message : 'Accesso non disponibile. Riprova tra poco.' }, { status: error instanceof BusinessError ? error.status : 503, headers: privateHeaders });
  }
}
