import type { Option } from './catalog.ts';

export type DrinkItem = { id: string; name: string; sizes: Option[] };
export type DrinkShelf = { id: string; name: string; items: DrinkItem[] };

const shelves: Array<{ id: string; name: string; test: (id: string) => boolean }> = [
  { id: 'soft', name: 'Bibite', test: (id) => /^(cola|fanta|sprite|pepsi)(-|$)/.test(id) },
  { id: 'tea', name: 'Tè', test: (id) => id.startsWith('estathe') },
  { id: 'juice', name: 'Succhi', test: (id) => id.includes('juice') || id.includes('succo') },
  { id: 'water', name: 'Acqua', test: (id) => id.includes('water') || id.includes('acqua') },
  { id: 'ayran', name: 'Ayran', test: (id) => id.includes('ayran') },
  { id: 'beer', name: 'Birre', test: (id) => /(moretti|heineken|peroni|becks|corona|ceres|tuborg|ichnusa|beer)/.test(id) },
];

function centiliters(option: Option) {
  const fromId = option.id.match(/-(33|50|66|20)$/);
  if (fromId) return Number(fromId[1]);
  const fromName = option.name.match(/(\d+)\s*cl/i);
  return fromName ? Number(fromName[1]) : Number.POSITIVE_INFINITY;
}

export function drinkFamilyId(id: string) {
  return id.replace(/-(33|50|66|20)$/, '');
}

export function drinkSizeLabel(option: Option) {
  const part = option.name.split('·')[1]?.trim();
  if (part) return part;
  const cl = option.id.match(/-(\d{2,3})$/);
  return cl ? `${cl[1]} cl` : option.name;
}

export function drinkShelves(options: Option[]): DrinkShelf[] {
  const groups = new Map<string, Option[]>();
  for (const option of options) {
    if (option.enabled === false) continue;
    const key = drinkFamilyId(option.id);
    const list = groups.get(key);
    if (list) list.push(option);
    else groups.set(key, [option]);
  }
  const items: DrinkItem[] = [...groups.entries()].map(([id, sizes]) => {
    const ordered = [...sizes].sort((a, b) => centiliters(a) - centiliters(b));
    return { id, name: ordered[0].name.split('·')[0].trim(), sizes: ordered };
  });
  const used = new Set<string>();
  const result = shelves.flatMap((shelf) => {
    const shelfItems = items.filter((item) => shelf.test(item.id));
    shelfItems.forEach((item) => used.add(item.id));
    return shelfItems.length ? [{ id: shelf.id, name: shelf.name, items: shelfItems }] : [];
  });
  const rest = items.filter((item) => !used.has(item.id));
  if (rest.length) result.push({ id: 'other', name: 'Altro', items: rest });
  return result;
}
