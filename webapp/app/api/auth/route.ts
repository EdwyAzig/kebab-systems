import { authClient, cookieValue, createLoginSession, liveUser, loginCookie, revokeLoginSession, sessionCookie } from '../../../lib/live-auth';
import { BusinessError } from '../../../lib/business-settings';
export const dynamic = 'force-dynamic';
export async function GET() { try { const user = await liveUser(); return Response.json({ authenticated: Boolean(user), email: user?.email ?? null }, { headers: { 'Cache-Control': 'no-store' } }); } catch { return Response.json({ authenticated: false, configured: false }); } }
export async function POST(request: Request) {
  try {
    if (request.headers.get('origin') && request.headers.get('origin') !== new URL(request.url).origin) return Response.json({ error: 'Origine non autorizzata.' }, { status: 403 });
    const raw = await request.text(); if (raw.length > 16000) throw new BusinessError('Richiesta troppo grande.', 413);
    const body = JSON.parse(raw);
    if (body.action === 'logout') { await revokeLoginSession(cookieValue(request.headers.get('cookie'), sessionCookie)); return Response.json({ ok: true }, { headers: { 'Set-Cookie': loginCookie('', request, true) } }); }
    if (typeof body.email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email) || body.email.length > 150 || typeof body.password !== 'string' || body.password.length > 200) throw new BusinessError('Controlla email e password.');
    const client = authClient();
    if (body.action === 'signup') {
      if (body.password.length < 10) throw new BusinessError('Scegli una password di almeno 10 caratteri.');
      const { error } = await client.auth.signUp({ email: body.email.trim(), password: body.password });
      if (error) throw new BusinessError('Registrazione non disponibile. Riprova o verifica la tua email.', error.status === 429 ? 429 : 400);
      return Response.json({ ok: true, confirmEmail: true });
    }
    if (body.action !== 'login') throw new BusinessError('Operazione non valida.');
    const { data, error } = await client.auth.signInWithPassword({ email: body.email.trim(), password: body.password });
    if (error || !data.session || !data.user?.email_confirmed_at) throw new BusinessError('Email o password non valide, oppure email ancora da confermare.', 401);
    const token = await createLoginSession(data.session);
    return Response.json({ ok: true }, { headers: { 'Set-Cookie': loginCookie(token, request), 'Cache-Control': 'no-store' } });
  } catch (error) { return Response.json({ error: error instanceof BusinessError ? error.message : 'Accesso non disponibile. Riprova tra poco.' }, { status: error instanceof BusinessError ? error.status : 503 }); }
}
