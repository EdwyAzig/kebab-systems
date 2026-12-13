import http from 'k6/http';
import { check, sleep } from 'k6';
import { Counter, Trend } from 'k6/metrics';
import exec from 'k6/execution';

const base = 'http://127.0.0.1:5188';
const mismatch = new Counter('pilot_lost_duplicate_or_wrong_shop');
const kitchenDelivery = new Trend('pilot_kitchen_delivery', true);
const kitchenSave = new Trend('pilot_kitchen_save', true);
const customerUpdate = new Trend('pilot_customer_update', true);
const peak = Number(__ENV.REBITES_K6_PEAK_PER_MINUTE || 12);
if (!Number.isInteger(peak) || peak < 2 || peak > 180) throw new Error('Picco sintetico non valido.');
export const options = {
  scenarios: { workflow: { executor: 'ramping-arrival-rate', startRate: Math.floor(peak / 2), timeUnit: '1m', preAllocatedVUs: 6, maxVUs: 20, stages: [
    { duration: '20s', target: Math.floor(peak / 2) }, { duration: '10s', target: peak }, { duration: '35s', target: peak },
  ] } },
  thresholds: {
    checks: ['rate==1'], dropped_iterations: ['count==0'], http_req_failed: ['rate==0'],
    pilot_lost_duplicate_or_wrong_shop: ['count==0'], pilot_kitchen_delivery: ['p(95)<3000'],
    pilot_kitchen_save: ['p(95)<1000'], pilot_customer_update: ['p(95)<8000'],
  },
};
const bodyHeaders = { Origin: base, 'Content-Type': 'application/json' };
const shops = ['pilota-alfa', 'pilota-beta'];
const productId = 'wrap-classic';

export function setup() {
  return shops.map(slug => {
    const login = http.post(`${base}/api/auth`, JSON.stringify({ action: 'login', email: `kitchen@${slug}.invalid`, password: 'synthetic-only-rebites' }), { headers: bodyHeaders });
    if (login.status !== 200 || !login.cookies.kebab_session?.length) throw new Error('Accesso sintetico fallito.');
    const guest = http.get(`${base}/api/live/studio?venue=${slug}`, { cookies: { kebab_session: { value: '', replace: true } } });
    const product = guest.json('settings.products')[productId];
    const selections = Object.fromEntries(product.optionGroups.map(group => [group.id, group.defaults.filter(id => id !== 'onion' && group.options.some(option => option.id === id && option.enabled !== false))]));
    const cookie = login.cookies.kebab_session[0].value;
    const queue = http.get(`${base}/api/live/studio?venue=${slug}&area=kitchen`, { cookies: { kebab_session: { value: cookie, replace: true } } });
    return { slug, cookie, price: product.priceCents, selections, catalogRevision: queue.headers['X-Rebites-Catalog-Revision'] };
  });
}

export default function workflow(venues) {
  const iteration = exec.scenario.iterationInTest;
  const venue = venues[iteration % venues.length];
  const other = venues[(iteration + 1) % venues.length];
  const url = `${base}/api/live/studio?venue=${venue.slug}`;
  const guest = http.get(url);
  const cookie = guest.cookies.kebab_guest?.[0]?.value;
  const payload = JSON.stringify({ action: 'order', order: { lines: [{ productId, quantity: 1, selections: venue.selections, note: '' }], customerName: 'Cliente carico sintetico', pickup: 'asap', channel: 'web', expectedTotalCents: venue.price, key: `test-carico-2026-${iteration}` } });
  const guestCookies = { kebab_guest: { value: cookie ?? '', replace: true } };
  const kitchenCookies = { kebab_session: { value: venue.cookie, replace: true } };
  const alternateCookies = { kebab_session: { value: other.cookie, replace: true } };
  const submitted = http.post(url, payload, { headers: bodyHeaders, cookies: guestCookies });
  if (!check(submitted, { 'ordine accettato': result => result.status === 200 })) { mismatch.add(1); return; }
  const order = submitted.json('order');
  const accepted = Date.now();
  const repeated = http.post(url, payload, { headers: bodyHeaders, cookies: guestCookies });
  sleep(1.8);
  const queue = http.get(`${url}&area=kitchen`, { cookies: kitchenCookies, headers: { 'X-Rebites-Catalog-Revision': venue.catalogRevision || '' } });
  const visible = (queue.json('orders') || []).filter(item => item.id === order.id);
  kitchenDelivery.add(Date.now() - accepted);
  const alternate = http.get(`${base}/api/live/studio?venue=${other.slug}&area=kitchen`, { cookies: alternateCookies, headers: { 'X-Rebites-Catalog-Revision': other.catalogRevision || '' } });
  const correct = check(visible, { 'ordine unico e presente solo nella sua cucina': list => list.length === 1 && repeated.json('order.id') === order.id && !(alternate.json('orders') || []).some(item => item.id === order.id) });
  mismatch.add(correct ? 0 : 1);
  if (!correct) return;
  const saved = http.post(`${url}&area=kitchen`, JSON.stringify({ action: 'status', id: order.id, status: 'preparing', version: visible[0].version }), { headers: bodyHeaders, cookies: kitchenCookies });
  kitchenSave.add(saved.timings.duration);
  const updated = Date.now();
  sleep(1);
  const tracking = http.get(url, { cookies: guestCookies, headers: { 'X-Rebites-Catalog-Revision': guest.headers['X-Rebites-Catalog-Revision'] || '' } });
  customerUpdate.add(Date.now() - updated);
  check(tracking, { 'cliente vede la propria comanda aggiornata': result => saved.status === 200 && result.status === 200 && result.json('orders').some(item => item.id === order.id && item.status === 'preparing') });
}
