import type { Category, Product } from './catalog.ts';

export type CustomerMenuSection = {
  id: string; name: string; description: string; items: Product[];
  groups: { id: string; name: string; items: Product[] }[];
};

// Display families preserve the merchant's categories and product IDs.
const categoryOrder = ['kebab', 'burger', 'menus', 'pizza', 'calzone', 'bakery', 'plates', 'vegetarian', 'salads', 'tacos', 'specialties', 'fries', 'desserts', 'drinks'];
export function customerMenuSections(items: Product[], categories: Category[]): CustomerMenuSection[] {
  const ordered = [...categories].sort((a, b) => {
    const rank = (id: string) => categoryOrder.includes(id) ? categoryOrder.indexOf(id) : categoryOrder.indexOf('fries');
    return rank(a.id) - rank(b.id);
  });
  const result: CustomerMenuSection[] = [];
  for (const category of ordered) {
    const sectionItems = items.filter((item) => item.categoryId === category.id);
    if (!sectionItems.length) continue;
    const isPlate = category.id === 'plates' || category.id === 'vegetarian';
    const id = isPlate ? 'plates' : category.id;
    const existing = result.find((section) => section.id === id);
    const group = { id: category.id, name: category.id === 'plates' ? 'Carne e grigliate' : category.name, items: sectionItems };
    if (existing) { existing.items.push(...sectionItems); existing.groups.push(group); }
    else result.push({ id, name: isPlate ? 'Piatti' : category.id === 'menus' ? 'Combo' : category.id === 'kebab' ? 'Kebab' : category.name, description: isPlate ? 'Le nostre proposte servite al piatto' : category.description, items: [...sectionItems], groups: [group] });
  }
  return result;
}

const ignoredWords = new Set(['a', 'al', 'alla', 'alle', 'allo', 'ai', 'agli', 'con', 'di', 'del', 'della', 'e', 'il', 'la', 'le', 'lo', 'un', 'una']);
function words(value: string) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().match(/[a-z0-9]+/g)?.map(word => word.replace(/^kebap/, 'kebab')) ?? [];
}

// Customer search uses only the current, available catalog supplied by the caller.
export function filterCustomerMenu(items: Product[], query: string, categoryId = 'all') {
  const omission = /^\s*(senza|no)\s+/i.test(query);
  const tokens = words(query.replace(/^\s*(senza|no)\s+/i, '')).filter((word) => !ignoredWords.has(word));
  return items.filter((item) => {
    if (categoryId !== 'all' && item.categoryId !== categoryId) return false;
    if (omission) return item.optionGroups.some(group => group.enabled !== false && group.min < group.options.filter(option => option.enabled !== false).length && group.options.some(option => option.enabled !== false && tokens.every(token => words(option.name).some(word => word.startsWith(token)))));
    const searchable = words(`${item.name} ${item.ingredients} ${item.description}`);
    return tokens.every((token) => searchable.some((word) => word.startsWith(token)));
  });
}
