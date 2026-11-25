import type { OptionGroup } from './catalog.ts';

export const optionIcons = [
  ['kebab', 'Kebab'], ['pizza', 'Pizza'], ['chicken', 'Pollo'], ['veal', 'Vitello'], ['mixed', 'Carne'],
  ['lettuce', 'Insalata'], ['tomato', 'Pomodoro'], ['onion', 'Cipolla'], ['cucumber', 'Cetriolo'],
  ['carrot', 'Carota'], ['corn', 'Mais'], ['pepper', 'Peperone'], ['olives', 'Olive'], ['yogurt', 'Salsa'],
  ['hot', 'Piccante'], ['cheese', 'Formaggio'], ['eggs', 'Uovo'], ['hummus', 'Hummus'],
  ['fries', 'Patatine'], ['cola', 'Bibita'], ['beer', 'Birra'], ['water', 'Acqua'], ['plate', 'Piatto'],
] as const;

export const groupKinds = [
  ['size', 'Formati', 'kebab'], ['meat', 'Carne', 'mixed'], ['vegetables', 'Verdure', 'lettuce'],
  ['sauces', 'Salse', 'yogurt'], ['extras', 'Extra', 'cheese'], ['side', 'Contorno', 'fries'], ['drink', 'Bevanda', 'cola'],
] as const;
export type GroupKind = typeof groupKinds[number][0];
export const groupIcon = (id: string) => groupKinds.find(([kind]) => kind === id)?.[2] ?? 'plate';

export function isFixedGroup(group: OptionGroup) {
  return group.min === 1 && group.max === 1 && group.options.filter((option) => option.enabled !== false).length === 1;
}

export function groupChoiceHint(group: OptionGroup) {
  const maximum = Math.min(group.max, group.options.filter((option) => option.enabled !== false).length);
  return maximum === 1 ? (group.min > 0 ? 'Una scelta' : 'Facoltativo') : group.min > 0 ? `Da ${group.min} a ${maximum}` : `Fino a ${maximum}`;
}

export function initialSelections(groups: OptionGroup[], previous?: Record<string, string[]>): Record<string, string[]> {
  return Object.fromEntries(groups.map((group) => {
    const available = group.options.filter((option) => option.enabled !== false).map((option) => option.id);
    const chosen = [...new Set(previous?.[group.id] ?? group.defaults)].filter((id) => available.includes(id)).slice(0, group.max);
    for (const id of [...group.defaults, ...available]) {
      if (chosen.length >= group.min) break;
      if (available.includes(id) && !chosen.includes(id)) chosen.push(id);
    }
    return [group.id, chosen];
  }));
}

export function newOptionGroup(kind: GroupKind): OptionGroup {
  const single = ['size', 'meat', 'side', 'drink'].includes(kind);
  const required = ['size', 'meat'].includes(kind);
  const entry = groupKinds.find(([id]) => id === kind)!;
  const name = kind === 'size' ? 'Normale' : kind === 'meat' ? 'Carne kebab' : kind === 'vegetables' ? 'Cipolla rossa' : kind === 'extras' ? 'Formaggio' : kind === 'sauces' ? 'Salsa del locale' : kind === 'side' ? 'Patatine' : 'Bibita';
  return { id: kind, name: entry[1], enabled: true, min: required ? 1 : 0, max: single ? 1 : 10, defaults: required ? ['local-choice'] : [], options: [{ id: 'local-choice', name, priceCents: 0, allergens: [], icon: kind === 'vegetables' ? 'onion' : groupIcon(kind), enabled: true }] };
}

export function optionConfigurationIssue(groups: OptionGroup[], basePrice: number): string | null {
  let minimumPrice = basePrice;
  for (const group of groups) {
    if (!group.name.trim()) return 'Dai un nome a ogni sezione.';
    if (group.options.some((option) => !option.name.trim())) return `Completa i nomi in ${group.name}.`;
    if (group.options.some((option) => !Number.isSafeInteger(option.priceCents) || option.priceCents < (group.id === 'size' ? -5000 : 0) || option.priceCents > 5000)) return `Controlla i supplementi in ${group.name}.`;
    if (group.enabled === false) continue;
    const available = group.options.filter((option) => option.enabled !== false);
    if (!available.length || available.length < group.min) return `Aggiungi scelte in ${group.name} oppure disattiva la sezione.`;
    const prices = available.map((option) => option.priceCents).sort((a, b) => a - b);
    const count = Math.min(group.max, Math.max(group.min, prices.filter((price) => price < 0).length));
    minimumPrice += prices.slice(0, count).reduce((sum, price) => sum + price, 0);
  }
  return minimumPrice < 50 ? 'Ogni formato deve costare almeno 0,50 €.' : null;
}
