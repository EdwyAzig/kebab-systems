import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { accounts, administrator, pilotStaging, sandboxEmailCode, sandboxPassword, shops } from './pilot-staging.mts';
import { configuredProduct, type Settings } from '../lib/catalog.ts';
import { priceLine, type Order } from '../lib/domain.ts';
import { listAvailableSlots } from '../lib/pickup-slots.ts';
import { checkRate } from '../lib/request-rate.ts';
import { requireLiveEnvironment } from '../lib/runtime.ts';

const origin = 'https://staging.rebites.invalid';
const one = `/api/live/studio?venue=${shops[0]}`;
const two = `/api/live/studio?venue=${shops[1]}`;
let stage: Awaited<ReturnType<typeof pilotStaging>>;
async function request(path: string, { cookie = '', body, expected = 200, headers = {} }: { cookie?: string; body?: object; expected?: number; headers?: Record<string, string> } = {}) {
  const response = await stage.call(new Request(origin + path, { method: body ? 'POST' : 'GET', headers: { Cookie: cookie, ...(body ? { Origin: origin, 'Content-Type': 'application/json' } : {}), ...headers }, ...(body ? { body: JSON.stringify(body) } : {}) }));
  const data = (response.headers.get('content-type')?.includes('application/json') ? await response.json() : await response.text()) as any;
  assert.equal(response.status, expected, JSON.stringify(data));
  return { data, response, cookie: response.headers.getSetCookie().map(value => value.split(';')[0]).join('; ') };
}
const sessions: Record<string, string>[] = [{}, {}];
before(async () => {
  stage = await pilotStaging();
  for (const [index, identities] of accounts.entries()) {
    for (const [role, account] of Object.entries(identities)) {
      const { cookie, response } = await request('/api/auth', { body: { action: 'login', email: account.email, password: sandboxPassword } });
      assert.match(response.headers.get('set-cookie') ?? '', /HttpOnly; SameSite=Lax;.*Secure/);
      assert.doesNotMatch(response.headers.get('set-cookie') ?? '', /Domain=/i);
      sessions[index][role] = cookie;
    }
  }
});
after(async () => { if (stage) await stage.close(); });

function payload(settings: Settings, pickup = 'asap') {
  const product = configuredProduct(settings, 'wrap-classic');
  assert.ok(product?.available);
  const selections = Object.fromEntries(product.optionGroups.map(group => [group.id, group.defaults.filter(id => id !== 'onion' && group.options.some(option => option.id === id && option.enabled !== false))]));
  const line = { productId: product.id, quantity: 1, selections, note: '' };
  return { action: 'order', order: { lines: [line], customerName: 'Cliente sintetico', customerNote: 'Testo di prova <b>senza cipolla</b>', pickup, channel: 'web', expectedTotalCents: priceLine(settings, line).totalCents, key: crypto.randomUUID() } };
}

