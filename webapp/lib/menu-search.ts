import { catalogProducts, products } from './catalog.ts';
import type { Settings } from './catalog.ts';

const ignoredWords = new Set(['a', 'al', 'alla', 'alle', 'allo', 'ai', 'agli', 'con', 'di', 'del', 'della', 'e', 'il', 'la', 'le', 'lo', 'un', 'una']);
function words(value: string) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().match(/[a-z0-9]+/g) ?? [];
}

// Keep the original model searchable after the merchant renames their product.
export function searchMenu(settings: Settings, query: string, categoryId = 'all') {
  const tokens = words(query).filter((word) => !ignoredWords.has(word));
  return catalogProducts(settings).filter((product) => {
    if (categoryId !== 'all' && product.categoryId !== categoryId) return false;
    const item = settings.products[product.id];
    const template = products.find((candidate) => candidate.id === product.id);
    const searchable = words(`${item.name} ${item.ingredients} ${template?.name ?? ''}`);
    return tokens.every((token) => searchable.some((word) => word.startsWith(token)));
  });
}
