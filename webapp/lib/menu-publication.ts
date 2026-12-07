import { catalogProducts } from './catalog.ts';
import type { Settings } from './catalog.ts';
import { DomainError } from './domain.ts';

export function assertMenuReviewed(settings: Settings) {
  const missing = catalogProducts(settings).filter(product => settings.enabledCategories.includes(product.categoryId) && settings.products[product.id]?.enabled && !settings.products[product.id]?.allergensConfirmed);
  if (missing.length) throw new DomainError(`Prima di pubblicare verifica ingredienti e allergeni di ${missing.slice(0, 3).map(product => settings.products[product.id].name).join(', ')}${missing.length > 3 ? ` e altri ${missing.length - 3} prodotti` : ''}.`, 409);
}

export function menuPublicationChanged(before: Settings, after: Settings) {
  return JSON.stringify(canonical(before.products)) !== JSON.stringify(canonical(after.products))
    || JSON.stringify(before.enabledCategories) !== JSON.stringify(after.enabledCategories)
    || JSON.stringify(canonical(before.customProducts)) !== JSON.stringify(canonical(after.customProducts))
    || before.friesPackaging !== after.friesPackaging;
}

function canonical(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonical);
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).filter(([, item]) => item !== undefined).sort(([a], [b]) => a.localeCompare(b)).map(([key, item]) => [key, canonical(item)]));
  return value;
}