test('due locali, più sessioni, retry concorrente, aggiornamenti privati ed esportazione', async () => {
  const a = await request(one, { cookie: sessions[0].customer });
  const b = await request(two, { cookie: sessions[1].customer });
  const bodyA = payload(a.data.settings);
  const bodyB = payload(b.data.settings);
  const confirmed = await Promise.all([
    request(one, { cookie: sessions[0].customer, body: bodyA }),
    request(one, { cookie: sessions[0].customer, body: bodyA }),
    request(two, { cookie: sessions[1].customer, body: bodyB }),
  ]);
  const order: Order = confirmed[0].data.order;
  const other: Order = confirmed[2].data.order;
  assert.equal(confirmed[1].data.order.id, order.id);
  assert.notEqual(order.id, other.id);
  assert.equal(order.pickupNumber, other.pickupNumber);
  assert.equal(order.customerNote, bodyA.order.customerNote);
  assert.ok(order.lines[0].omitted.includes('Senza cipolla'));
  await request(one, { cookie: sessions[1].customer, body: bodyA, expected: 409 });
  assert.deepEqual((await request(one, { cookie: sessions[0].kitchen })).data.orders.map((item: Order) => item.id), [order.id]);
  assert.deepEqual((await request(two, { cookie: sessions[1].kitchen })).data.orders.map((item: Order) => item.id), [other.id]);
  const latest = await request(`${one}&area=kitchen`, { cookie: sessions[0].kitchen });
  const etag = latest.response.headers.get('etag');
  const catalogRevision = latest.response.headers.get('x-rebites-catalog-revision');
  assert.ok(etag);
  assert.ok(catalogRevision);
  const queueOnly = await request(`${one}&area=kitchen`, { cookie: sessions[0].kitchen, headers: { 'X-Rebites-Catalog-Revision': catalogRevision } });
  assert.equal(queueOnly.data.settings, undefined);
  assert.deepEqual(queueOnly.data.orders.map((item: Order) => item.id), [order.id]);
  const unchanged = await stage.call(new Request(`${origin}${one}&area=kitchen`, { headers: { Cookie: sessions[0].kitchen, 'If-None-Match': etag } }));
  assert.equal(unchanged.status, 304);
  assert.match(unchanged.headers.get('Cache-Control') ?? '', /private, no-store/);
  assert.deepEqual((await request(one, { cookie: sessions[1].kitchen })).data.orders, []);
  assert.deepEqual((await request(`${one}&ordine=${order.pickupNumber}`)).data.orders, []);
  assert.deepEqual((await request(one, { cookie: sessions[1].owner })).data.orders, []);
  await request(`${two}&area=kitchen`, { cookie: sessions[0].kitchen, expected: 403 });
  await request(two, { headers: { Host: `${shops[0]}.bites.reflaxel.com` }, cookie: sessions[1].owner, expected: 404 });
  const update = { action: 'status', id: order.id, status: 'preparing', version: order.version };
  await request(two, { cookie: sessions[1].kitchen, body: update, expected: 404 });
  await request(one, { cookie: sessions[0].customer, body: update, expected: 403 });
  await request(one, { cookie: sessions[0].kitchen, body: update, headers: { Origin: 'https://other.invalid' }, expected: 403 });
  const racing = await Promise.allSettled([request(one, { cookie: sessions[0].kitchen, body: update }), request(one, { cookie: sessions[0].owner, body: update })]);
  assert.equal(racing.filter(result => result.status === 'fulfilled').length, 1);
  assert.match(String(racing.find(result => result.status === 'rejected')?.reason), /409/);
  const preparing: Order = (await request(one, { cookie: sessions[0].customer })).data.orders[0];
  assert.equal(preparing.status, 'preparing');
  await request(one, { cookie: sessions[0].kitchen, body: { ...update, version: preparing.version, status: 'ready' } });
  assert.equal((await request(one, { cookie: sessions[0].customer })).data.orders[0].status, 'ready');
  assert.equal((await request(one, { cookie: sessions[0].customer })).data.orders[0].paymentStatus, 'unpaid');
  for (const cookie of ['', sessions[0].customer, sessions[0].kitchen, sessions[1].owner]) await request(`/api/live/exports?venue=${shops[0]}`, { cookie, expected: 403 });
  const exported = await request(`/api/live/exports?venue=${shops[0]}`, { cookie: sessions[0].owner });
  assert.equal(exported.data.split('\r\n').length, 2);
  assert.doesNotMatch(exported.data, /Cliente sintetico|senza cipolla/);
  assert.match(exported.response.headers.get('cache-control') ?? '', /no-store/);
  await request(`/api/live/order-payment?venue=${shops[0]}`, { cookie: sessions[1].customer, body: { action: 'verify', orderId: order.id }, expected: 404 });
  assert.deepEqual((await request(`/api/live/order-payment?venue=${shops[0]}`)).data.options, []);
});

test('interruzione e recupero, capacità transazionale, revoca immediata', async () => {
  const business = await request(one, { cookie: sessions[0].owner });
  const settings = { ...business.data.settings, ordersPerSlot: 1 };
  await request(one, { cookie: sessions[0].owner, body: { action: 'settings', settings } });
  const slot = listAvailableSlots(settings, [])[0];
  assert.ok(slot?.startIso);
  await request(one, { cookie: sessions[0].kitchen, body: { action: 'settings', settings }, expected: 403 });
  await request('/api/venue', { cookie: sessions[0].kitchen, body: { action: 'publish', published: true }, expected: 404 });
  await request('/api/venue', { cookie: sessions[0].customer, body: { slug: 'altro-locale', name: 'Locale di prova' }, expected: 403 });
  stage.loseNetwork(true);
  try { await request(`${one}&area=kitchen`, { cookie: sessions[0].kitchen, expected: 503 }); }
  finally { stage.loseNetwork(false); }
  const lostOrder = payload(settings, slot.startIso);
  const placed = await request(one, { cookie: sessions[0].customer, body: lostOrder });
  await request(one, { cookie: sessions[0].customer, body: payload(settings, slot.startIso), expected: 409 });
  const restored = await request(`${one}&area=kitchen`, { cookie: sessions[0].kitchen });
  assert.equal(restored.data.orders.filter((order: Order) => order.id === placed.data.order.id).length, 1);
  await request('/api/venue', { cookie: sessions[0].owner, body: { action: 'kitchen-access', accountId: accounts[0].kitchen.id, enabled: false } });
  await request(`${one}&area=kitchen`, { cookie: sessions[0].kitchen, expected: 403 });
  await request(one, { cookie: sessions[0].kitchen, body: { action: 'status', id: placed.data.order.id, status: 'preparing', version: 1 }, expected: 403 });
  assert.deepEqual((await request(one, { cookie: sessions[0].kitchen })).data.orders, []);
});

