import { catalogProducts, defaultSettings } from './catalog.ts';
import type { OptionGroup, ProductOverride, Settings } from './catalog.ts';
import { optionConfigurationIssue } from './option-config.ts';

export function productMealEnabled(product: Pick<ProductOverride, 'optionGroups'>) {
  return product.optionGroups.some(group => ['side', 'drink'].includes(group.id) && group.enabled !== false && group.options.some(option => option.enabled !== false));
}

/** The merchant permits optional accompaniments on this same product. */
export function configureProductMeal(product: ProductOverride, enabled: boolean, fallbackGroups: OptionGroup[] = []): ProductOverride {
  if (!enabled) return { ...product, optionGroups: product.optionGroups.map(group => ['side', 'drink'].includes(group.id) ? { ...group, enabled: false } : group) };
  let standard: OptionGroup[] | undefined;
  const groups = structuredClone(product.optionGroups);
  for (const id of ['side', 'drink']) {
    const existing = groups.find(group => group.id === id);
    let template = existing ?? fallbackGroups.find(group => group.id === id);
    if (!template) { standard ??= defaultSettings().products['wrap-classic'].optionGroups; template = standard.find(group => group.id === id); }
    if (!template) throw new Error('Configura le scelte del contorno e della bevanda.');
    const optional = { ...structuredClone(template), id, enabled: true, min: 0, max: 1, defaults: [] };
    if (existing) groups[groups.indexOf(existing)] = optional;
    else groups.push(optional);
  }
  if (groups.length > 12) throw new Error('Puoi inserire fino a 12 sezioni, inclusi contorno e bevanda.');
  const issue = optionConfigurationIssue(groups, product.priceCents);
  if (issue) throw new Error(issue);
  return { ...product, optionGroups: groups };
}

export function setProductMeal(settings: Settings, id: string, enabled: boolean): Settings {
  const source = catalogProducts(settings).find(product => product.id === id);
  if (!source || ['menus', 'drinks'].includes(source.categoryId)) throw new Error('Questa impostazione è disponibile sui prodotti singoli.');
  return { ...settings, products: { ...settings.products, [id]: configureProductMeal(settings.products[id], enabled, settings.products['wrap-classic']?.optionGroups) } };
}
