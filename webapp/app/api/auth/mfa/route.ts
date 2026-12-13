import { activeLogin, authClient, createLoginSession, loginCookie, revokeLoginSession, sessionCookie, cookieValue } from '../../../../lib/live-auth';
import { BusinessError } from '../../../../lib/business-settings';
import { privateHeaders, readJsonObject, requireSameOrigin } from '../../../../lib/request-safety';
import { checkRate } from '../../../../lib/request-rate';

export const dynamic = 'force-dynamic';
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: privateHeaders });

export async function POST(request: Request) {
  try {
    requireSameOrigin(request);
    const body = await readJsonObject(request, 3000);
    const login = await activeLogin();
    if (!login || login.user.userId !== process.env.PLATFORM_ADMIN_USER_ID) throw new BusinessError('Accesso riservato.', 403);
    checkRate('admin.mfa', login.user.userId, 20, 10 * 60_000);
    const auth = authClient().auth;
    const initialized = await auth.setSession({ access_token: login.session.access_token, refresh_token: login.session.refresh_token });
    if (initialized.error) throw new BusinessError('Accedi di nuovo per continuare.', 401);
    const { data: factors, error: factorsError } = await auth.mfa.listFactors();
    if (factorsError || !factors) throw new BusinessError('Verifica in due passaggi non disponibile.', 503);
    const verified = factors.totp.find(factor => factor.status === 'verified');
    if (body.action === 'setup') {
      if (verified) return json({ factorId: verified.id });
      // Supabase restituisce il segreto di un nuovo fattore una sola volta.
      for (const factor of factors.all.filter(factor => factor.factor_type === 'totp' && factor.status === 'unverified')) {
        const removed = await auth.mfa.unenroll({ factorId: factor.id });
        if (removed.error) throw new BusinessError('Configurazione da riprendere. Riprova tra poco.', 409);
      }
      const { data, error } = await auth.mfa.enroll({ factorType: 'totp', friendlyName: 'REBITES', issuer: 'REBITES' });
      if (error || !data) throw new BusinessError('Configurazione non riuscita.', 503);
      return json({ factorId: data.id, secret: data.totp.secret });
    }
    if (body.action !== 'verify' || typeof body.factorId !== 'string' || typeof body.code !== 'string' || !/^\d{6}$/.test(body.code)) throw new BusinessError('Inserisci il codice a sei cifre.');
    if (!factors.all.some(factor => factor.id === body.factorId && factor.factor_type === 'totp')) throw new BusinessError('Verifica non disponibile.', 403);
    const result = await auth.mfa.challengeAndVerify({ factorId: body.factorId, code: body.code });
    const { data } = await auth.getSession();
    if (result.error || !data.session) throw new BusinessError('Codice scaduto o non valido.', 401);
    const token = await createLoginSession(data.session);
    await revokeLoginSession(cookieValue(request.headers.get('cookie'), sessionCookie));
    return Response.json({ ok: true }, { headers: { ...privateHeaders, 'Set-Cookie': loginCookie(token, request) } });
  } catch (error) {
    return json({ error: error instanceof BusinessError ? error.message : 'Verifica non riuscita.' }, error instanceof BusinessError ? error.status : 503);
  }
}