test('foto pubblicate isolate e ripristino degli ordini e delle immagini su copia separata', async () => {
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a0uUAAAAASUVORK5CYII=', 'base64');
  const media = `/api/live/photos?venue=${shops[0]}`;
  const upload = (body: Buffer, cookie: string) => stage.call(new Request(origin + media, { method: 'POST', headers: { Origin: origin, Cookie: cookie }, body: new Uint8Array(body) }));
  assert.equal((await upload(png, sessions[0].kitchen)).status, 403);
  assert.equal((await upload(Buffer.from('<svg xmlns="urn:test">bad</svg>'), sessions[0].owner)).status, 400);
  assert.equal((await upload(Buffer.alloc(5 * 1024 * 1024 + 1), sessions[0].owner)).status, 413);
  const photo = await upload(png, sessions[0].owner);
  assert.equal(photo.status, 200);
  const { id } = await photo.json() as { id: string };
  await request(`${media}&id=${id}`, { expected: 404 });
  const before = await request(one, { cookie: sessions[0].owner });
  before.data.settings.business.identity.logoId = id;
  await request(one, { cookie: sessions[0].owner, body: { action: 'settings', settings: before.data.settings } });
  const retrieved = await stage.call(new Request(`${origin}${media}&id=${id}`));
  assert.equal(retrieved.status, 200);
  assert.deepEqual(Buffer.from(await retrieved.arrayBuffer()), png);
  await request(`/api/live/photos?venue=${shops[1]}&id=${id}`, { expected: 404 });
  const restored = await stage.restore();
  try {
    const orders = (await restored.query('select owner_id, status, version from demo_orders order by owner_id, id')).rows;
    assert.deepEqual(orders, (await stage.db.query('select owner_id, status, version from demo_orders order by owner_id, id')).rows);
    assert.equal(orders.length, 3);
    const { rows } = await restored.query('select value from restaurant_settings where owner_id=$1', [accounts[0].owner.id]);
    assert.equal(JSON.parse(rows[0].value).business.identity.logoId, id);
    const imageArchive = structuredClone(stage.photos);
    assert.deepEqual(Buffer.from(imageArchive.get(`${accounts[0].owner.id}/${id}`)!.bytes), png);
    await restored.exec('set role anon');
    await assert.rejects(() => restored.query('select * from demo_orders'), /permission denied/);
    await restored.exec('reset role');
    await restored.exec('set role authenticated');
    await assert.rejects(() => restored.query('select * from restaurant_settings'), /permission denied/);
  } finally { await restored.close(); }
});

test('i limiti rispettano la finestra e lo staging non accetta il progetto di produzione', () => {
  for (let count = 0; count < 30; count++) checkRate('pilot.test', 'isolato', 30, 60_000, 1);
  assert.throws(() => checkRate('pilot.test', 'isolato', 30, 60_000, 2), { status: 429 });
  checkRate('pilot.test', 'altro', 30, 60_000, 2);
  checkRate('pilot.test', 'isolato', 30, 60_000, 60_001);
  process.env.REBITES_DATA_ENV = 'preview';
  try { assert.throws(requireLiveEnvironment, { status: 503 });
    Object.assign(process.env, { REBITES_DATA_ENV: 'staging', REBITES_STAGING_PROJECT_REF: 'same', REBITES_LIVE_PROJECT_REF: 'same' });
    assert.throws(requireLiveEnvironment, { status: 503 });
  } finally { delete process.env.REBITES_DATA_ENV; }
});

test('configurazione amministrativa protetta dal secondo fattore e rotazione della sessione', async () => {
  const login = await request('/api/auth', { body: { action: 'login', email: administrator.email, password: sandboxPassword } });
  const mfa = '/api/auth/mfa';
  const config = '/api/platform/payment-config';
  await request(config, { cookie: login.cookie, expected: 403 });
  await request(mfa, { cookie: sessions[0].owner, body: { action: 'setup' }, expected: 403 });
  const { data: setup } = await request(mfa, { cookie: login.cookie, body: { action: 'setup' } });
  assert.ok(setup.secret && setup.factorId);
  await request(mfa, { cookie: login.cookie, body: { action: 'verify', factorId: setup.factorId, code: '000000' }, expected: 401 });
  const upgraded = await request(mfa, { cookie: login.cookie, body: { action: 'verify', factorId: setup.factorId, code: '123456' } });
  assert.notEqual(upgraded.cookie, login.cookie);
  await request(config, { cookie: login.cookie, expected: 403 });
  await request(config, { cookie: upgraded.cookie });
  const enrolled = await request(mfa, { cookie: upgraded.cookie, body: { action: 'setup' } });
  assert.equal(enrolled.data.secret, undefined);
});

