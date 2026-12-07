import type { Option, OptionGroup, Product, Settings } from './catalog.ts';
import { soldOutToday } from './stock.ts';
import { drinkFamilyId } from './drink-shelves.ts';

function drinkProductId(optionId: string) {
  const id = drinkFamilyId(optionId);
  return id === 'natural-water' ? 'water' : id;
}

/** The restaurant's drink availability also applies to meal accompaniments. */
export function restaurantDrinkAvailable(option: Option, settings: Settings, catalog: Pick<Product, 'id' | 'categoryId'>[]) {
  const custom = catalog.find(product => product.categoryId === 'drinks' && option.id.startsWith(`${product.id}-format-`));
  const id = custom?.id ?? drinkProductId(option.id);
  if (!catalog.some(product => product.categoryId === 'drinks' && product.id === id)) return true;
  const drink = settings.products[id];
  if (!drink || soldOutToday(drink.soldOutOn) || !drink.enabled || !settings.enabledCategories.includes('drinks')) return false;
  if (custom) {
    const index = Number(option.id.slice(`${id}-format-`.length));
    const format = drink.optionGroups.find(group => group.id === 'size' && group.enabled !== false)?.options[index];
    return Boolean(format && format.enabled !== false);
  }
  const size = option.id.match(/-(33|50|66|20)$/)?.[1];
  if (!size) return true;
  const formats = drink.optionGroups.find(group => group.id === 'size' && group.enabled !== false);
  const matching = formats?.options.filter(format => format.id.endsWith(`-${size}`));
  return !matching?.length || matching.some(format => format.enabled !== false);
}

export function drinkOptionAvailable(option: Option, settings: Settings, catalog: Pick<Product, 'id' | 'categoryId'>[]) {
  return option.enabled !== false && restaurantDrinkAvailable(option, settings, catalog);
}

export function resolveDrinkAvailability(group: OptionGroup, settings: Settings, catalog: Pick<Product, 'id' | 'categoryId'>[]): OptionGroup {
  if (group.id !== 'drink') return group;
  return { ...group, options: group.options.map(option => drinkOptionAvailable(option, settings, catalog) ? option : { ...option, enabled: false }) };
}
