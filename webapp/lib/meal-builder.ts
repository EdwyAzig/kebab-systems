import { catalogProducts, configuredProduct } from './catalog.ts';
import type { MenuPhoto, Option, OptionGroup, ProductOverride, Settings } from './catalog.ts';
import { initialSelections, optionConfigurationIssue } from './option-config.ts';
import { resolveFriesGroup } from './menu-editing.ts';
import { displayPhotoId } from './kebab-preview.ts';

/** Retail prices are converted to differences only when the package is created. */
export function mealChoices(settings: Settings, kind: 'side' | 'drink'): Option[] {
  const result: Option[] = [];
  for (const base of catalogProducts(settings)) {
    if (base.categoryId !== (kind === 'drink' ? 'drinks' : 'fries')) continue;
    const product = configuredProduct(settings, base.id);
    if (!product?.available) continue;
    if (kind === 'side' && !base.id.startsWith('fries-')) continue;
    const sizes = product.optionGroups.find(group => group.id === 'size');
    const formats = sizes?.options.filter(option => option.enabled !== false) ?? [];
    const choices = formats.length ? formats : [null];
    for (const format of choices) {
      const size = format?.id.match(/(?:can|bottle)-(33|50|66|20)$/)?.[1];
      const id = !format ? base.id : size ? `${base.id}-${size}` : `${base.id}-format-${sizes!.options.indexOf(format)}`;
      result.push({ id, name: `${product.name}${format ? ` · ${format.name}` : ''}`.slice(0, 60), priceCents: product.priceCents + (format?.priceCents ?? 0), allergens: [...new Set([...product.allergens, ...(format?.allergens ?? [])])], enabled: true, icon: kind === 'side' ? 'fries' : 'cola', ...(kind === 'drink' ? { photoId: displayPhotoId(product, format ? { size: [format.id] } : {}) } : {}) });
    }
  }
  if (kind === 'side') {
    const expanded = result.flatMap(option => settings.friesPackaging === 'both' ? [{ ...option, name: `${option.name} · Scatola`.slice(0, 60) }, { ...option, id: `${option.id}-plastic`, name: `${option.name} · Vaschetta`.slice(0, 60) }] : [option]);
    return resolveFriesGroup({ id: 'side', name: 'Contorno', min: 0, max: 1, defaults: [], options: expanded }, settings.friesPackaging).options;
  }
  return result;
}

export function includedChoices(options: Option[], selected: string[], supplements: Record<string, number> = {}): OptionGroup | undefined {
  const chosen = options.filter(option => selected.includes(option.id));
  if (!chosen.length) return undefined;
  const allowance = Math.min(...chosen.map(option => option.priceCents));
  return { id: '', name: '', enabled: true, min: 1, max: 1, defaults: [chosen[0].id], options: chosen.map(option => ({ ...structuredClone(option), priceCents: supplements[option.id] ?? option.priceCents - allowance })) };
}

export type MealDraft = { sourceId: string; name: string; priceCents: number; sides: string[]; drinks: string[]; supplements: Record<string, number>; menuPhoto: MenuPhoto };

export function buildMeal(settings: Settings, draft: MealDraft): ProductOverride {
  const source = catalogProducts(settings).find(product => product.id === draft.sourceId);
  const product = source && configuredProduct(settings, source.id);
  if (!product || ['menus', 'drinks'].includes(source!.categoryId)) throw new Error('Scegli un prodotto esistente.');
  if (!draft.name.trim() || draft.name.length > 80) throw new Error('Inserisci un nome fino a 80 caratteri.');
  if (!Number.isSafeInteger(draft.priceCents) || draft.priceCents < 50 || draft.priceCents > 10000) throw new Error('Il prezzo del menù deve essere tra 0,50 € e 100 €.');
  const groups = structuredClone(settings.products[source!.id].optionGroups.filter(group => !['side', 'drink'].includes(group.id)));
  for (const kind of ['side', 'drink'] as const) {
    const selected = kind === 'side' ? draft.sides : draft.drinks;
    const options = mealChoices(settings, kind);
    if (new Set(selected).size !== selected.length || selected.some(id => !options.some(option => option.id === id))) throw new Error('Un abbinamento non è più venduto dal locale.');
    const group = includedChoices(options, selected, draft.supplements);
    if (group && group.options.length > 40) throw new Error('Puoi offrire fino a 40 scelte per sezione.');
    if (group) groups.push({ ...group, id: kind, name: kind === 'side' ? 'Contorno incluso' : 'Bevanda inclusa' });
    const photoId = draft.menuPhoto[kind];
    if (photoId !== null && !selected.includes(photoId)) throw new Error('Nella foto puoi mostrare solo gli abbinamenti consentiti.');
  }
  if (!draft.sides.length && !draft.drinks.length) throw new Error('Aggiungi almeno un contorno o una bevanda al menù.');
  if (groups.length > 12) throw new Error('Il menù può avere fino a 12 sezioni.');
  if (groups.some(group => group.options.some(option => !Number.isSafeInteger(option.priceCents) || option.priceCents < (group.id === 'size' ? -5000 : 0) || option.priceCents > 5000))) throw new Error('Controlla i supplementi: usa importi da 0 € a 50 €.');
  const issue = optionConfigurationIssue(groups, draft.priceCents);
  if (issue) throw new Error(issue);
  const description = `${product.name}${draft.sides.length ? ', contorno' : ''}${draft.drinks.length ? ' e bevanda' : ''}.`.slice(0, 350);
  return { ...structuredClone(settings.products[source!.id]), enabled: true, name: draft.name.trim(), priceCents: draft.priceCents, description, ingredients: `${product.ingredients} ${draft.sides.length ? 'Con contorno a scelta. ' : ''}${draft.drinks.length ? 'Con bevanda a scelta.' : ''}`.slice(0, 600), allergensConfirmed: false, optionGroups: groups, menuPhoto: { ...draft.menuPhoto } };
}

export function addMeal(settings: Settings, id: string, meal: ProductOverride): Settings {
  if (!/^custom-[a-f0-9-]{36}$/.test(id) || settings.products[id]) throw new Error('Identificatore del menù non valido.');
  if (settings.customProducts.length >= 100) throw new Error('Puoi creare fino a 100 prodotti personalizzati.');
  return { ...settings, enabledCategories: [...new Set([...settings.enabledCategories, 'menus'])], customProducts: [...settings.customProducts, { id, categoryId: 'menus' }], products: { ...settings.products, [id]: structuredClone(meal) } };
}

/** The card's composition never changes the recipe, defaults, or the customer's selections. */
export function menuPhotoSelections(product: Pick<ProductOverride, 'menuPhoto' | 'optionGroups'>, selections = initialSelections(product.optionGroups)) {
  if (!product.menuPhoto) return selections;
  const result = { ...selections };
  for (const kind of ['side', 'drink'] as const) {
    const id = product.menuPhoto[kind];
    const group = product.optionGroups.find(group => group.id === kind && group.enabled !== false);
    result[kind] = id && group?.options.some(option => option.id === id && option.enabled !== false) ? [id] : [];
  }
  return result;
}
