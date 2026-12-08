import { BusinessError } from './business-settings';
import { authClient } from './live-auth';
import { seal, unseal } from './server-vault';

const requestCookie = 'rebites_recovery_request';
const resetCookie = 'rebites_recovery_session';
const requestLifetime = 30 * 60;
const resetLifetime = 10 * 60;

type PendingRecovery = { kind: 'request'; expiresAt: number; storage: Record<string, string> };
type RecoverySession = { kind: 'session'; expiresAt: number; accessToken: string; refreshToken: string };
type RecoveryState = PendingRecovery | RecoverySession;

function cookie(name: string, value: string, maxAge: number, request: Request) {
  const secure = new URL(request.url).protocol === 'https:' ? '; Secure' : '';
  return `${name}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`;
}

async function encode(state: RecoveryState) {
  const value = Buffer.from(JSON.stringify(await seal(state))).toString('base64url');
  if (value.length > 3600) throw new BusinessError('Recupero non disponibile. Riprova tra poco.', 503);
  return value;
}

async function readState(source: string | null, kind: RecoveryState['kind']) {
  const name = kind === 'request' ? requestCookie : resetCookie;
  const value = source?.split(';').map(part => part.trim()).find(part => part.startsWith(`${name}=`))?.slice(name.length + 1);
  if (!value || !/^[a-zA-Z0-9_-]{1,3600}$/.test(value)) return null;

  try {
    const state = await unseal<RecoveryState>(JSON.parse(Buffer.from(value, 'base64url').toString('utf8')));
    return state.kind === kind && state.expiresAt > Date.now() ? state : null;
  } catch {
    return null;
  }
}

function recoveryAuth(storage: Record<string, string>) {
  return authClient({
    flowType: 'pkce',
    persistSession: true,
    storageKey: 'rebites-password-recovery',
    storage: {
      getItem: key => storage[key] ?? null,
      setItem: (key, value) => { storage[key] = value; },
      removeItem: key => { delete storage[key]; },
    },
  }).auth;
}

export async function beginPasswordRecovery(request: Request, email: string) {
  // Verify that the server can protect the browser state before requesting an email.
  await seal(null);
  const storage: Record<string, string> = {};
  const redirectTo = new URL('/api/auth/recupero', request.url).href;
  const { error } = await recoveryAuth(storage).resetPasswordForEmail(email, { redirectTo });
  if (error?.status === 429) throw new BusinessError('Attendi qualche minuto prima di chiedere un altro link.', 429);
  if (error && (!error.status || error.status >= 500)) throw new BusinessError('Impossibile inviare il link. Riprova tra poco.', 503);

  const state = await encode({ kind: 'request', expiresAt: Date.now() + requestLifetime * 1000, storage });
  return cookie(requestCookie, state, requestLifetime, request);
}

export async function acceptPasswordRecovery(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get('code');
  const pending = await readState(request.headers.get('cookie'), 'request');
  if (pending?.kind !== 'request' || !code || !/^[a-zA-Z0-9_-]{8,256}$/.test(code)) return null;

  const flowId = url.searchParams.get('sb_flow_id');
  const { data, error } = await recoveryAuth(pending.storage).exchangeCodeForSession(code, flowId ? { flowId } : undefined);
  // This storage is seeded exclusively by resetPasswordForEmail for this browser.
  if (error || !data.session || !data.user?.email_confirmed_at) return null;

  const session = await encode({
    kind: 'session',
    expiresAt: Date.now() + resetLifetime * 1000,
    accessToken: data.session.access_token,
    refreshToken: data.session.refresh_token,
  });
  return cookie(resetCookie, session, resetLifetime, request);
}

export async function hasPasswordRecovery(cookies: string | null) {
  return Boolean(await readState(cookies, 'session'));
}

export async function completePasswordRecovery(request: Request, password: string) {
  const session = await readState(request.headers.get('cookie'), 'session');
  if (session?.kind !== 'session') throw new BusinessError('Il link è scaduto. Chiedine uno nuovo.', 401);

  const auth = authClient().auth;
  const { error: sessionError } = await auth.setSession({ access_token: session.accessToken, refresh_token: session.refreshToken });
  if (sessionError) throw new BusinessError('Il link è scaduto. Chiedine uno nuovo.', 401);

  const { error } = await auth.updateUser({ password });
  if (error?.code === 'same_password') throw new BusinessError('Scegli una password diversa da quella precedente.');
  if (error) throw new BusinessError('Impossibile aggiornare la password. Riprova o chiedi un nuovo link.', error.status === 422 ? 400 : 503);

  try { await auth.signOut({ scope: 'global' }); } catch { /* The password was already updated. */ }
  return cookie(resetCookie, '', 0, request);
}

export function clearPendingRecovery(request: Request) {
  return cookie(requestCookie, '', 0, request);
}
