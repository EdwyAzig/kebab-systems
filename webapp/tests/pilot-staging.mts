import assert from 'node:assert/strict';
import { AsyncLocalStorage } from 'node:async_hooks';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { mock } from 'node:test';
import { pathToFileURL } from 'node:url';

const fakeSupabase = 'https://rebites-pilot.invalid';
export const sandboxPassword = 'synthetic-only-rebites';
export const sandboxEmailCode = '111222';
export const shops = ['pilota-alfa', 'pilota-beta'];
export const accounts = shops.map((shop, index) => Object.fromEntries(['owner', 'kitchen', 'customer'].map((role, roleIndex) => [role, {
  id: `00000000-0000-4000-8000-0000000000${index}${roleIndex}`,
  email: `${role}@${shop}.invalid`, email_confirmed_at: '2026-01-01T00:00:00Z',
}])));
export const administrator = { id: '00000000-0000-4000-8000-000000000099', email: 'admin@staging.invalid', email_confirmed_at: '2026-01-01T00:00:00Z' };

const columnNames = {
  restaurant_settings: ['owner_id', 'value', 'updated_at'],
  demo_orders: ['id', 'owner_id', 'idempotency_key', 'request_hash', 'payload', 'status', 'version', 'created_at'],
  platform_records: ['id', 'namespace', 'owner_id', 'payload', 'version', 'updated_at'],
};

