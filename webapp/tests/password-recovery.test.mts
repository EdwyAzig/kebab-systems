import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { after, before, test } from 'node:test';
import { POST as auth } from '../app/api/auth/route.ts';
import { GET as callback } from '../app/api/auth/recupero/route.ts';
import { hasPasswordRecovery } from '../lib/password-recovery.ts';

const origin = 'https://bites.reflaxel.com';
const provider = 'https://rebites-auth.fixture.invalid';
const testEmail = 'gestore@example.invalid';
const subject = '00000000-0000-4000-8000-000000000001';
const now = Math.floor(Date.now() / 1000);
const user = {
  id: subject, aud: 'authenticated', role: 'authenticated', email: testEmail,
  email_confirmed_at: '2026-12-01T10:00:00Z', created_at: '2026-12-01T10:00:00Z',
  app_metadata: { provider: 'email' }, user_metadata: {},
};
const accessToken = `${Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url')}.${Buffer.from(JSON.stringify({ exp: now + 3600, sub: subject })).toString('base64url')}.fixture`;
const originalFetch = globalThis.fetch;
const savedEnv = new Map<string, string | undefined>();
let challenge = '';
let updatedPassword: unknown;
let calls: string[] = [];

before(() => {
  for (const [name, value] of Object.entries({ SUPABASE_URL: provider, SUPABASE_ANON_KEY: 'synthetic-key', PLATFORM_VAULT_KEY: Buffer.alloc(32, 3).toString('base64') })) {
    savedEnv.set(name, process.env[name]);
    process.env[name] = value;
  }
  globalThis.fetch = async (input, init) => {
    const url = new URL(input instanceof Request ? input.url : input);
    assert.equal(url.origin, provider, 'Questo test non deve contattare servizi esterni.');
    calls.push(`${init?.method ?? 'GET'} ${url.pathname}`);
    const body = init?.body ? JSON.parse(String(init.body)) : {};
    if (url.pathname === '/auth/v1/recover') {
      assert.equal(body.email, testEmail);
      assert.equal(body.code_challenge_method, 's256');
      assert.equal(url.searchParams.get('redirect_to'), `${origin}/api/auth/recupero`);
      challenge = body.code_challenge;
      return Response.json({});
    }
    if (url.pathname === '/auth/v1/token') {
      assert.equal(url.searchParams.get('grant_type'), 'pkce');
      assert.equal(body.auth_code, 'collaudo-codice-recupero');
      assert.equal(createHash('sha256').update(body.code_verifier).digest('base64url'), challenge);
      return Response.json({ access_token: accessToken, refresh_token: 'fixture-refresh', token_type: 'bearer', expires_in: 3600, user });
    }
    if (url.pathname === '/auth/v1/user') {
      if (init?.method === 'PUT') updatedPassword = body.password;
      return Response.json(user);
    }
    if (url.pathname === '/auth/v1/logout') return new Response(null, { status: 204 });
    assert.fail(`Chiamata inattesa a ${url.pathname}`);
  };
});

after(() => {
  globalThis.fetch = originalFetch;
  for (const [name, previous] of savedEnv) {
    if (previous === undefined) delete process.env[name];
    else process.env[name] = previous;
  }
});

function post(action: string, data: object, cookie = '', from = origin) {
  return auth(new Request(`${origin}/api/auth`, {
    method: 'POST', headers: { Origin: from, Cookie: cookie, 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, ...data }),
  }));
}

test('registrazione autonoma, richiesta esterna e cambio password senza sessione vengono rifiutati', async () => {
  calls = [];
  assert.equal((await post('signup', { email: testEmail, password: 'PasswordDiProva123' })).status, 403);
  assert.equal((await post('recover', { email: testEmail }, '', 'https://other.invalid')).status, 403);
  assert.equal((await post('reset', { password: 'PasswordDiProva123' })).status, 401);
  const missing = await callback(new Request(`${origin}/api/auth/recupero?code=collaudo-codice-recupero`));
  assert.equal(missing.headers.get('location'), `${origin}/accedi?mode=recover&reason=link`);
  assert.deepEqual(calls, []);
});

test('recupero PKCE consegna una sessione separata e salva la nuova password', async () => {
  calls = [];
  const requested = await post('recover', { email: testEmail });
  assert.equal(requested.status, 200);
  const pending = requested.headers.get('set-cookie')!;
  assert.match(pending, /; HttpOnly; SameSite=Lax; Max-Age=1800; Secure/);
  const requestCookies = pending.split(';')[0];
  const route = `${origin}/api/auth/recupero?code=collaudo-codice-recupero`;
  const altered = requestCookies.replace(/=(.{10})./, (_, start) => `=${start}!`);
  const rejected = await callback(new Request(route, { headers: { Cookie: altered } }));
  assert.equal(rejected.headers.get('location'), `${origin}/accedi?mode=recover&reason=link`);
  const exchanged = await callback(new Request(route, { headers: { Cookie: requestCookies } }));
  assert.equal(exchanged.status, 303);
  assert.equal(exchanged.headers.get('location'), `${origin}/accedi?mode=reset`);
  const cookies = exchanged.headers.getSetCookie();
  assert.equal(cookies.length, 2);
  assert.match(cookies[0], /^rebites_recovery_session=.+; HttpOnly; SameSite=Lax; Max-Age=600; Secure$/);
  assert.ok(cookies.every(value => !value.includes(accessToken) && !value.startsWith('kebab_session=')));
  const reset = cookies[0].split(';')[0];
  assert.equal(await hasPasswordRecovery(reset), true);
  assert.equal(await hasPasswordRecovery(requestCookies), false);

  const finished = await post('reset', { password: 'PasswordNuovaDiProva123' }, reset);
  assert.equal(finished.status, 200);
  assert.equal(updatedPassword, 'PasswordNuovaDiProva123');
  assert.equal(finished.headers.getSetCookie().length, 2);
  assert.ok(finished.headers.getSetCookie().every(value => value.includes('Max-Age=0')));
  assert.ok(calls.includes('POST /auth/v1/logout'));
});