test('la birra online richiede un account e il personale conferma i 18 anni per il proprio locale', async () => {
  await request('/api/venue', { cookie: sessions[0].owner, body: { action: 'kitchen-access', accountId: accounts[0].kitchen.id, enabled: true } });
  const auth = `/api/live/customer-auth?venue=${shops[0]}`;
  const email = 'nuovo-cliente@staging.invalid';
  const { data: { settings }, cookie: guest } = await request(one);
  const ordinary = payload(settings);
  assert.equal((await request(one, { cookie: guest, body: ordinary })).data.order.requiresAdultAccount, undefined);

  function beerOrder(menu: string) {
    const product = configuredProduct(settings, menu);
    assert.ok(product?.available);
    const line = {
      productId: menu, quantity: 1, selections: Object.fromEntries(product.optionGroups.map(group => [
        group.id, group.id === 'drink' ? ['moretti-33'] : group.defaults,
      ])), note: '',
    };
    const priced = priceLine(settings, line);
    assert.equal(priced.containsBeer, true);
    return { action: 'order', order: { ...ordinary.order, key: crypto.randomUUID(), lines: [{ ...line, containsBeer: false }], expectedTotalCents: priced.totalCents } };
  }
  const standalone = beerOrder('moretti');
  await request(one, { cookie: guest, body: { ...standalone, order: { ...standalone.order, channel: 'counter', accessCustomerId: 'inventato' } }, expected: 401 });
  const meal = beerOrder('wrap-classic');
  await request(one, { cookie: guest, body: meal, expected: 401 });

  await request(auth, { cookie: guest, body: { action: 'send', email } });
  await request(auth, { cookie: guest, body: { action: 'verify', email, code: '000000' }, expected: 401 });
  const login = await request(auth, { cookie: guest, body: { action: 'verify', email, code: sandboxEmailCode } });
  assert.match(login.cookie, /^kebab_customer_session=/);
  assert.match(login.response.headers.get('set-cookie') ?? '', /HttpOnly; SameSite=Lax;.*Secure/);
  const customer = `${login.cookie}; ${guest}`;
  assert.equal((await request(auth, { cookie: customer })).data.authenticated, true);
  assert.equal((await request(one, { cookie: customer })).data.orders.length, 1);
  const placed: Order = (await request(one, { cookie: customer, body: standalone })).data.order;
  assert.equal(placed.requiresAdultAccount, true);
  const approve = { action: 'verify-customer-age', id: placed.id, documentChecked: true };
  await request(one, { cookie: customer, body: approve, expected: 403 });
  await request(two, { cookie: sessions[1].owner, body: approve, expected: 404 });
  await request(one, { cookie: sessions[0].kitchen, body: { ...approve, documentChecked: false }, expected: 400 });
  const kitchen = sessions[0].kitchen;
  await request(one, { cookie: kitchen, body: { action: 'payment', id: placed.id, version: placed.version, paymentStatus: 'paid' }, expected: 409 });
  const preparing: Order = (await request(one, { cookie: kitchen, body: { action: 'status', id: placed.id, version: placed.version, status: 'preparing' } })).data.order;
  const ready: Order = (await request(one, { cookie: kitchen, body: { action: 'status', id: placed.id, version: preparing.version, status: 'ready' } })).data.order;
  const collect = { action: 'status', id: placed.id, version: ready.version, status: 'collected', collection: { mode: 'paid' } };
  await request(one, { cookie: kitchen, body: collect, expected: 409 });
  const verifiedAt = (await request(one, { cookie: kitchen, body: approve })).data.order.customerAgeVerifiedAt;
  assert.ok(verifiedAt);
  assert.equal((await request(one, { cookie: kitchen, body: approve })).data.order.customerAgeVerifiedAt, verifiedAt);
  await request(one, { cookie: kitchen, body: collect });

  const next = (await request(one, { cookie: customer, body: meal })).data.order;
  const other = (await request(two, { cookie: customer, body: beerOrder('moretti') })).data.order;
  assert.equal((await request(one, { cookie: customer })).data.orders.find((order: Order) => order.id === next.id).customerAgeVerifiedAt, verifiedAt);
  assert.equal((await request(two, { cookie: customer })).data.orders.find((order: Order) => order.id === other.id).customerAgeVerifiedAt, undefined);

  await request(auth, { body: { action: 'send', email: accounts[0].owner.email } });
  const ownerOtp = await request(auth, { body: { action: 'verify', email: accounts[0].owner.email, code: sandboxEmailCode } });
  await request(`${one}&area=kitchen`, { cookie: ownerOtp.cookie, expected: 403 });
  await request(`${one}&area=kitchen`, { cookie: ownerOtp.cookie.replace('kebab_customer_session', 'kebab_session'), expected: 403 });
});
