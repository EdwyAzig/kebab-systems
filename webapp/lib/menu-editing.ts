import type { OptionGroup, ProductOverride, Settings } from './catalog.ts';
import { initialSelections } from './option-config.ts';

export type FriesPackaging = 'box' | 'plastic' | 'both';
export type MenuEdit = { friesPackaging: FriesPackaging; copies: Record<string, string[]>; copyPrices: boolean };
const fries = /^fries-(small|medium|large)(?:-(box|plastic))?$/;

/** La confezione appartiene al locale: anche preventivo e ordine usano questa risoluzione. */
export function resolveFriesGroup(group: OptionGroup, packaging: FriesPackaging = 'both'): OptionGroup {
  if (group.id !== 'side' || packaging === 'both') return group;
  const seen = new Set<string>();
  const options = group.options.flatMap(option => {
    const match = option.id.match(fries);
    if (!match) return [option];
    const size = match[1];
    if (seen.has(size)) return [];
    seen.add(size);
    const family = group.options.filter(item => item.id.match(fries)?.[1] === size);
    const preferred = family.find(item => (item.id.match(fries)?.[2] ?? 'box') === packaging) ?? option;
    const id = `fries-${size}${packaging === 'plastic' ? '-plastic' : ''}`;
    const name = preferred.name.replace(/in (scatola|plastica)/i, packaging === 'plastic' ? 'in plastica' : 'in scatola');
    return [{ ...preferred, id, name, enabled: family.some(item => item.enabled !== false) }];
  });
  const defaults = group.defaults.map(id => {
    const size = id.match(fries)?.[1];
    return size ? `fries-${size}${packaging === 'plastic' ? '-plastic' : ''}` : id;
  });
  const result = { ...group, options, defaults: [...new Set(defaults)] };
  return { ...result, defaults: initialSelections([result])[group.id] };
}

export function resolveFriesPhoto(photoId: string, packaging: FriesPackaging = 'both') {
  const match = photoId.match(fries);
  return match && packaging !== 'both' ? `fries-${match[1]}${packaging === 'plastic' ? '-plastic' : ''}` : photoId;
}

export function copyOptionGroup(source: OptionGroup, target: OptionGroup | undefined, copyPrices: boolean): OptionGroup {
  // Un contorno/bibita incluso conserva i propri supplementi, anche copiando da un prodotto a parte.
  const included = target && ['side', 'drink'].includes(target.id) && target.min > 0 && target.options.some(option => option.priceCents === 0);
  const options = source.options.map(option => {
    const existing = target?.options.find(item => item.id === option.id);
    return { ...structuredClone(option), priceCents: included ? (existing?.priceCents ?? 0) : !copyPrices && existing ? existing.priceCents : option.priceCents };
  });
  const group = { ...structuredClone(source), ...(target ? { name: target.name, min: target.min, max: target.max, defaults: target.defaults } : {}), options };
  group.defaults = initialSelections([group])[group.id];
  return group;
}

/** Aggiorna la bozza del menù in un solo passaggio; nessuna scrittura fino a Salva modifiche. */
export function applyMenuEdit(settings: Settings, id: string, value: ProductOverride, edit: MenuEdit): Settings {
  const products = { ...settings.products, [id]: value };
  for (const [groupId, destinations] of Object.entries(edit.copies)) {
    const source = value.optionGroups.find(group => group.id === groupId);
    if (!source) continue;
    for (const destination of new Set(destinations)) {
      if (destination === id || !products[destination]) continue;
      const target = products[destination];
      const existing = target.optionGroups.find(group => group.id === groupId);
      const copied = copyOptionGroup(source, existing, edit.copyPrices);
      products[destination] = { ...target, allergensConfirmed: false, optionGroups: existing ? target.optionGroups.map(group => group.id === groupId ? copied : group) : [...target.optionGroups, copied] };
    }
  }
  return { ...settings, friesPackaging: edit.friesPackaging, products };
}