export async function pilotStaging() {
  const moduleName = process.env.REBITES_TEST_PGLITE_MODULE ? pathToFileURL(process.env.REBITES_TEST_PGLITE_MODULE).href : '@electric-sql/pglite';
  const { PGlite } = await import(moduleName);
  const db = await PGlite.create();
  await db.exec('create role anon; create role authenticated; create role service_role bypassrls;');
  for (const migration of ['supabase_0001_init.sql', 'supabase_0002_atomic_orders.sql']) {
    await db.exec(await readFile(new URL(`../drizzle/${migration}`, import.meta.url), 'utf8'));
  }

  const scopedRequest = new AsyncLocalStorage<Request>();
  const photos = new Map<string, { bytes: ArrayBuffer; metadata: object }>();
  const appHeaders = mock.module('next/headers', { namedExports: { headers: async () => scopedRequest.getStore()?.headers ?? new Headers() } });
  const blobStore = mock.module('@netlify/blobs', { namedExports: { getStore: (name: string) => {
    assert.equal(name, 'live-menu-photos');
    return {
      async set(id: string, bytes: ArrayBuffer, options: { metadata: object }) { photos.set(id, { bytes, metadata: options.metadata }); },
      async getWithMetadata(id: string) { const image = photos.get(id); return image ? { data: image.bytes, metadata: image.metadata } : null; },
    };
  } } });

  Object.assign(process.env, { SUPABASE_URL: fakeSupabase, SUPABASE_ANON_KEY: 'synthetic-anon-key', SUPABASE_SERVICE_ROLE_KEY: 'synthetic-service-key', PLATFORM_VAULT_KEY: Buffer.alloc(32, 27).toString('base64'), KEBAB_PERSISTENCE: 'supabase', KEBAB_HOST: 'netlify' });
  delete process.env.REBITES_DATA_ENV;
  delete process.env.REBITES_STRIPE_CHECKOUT;
  process.env.PLATFORM_ADMIN_USER_ID = administrator.id;
  const users = [...accounts.flatMap(shop => Object.values(shop)), administrator];
  const tokenUsers = new Map<string, typeof users[number]>();
  const pendingCodes = new Set<string>();
  const factor = { id: '00000000-0000-4000-8000-000000000177', factor_type: 'totp', status: 'unverified', created_at: '2026-01-01T00:00:00Z', updated_at: '2026-01-01T00:00:00Z' };
  let enrolled = false;
  function authPayload(user: typeof users[number], aal = 'aal1') {
    const now = Math.floor(Date.now() / 1000);
    const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
    const access_token = `${header}.${Buffer.from(JSON.stringify({ aal, sub: user.id, exp: now + 3600 })).toString('base64url')}.fixture`;
    tokenUsers.set(access_token, user);
    return { access_token, refresh_token: 'synthetic-refresh', token_type: 'bearer', expires_in: 3600, user };
  }
  const originalFetch = globalThis.fetch;
  let simulateLostNetwork = false;
  globalThis.fetch = async (input, init) => {
    const request = new Request(input, init);
    const url = new URL(request.url);
    if (url.hostname === '127.0.0.1') return originalFetch(request);
    assert.equal(url.origin, fakeSupabase, 'Il collaudo ammette soltanto il servizio sintetico');
    if (url.pathname === '/auth/v1/otp') {
      const { email, create_user } = await request.json() as { email: string; create_user: boolean };
      assert.equal(create_user, true);
      if (!users.some(account => account.email === email)) {
        users.push({ id: crypto.randomUUID(), email, email_confirmed_at: '2026-01-01T00:00:00Z' });
      }
      pendingCodes.add(email);
      return Response.json({});
    }
    if (url.pathname === '/auth/v1/verify') {
      const { email, token, type } = await request.json() as { email: string; token: string; type: string };
      const user = type === 'email' && token === sandboxEmailCode && pendingCodes.delete(email) && users.find(account => account.email === email);
      return user ? Response.json(authPayload(user)) : Response.json({ message: 'Codice sintetico errato' }, { status: 400 });
    }
    if (url.pathname === '/auth/v1/token') {
      const body = await request.json() as { email?: string; password?: string };
      const user = body.password === sandboxPassword && users.find(account => account.email === body.email);
      if (!user) return Response.json({ message: 'Credenziali di prova errate' }, { status: 400 });
      return Response.json(authPayload(user));
    }
    if (url.pathname === '/auth/v1/user') {
      const user = tokenUsers.get(request.headers.get('authorization')?.replace(/^Bearer /, '') ?? '');
      return user ? Response.json({ ...user, factors: user.id === administrator.id && enrolled ? [factor] : [] }) : Response.json({ message: 'Sessione di prova assente' }, { status: 401 });
    }
    if (url.pathname.startsWith('/auth/v1/factors')) {
      const user = tokenUsers.get(request.headers.get('authorization')?.replace(/^Bearer /, '') ?? '');
      assert.equal(user?.id, administrator.id);
      if (url.pathname === '/auth/v1/factors') { enrolled = true; return Response.json({ ...factor, type: 'totp', totp: { secret: 'SYNTHETICKEYNOEXTERNALUSE', qr_code: '', uri: '' } }); }
      if (url.pathname.endsWith('/challenge')) return Response.json({ id: 'challenge-synthetic', expires_at: Math.floor(Date.now() / 1000) + 60 });
      if (url.pathname.endsWith('/verify')) {
        const body = await request.json() as { code?: string };
        if (body.code !== '123456') return Response.json({ message: 'Codice sintetico errato' }, { status: 400 });
        factor.status = 'verified';
        return Response.json(authPayload(administrator, 'aal2'));
      }
      if (request.method === 'DELETE') { enrolled = false; return Response.json({ id: factor.id }); }
    }
    assert.equal(request.headers.get('apikey'), 'synthetic-service-key');
    if (simulateLostNetwork && request.method === 'GET' && url.pathname === '/rest/v1/demo_orders') throw new TypeError('Trasporto di prova interrotto');
    try { return await fixtureRest(db, request, url); }
    catch (error) {
      if (!(error instanceof Error) || !('code' in error)) throw error;
      return Response.json({ code: error.code, message: error.message }, { status: error.code === '23505' ? 409 : 400 });
    }
  };

  const [auth, studio, venues, exports, media, orders, registry, mfa, platform, customerAuth] = await Promise.all([
    import('../app/api/auth/route.ts'), import('../app/api/live/studio/route.ts'), import('../app/api/venue/route.ts'),
    import('../app/api/live/exports/route.ts'), import('../app/api/live/photos/route.ts'), import('../app/api/live/order-payment/route.ts'), import('../lib/venue-registry.ts'), import('../app/api/auth/mfa/route.ts'), import('../app/api/platform/payment-config/route.ts'),
    import('../app/api/live/customer-auth/route.ts'),
  ]);
  const { defaultSettings } = await import('../lib/catalog.ts');
  const { businessSettings } = await import('../lib/business-settings.ts');
  const { saveSettings } = await import('../lib/store-supabase.ts');
  const routes = { '/api/auth': auth, '/api/live/studio': studio, '/api/venue': venues, '/api/live/exports': exports, '/api/live/photos': media, '/api/live/order-payment': orders, '/api/auth/mfa': mfa, '/api/platform/payment-config': platform, '/api/live/customer-auth': customerAuth };
  const call = (request: Request) => scopedRequest.run(request, async () => {
    const route = routes[new URL(request.url).pathname as keyof typeof routes];
    if (!route) return new Response(null, { status: 404 });
    if (request.method === 'GET' && 'GET' in route) return (route.GET as (request: Request) => Promise<Response>)(request);
    if (request.method === 'POST' && 'POST' in route) return route.POST(request);
    return new Response(null, { status: 405 });
  });

  for (const [index, slug] of shops.entries()) {
    const account = accounts[index].owner;
    const owner = { userId: account.id, email: account.email, canProvisionVenue: true, displayName: `Gestore ${index}`, fullName: null };
    await registry.createVenue(owner, { slug, name: `Menù sintetico ${index}` });
    const settings = defaultSettings();
    settings.name = `Menù sintetico ${index}`;
    for (const product of Object.values(settings.products)) product.allergensConfirmed = true;
    settings.business = businessSettings(settings);
    Object.assign(settings.business.identity, { address: 'Via delle Prove 1', city: 'Torino', phone: '0110000000' });
    await saveSettings(owner.userId, settings);
    await registry.publishVenue(owner, true);
    const { setKitchenAccount } = await import('../lib/venue-access.ts');
    await setKitchenAccount((await registry.venueBySlug(slug))!, owner.userId, accounts[index].kitchen.id, true);
  }
  async function listen(port = 0) {
    const server = createServer(async (req, res) => {
      try {
        const headers = new Headers(req.headers as Record<string, string>);
        const parts = [];
        for await (const chunk of req) parts.push(chunk);
        const method = req.method ?? 'GET';
        const requestPath = req.url ?? '/';
        const proxyData = /^\/(?:auth|rest)\/v1\//.test(requestPath);
        const request = new Request(`${proxyData ? fakeSupabase : `http://${req.headers.host}`}${requestPath}`, { method, headers, ...(['GET', 'HEAD'].includes(method) ? {} : { body: Buffer.concat(parts) }) });
        const response = proxyData ? await fetch(request) : await call(request);
        response.headers.forEach((value, key) => { if (key !== 'set-cookie') res.setHeader(key, value); });
        const cookies = response.headers.getSetCookie();
        if (cookies.length) res.setHeader('Set-Cookie', cookies);
        res.writeHead(response.status).end(Buffer.from(await response.arrayBuffer()));
      } catch (error) { console.error(error instanceof Error ? error.name : 'staging failure'); res.writeHead(500).end(); }
    });
    await new Promise<void>(resolve => server.listen(port, '127.0.0.1', resolve));
    return server;
  }
  return {
    db, call, listen, photos,
    loseNetwork: (value: boolean) => { simulateLostNetwork = value; },
    restore: async () => PGlite.create({ loadDataDir: await db.dumpDataDir() }),
    close: async () => { globalThis.fetch = originalFetch; appHeaders.restore(); blobStore.restore(); await db.close(); },
  };
}

// Trasporto PostgREST minimo per il collaudo. Le query e la RPC vengono eseguite dal motore Postgres.
async function fixtureRest(db: { query: (sql: string, values?: unknown[]) => Promise<{ rows: Record<string, unknown>[] }> }, request: Request, url: URL) {
  if (url.pathname === '/rest/v1/rpc/commit_restaurant_order') {
    const body = await request.json() as Record<string, unknown>;
    const { rows } = await db.query('select public.commit_restaurant_order($1, $2, $3, $4::jsonb, $5) as order_data', [body.p_owner, body.p_hash, body.p_settings, JSON.stringify(body.p_order), body.p_scheduled]);
    return Response.json(rows[0].order_data);
  }
  const table = url.pathname.split('/').at(-1) as keyof typeof columnNames;
  const columns = columnNames[table];
  assert.ok(columns, 'Tabella del fixture sconosciuta');
  function column(name: string) { assert.ok(columns.includes(name), 'Colonna del fixture sconosciuta'); return `"${name}"`; }
  const params: unknown[] = [];
  const param = (value: unknown) => { params.push(value); return `$${params.length}`; };
  const conditions: string[] = [];
  for (const [field, filter] of url.searchParams) {
    if (['order', 'select', 'offset', 'limit', 'on_conflict'].includes(field)) continue;
    const [operator, ...value] = filter.split('.');
    if (operator === 'in') {
      const entries = value.join('.').slice(1, -1).split(',');
      conditions.push(`${column(field)} in (${entries.map(param).join(',')})`);
      continue;
    }
    const comparison = { eq: '=', neq: '<>', gte: '>=', lt: '<' }[operator];
    assert.ok(comparison, `Filtro del fixture sconosciuto: ${operator}`);
    conditions.push(`${column(field)} ${comparison} ${param(value.join('.'))}`);
  }
  const where = conditions.length ? ` where ${conditions.join(' and ')}` : '';
  const fields = url.searchParams.get('select');
  const selection = !fields || fields === '*' ? '*' : fields.split(',').map(column).join(',');
  let sql: string;
  if (request.method === 'GET') {
    const order = url.searchParams.get('order')?.split(',').map(item => { const [field, direction] = item.split('.'); return `${column(field)} ${direction === 'desc' ? 'desc' : 'asc'}`; }).join(',');
    sql = `select ${selection} from ${table}${where}${order ? ` order by ${order}` : ''}`;
    for (const key of ['limit', 'offset']) if (url.searchParams.has(key)) sql += ` ${key} ${param(Number(url.searchParams.get(key)))}`;
  } else {
    const payload = await request.json() as Record<string, unknown>;
    const names = Object.keys(payload);
    if (request.method === 'POST') {
      const preferences = request.headers.get('prefer') ?? '';
      const conflict = url.searchParams.get('on_conflict') ?? (table === 'restaurant_settings' ? 'owner_id' : 'id');
      const resolution = preferences.includes('ignore-duplicates') ? ' do nothing' : preferences.includes('merge-duplicates') ? ' do update set ' + names.map(name => `${column(name)}=excluded.${column(name)}`).join(',') : '';
      sql = `insert into ${table} (${names.map(column).join(',')}) values (${names.map(name => param(payload[name])).join(',')})${resolution ? ` on conflict (${column(conflict)})${resolution}` : ''} returning ${selection}`;
    } else {
      assert.equal(request.method, 'PATCH');
      sql = `update ${table} set ${names.map(name => `${column(name)}=${param(payload[name])}`).join(',')}${where} returning ${selection}`;
    }
  }
  const { rows } = await db.query(sql, params);
  if (request.headers.get('accept')?.includes('vnd.pgrst.object')) return rows.length === 1 ? Response.json(rows[0]) : Response.json({ message: 'Row unavailable', code: 'PGRST116' }, { status: 406 });
  return Response.json(rows);
}
