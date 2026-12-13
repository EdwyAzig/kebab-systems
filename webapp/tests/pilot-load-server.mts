import { accounts, pilotStaging, sandboxPassword, shops } from './pilot-staging.mts';
import { configuredProduct, type Settings } from '../lib/catalog.ts';
import { priceLine } from '../lib/domain.ts';

const stage = await pilotStaging();
const port = 5188;
const origin = `http://127.0.0.1:${port}`;
for (const [index, slug] of shops.entries()) {
  const { kitchen } = accounts[index];
  const login = await stage.call(new Request(`${origin}/api/auth`, { method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'login', email: kitchen.email, password: sandboxPassword }) }));
  if (!login.ok) throw new Error('Accesso sintetico cucina non riuscito.');
  const catalog = await stage.call(new Request(`${origin}/api/live/studio?venue=${slug}`));
  const { settings } = await catalog.json() as { settings: Settings };
  const product = configuredProduct(settings, 'wrap-classic')!;
  const line = { productId: product.id, quantity: 1, selections: Object.fromEntries(product.optionGroups.map(group => [group.id, group.defaults.filter(id => id !== 'onion' && group.options.some(option => option.id === id && option.enabled !== false))])), note: '' };
  const expectedTotalCents = priceLine(settings, line).totalCents;
  // The runner logs only fixed endpoints and stores these non-production settings in memory.
  console.log(JSON.stringify({ slug, product: line.productId, expectedTotalCents }));
}
const server = await stage.listen(port);
console.log(`Staging sintetico in ascolto su ${origin}`);
for (const signal of ['SIGINT', 'SIGTERM'] as const) process.once(signal, () => server.close(() => void stage.close()));
