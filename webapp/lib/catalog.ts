import { buildMenuLibrary } from './menu-library.ts';
import { resolveFriesGroup, resolveFriesPhoto } from './menu-editing.ts';
import type { FriesPackaging } from './menu-editing.ts';
export const allergens = [
  ['gluten', 'Cereali con glutine'], ['crustaceans', 'Crostacei'], ['eggs', 'Uova'],
  ['fish', 'Pesce'], ['peanuts', 'Arachidi'], ['soy', 'Soia'], ['milk', 'Latte'],
  ['nuts', 'Frutta a guscio'], ['celery', 'Sedano'], ['mustard', 'Senape'],
  ['sesame', 'Sesamo'], ['sulphites', 'Anidride solforosa e solfiti'], ['lupin', 'Lupini'], ['molluscs', 'Molluschi'],
] as const;
export type AllergenId = typeof allergens[number][0];
export type Category = { id: string; name: string; question: string; icon: string; description: string };
export const categories: Category[] = [
  { id: 'kebab', name: 'Panini e arrotolati', question: 'Vendi panini e arrotolati?', icon: 'wrap', description: 'Kebap, piadina, panini e falafel' },
  { id: 'menus', name: 'Menù', question: 'Vendi i menù completi?', icon: 'fries', description: 'Panino o pizza, patatine e bibita' },
  { id: 'pizza', name: 'Pizze', question: 'Vendi pizze?', icon: 'pizza', description: 'Classiche, speciali e pizza kebap' },
  { id: 'calzone', name: 'Pide e lahmacun', question: 'Vendi pide o lahmacun?', icon: 'sandwich', description: 'Pide al forno e lahmacun' },
  { id: 'plates', name: 'Piatti alla griglia', question: 'Vendi i piatti alla griglia?', icon: 'plate', description: 'Spiedini, grigliate e piatti' },
  { id: 'tacos', name: 'Tacos', question: 'Vendi tacos?', icon: 'wrap', description: 'Tacos con patatine e bibita' },
  { id: 'fries', name: 'Fritti', question: 'Vendi patatine e fritti?', icon: 'fries', description: 'Patatine e altri fritti' },
  { id: 'desserts', name: 'Dolci', question: 'Vendi dolci?', icon: 'cake', description: 'Baklava e altre specialità' },
  { id: 'drinks', name: 'Bevande', question: 'Vendi bevande?', icon: 'drink', description: 'Bibite, tè, succhi, birre e ayran' },
  { id: 'burger', name: 'Altri panini', question: 'Hai altri panini?', icon: 'burger', description: 'Voci extra, oltre il menu di partenza' },
  { id: 'vegetarian', name: 'Piatti vegetariani', question: 'Vendi altri piatti vegetariani?', icon: 'leaf', description: 'Piatti senza carne, oltre il falafel' },
  { id: 'salads', name: 'Insalate', question: 'Vendi insalate?', icon: 'salad', description: 'Fresche, miste e personalizzabili' },
  { id: 'bakery', name: 'Farinate e focacce', question: 'Vendi farinate o focacce?', icon: 'pizza', description: 'Farinata, focacce e pane al forno' },
  { id: 'specialties', name: 'Specialità del locale', question: 'Hai altre specialità?', icon: 'plate', description: 'Calzone, cous cous e ricette tue' },
];
export type Option = { id: string; name: string; priceCents: number; allergens: AllergenId[]; enabled?: boolean; icon?: string };
export type OptionGroup = { id: string; name: string; min: number; max: number; defaults: string[]; options: Option[]; enabled?: boolean };
export type Product = {
  id: string; categoryId: string; name: string; description: string; priceCents: number;
  photoId: string; allergens: AllergenId[]; ingredients: string; optionGroups: OptionGroup[];
};
const menuLibrary = buildMenuLibrary();
export const products = menuLibrary.products;
const starterIds = new Set(menuLibrary.starterIds);
export type ProductOverride = { enabled: boolean; name: string; description: string; ingredients: string; priceCents: number; photoId: string; allergens: AllergenId[]; mayContain: AllergenId[]; allergensConfirmed: boolean; optionGroups: OptionGroup[] };
export type Settings = { catalogVersion?: number; friesPackaging?: FriesPackaging; name: string; tagline: string; acceptingOrders: boolean; preparationMinutes: number; enabledCategories: string[]; products: Record<string, ProductOverride>; customProducts: { id: string; categoryId: string }[] };
const starterCategories = ['kebab', 'menus', 'pizza', 'calzone', 'plates', 'tacos', 'fries', 'desserts', 'drinks'];
export function defaultSettings(): Settings {
  return { catalogVersion: 12, friesPackaging: 'both', name: 'Istanbul Kebab', tagline: 'Il tuo kebab di quartiere, a Torino.', acceptingOrders: true, preparationMinutes: 15, customProducts: [],
    enabledCategories: starterCategories,
    products: Object.fromEntries(products.map((p) => [p.id, { enabled: starterIds.has(p.id), name: p.name, description: p.description, ingredients: p.ingredients, priceCents: p.priceCents, photoId: p.photoId, allergens: [...p.allergens], mayContain: [], allergensConfirmed: false, optionGroups: structuredClone(p.optionGroups) }])) };
}
export function configuredProduct(settings: Settings, id: string) {
  const base = catalogProducts(settings).find((p) => p.id === id);
  if (!base) return null;
  const override = settings.products[id];
  const photoId = resolveFriesPhoto(override?.photoId ?? base.photoId, settings.friesPackaging);
  const packagingCopy = (text: string) => photoId !== (override?.photoId ?? base.photoId) ? text.replace(/in (scatola|plastica)/gi, settings.friesPackaging === 'plastic' ? 'in plastica' : 'in scatola') : text;
  return { ...base, ...override, photoId, description: packagingCopy(override?.description ?? base.description), ingredients: packagingCopy(override?.ingredients ?? base.ingredients), optionGroups: (override?.optionGroups ?? base.optionGroups).map(group => resolveFriesGroup(group, settings.friesPackaging)).filter((group) => group.enabled !== false && group.options.some((option) => option.enabled !== false)), available: Boolean(override?.enabled && settings.enabledCategories.includes(base.categoryId)) };
}
// Nome e prezzo del modello precedente. Se il gestore non li ha toccati, la versione 5
// adotta il menu classico. Una scheda già rinominata o rincarata resta com'è.
const previousTemplate: Record<string, { name: string; priceCents: number }> = {
  'wrap-classic': { name: 'Kebab Classico', priceCents: 600 },
  'kebab-menu': { name: 'Menu Arrotolato', priceCents: 950 },
  'pizza-margherita': { name: 'Pizza Margherita', priceCents: 600 },
  'pizza-kebab': { name: 'Pizza Kebab', priceCents: 900 },
  'pizza-marinara': { name: 'Pizza Marinara', priceCents: 500 },
  'pizza-four-cheese': { name: 'Pizza Quattro Formaggi', priceCents: 800 },
  'pizza-tuna': { name: 'Pizza Tonno e Cipolla', priceCents: 800 },
  'fries-small': { name: 'Patatine Fritte', priceCents: 300 },
  'falafel-wrap': { name: 'Piadina Falafel', priceCents: 600 },
  'pide-cheese': { name: 'Pide al Formaggio', priceCents: 700 },
  'baklava': { name: 'Baklava', priceCents: 400 },
  'water': { name: 'Acqua Naturale', priceCents: 150 },
  'sparkling-water': { name: 'Acqua Frizzante', priceCents: 150 },
  'moretti': { name: 'Birra Moretti', priceCents: 350 },
  'heineken': { name: 'Heineken', priceCents: 350 },
  'peroni': { name: 'Peroni', priceCents: 350 },
  'becks': { name: 'Beck\'s', priceCents: 350 },
  'corona': { name: 'Corona', priceCents: 400 },
  'ceres': { name: 'Ceres', priceCents: 400 },
  'tuborg': { name: 'Tuborg', priceCents: 350 },
  'ichnusa': { name: 'Ichnusa', priceCents: 350 },
  'adana': { name: 'Adana Kebab', priceCents: 1200 },
  'tacos-chicken': { name: 'Tacos Pollo', priceCents: 800 },
};
// Version 2+ keeps the merchant's groups. Version 3 refreshes only drinks.
// Version 4 replaces illustrative photos. Version 5 installs the classic shop menu
// on products that still match the previous template. Versions 6–8 assign dedicated
// product photos where the scheda still used a generic category image.
// Version 9 assigns drink and fries photos already in public/food (succo, bibite, porzioni).
// Version 10 uses natural-water and sparkling-water cutouts instead of the generic water photo.
// Version 11 assigns dedicated dessert photos (baklava, söbiyet, künefe, kadayıf).
// Version 12 clarifies panino vs piatto names (Panino Falafel, Kebap Misto).
const genericPhotos = new Set(['pizza', 'falafel', 'kebab-plate']);
const placeholderDrinkFriesPhotos = new Set(['cola', 'fries', 'water']);
const v12NameRefresh: Record<string, string[]> = {
  'falafel-wrap': ['Falafel', 'Piadina Falafel'],
  'kebab-mixed': ['Misto'],
};
export function mergeStoredSettings(stored: Settings): Settings {
  const defaults = defaultSettings();
  const version = stored.catalogVersion ?? 1;
  const merged = { ...defaults.products, ...stored.products };
  for (const [id, template] of Object.entries(defaults.products)) {
    const existing = stored.products[id];
    if (!existing) continue;
    const groups = existing.optionGroups ?? template.optionGroups;
    let optionGroups = version < 2
      ? [...template.optionGroups.map((group) => groups.find((item) => item.id === group.id) ?? group), ...groups.filter((group) => !template.optionGroups.some((item) => item.id === group.id))]
      : groups;
    if (version < 3) {
      const drinkTemplate = template.optionGroups.find((group) => group.id === 'drink');
      optionGroups = drinkTemplate
        ? [...optionGroups.filter((group) => group.id !== 'drink'), structuredClone(drinkTemplate)]
        : optionGroups;
    }
    const refreshPhoto = version < 4 && (id.startsWith('kebab-') || id.startsWith('wrap-') || id === 'menu-panino' || id === 'orange-juice');
    const refreshDedicated = version < 8 && !existing.photoId.startsWith('upload-') && genericPhotos.has(existing.photoId) && template.photoId !== existing.photoId;
    const base = products.find((product) => product.id === id);
    const refreshDrinkFries = version < 9 && !existing.photoId.startsWith('upload-')
      && placeholderDrinkFriesPhotos.has(existing.photoId) && template.photoId !== existing.photoId
      && (base?.categoryId === 'drinks' || base?.categoryId === 'fries');
    const refreshWaterPhotos = version < 10 && !existing.photoId.startsWith('upload-')
      && (id === 'water' || id === 'sparkling-water') && existing.photoId === 'water';
    const refreshDessertPhotos = version < 11 && !existing.photoId.startsWith('upload-')
      && base?.categoryId === 'desserts' && existing.photoId === 'baklava' && template.photoId !== existing.photoId;
    const refreshMenu = version < 4 && (id === 'kebab-menu' || id === 'menu-panino');
    // v8: "Pizza Tonno" con cipolla resta solo se il gestore non l'ha già rinominata.
    const refreshTunaName = version < 8 && id === 'pizza-tuna' && existing.name === 'Pizza Tonno' && template.name !== existing.name;
    const refreshFriesCopy = version < 9 && id === 'fries-small' && existing.name === 'Patatine Fritte' && existing.photoId === 'fries';
    const refreshClearNames = version < 12 && (v12NameRefresh[id] ?? []).includes(existing.name) && template.name !== existing.name;
    merged[id] = {
      ...template, ...existing,
      photoId: refreshPhoto || refreshDedicated || refreshDrinkFries || refreshFriesCopy || refreshWaterPhotos || refreshDessertPhotos ? template.photoId : existing.photoId,
      ...(refreshMenu || refreshTunaName || refreshFriesCopy ? { name: template.name, description: template.description, ingredients: template.ingredients, priceCents: template.priceCents } : {}),
      ...(refreshClearNames ? { name: template.name } : {}),
      optionGroups: refreshMenu ? structuredClone(template.optionGroups) : optionGroups,
    };
    const previous = previousTemplate[id];
    if (version < 5 && previous && existing.name === previous.name && existing.priceCents === previous.priceCents) {
      merged[id] = { ...template, allergensConfirmed: existing.allergensConfirmed, mayContain: existing.mayContain ?? [] };
    }
  }
  if (version < 5) {
    for (const id of Object.keys(merged)) {
      if (!defaults.products[id] && !(stored.customProducts ?? []).some((item) => item.id === id)) delete merged[id];
    }
  }
  const oldCategories = ['kebab', 'pizza', 'fries', 'vegetarian', 'drinks'];
  const storedCategories = stored.enabledCategories ?? [];
  const stillOriginal = storedCategories.length === oldCategories.length && oldCategories.every((id) => storedCategories.includes(id));
  return { ...defaults, ...stored, catalogVersion: Math.max(version, 12), enabledCategories: version < 5 && stillOriginal ? defaults.enabledCategories : stored.enabledCategories, products: merged };
}
export function catalogProducts(settings: Settings): Product[] {
  return [...products, ...(settings.customProducts ?? []).map((item) => ({ id: item.id, categoryId: item.categoryId, name: 'Nuovo prodotto', description: '', ingredients: '', priceCents: 600, photoId: 'own-photo', allergens: [] as AllergenId[], optionGroups: [], ...(settings.products[item.id] as Partial<ProductOverride> | undefined) }))];
}
export const euro = (cents: number) => new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(cents / 100);
export const allergenName = (id: string) => allergens.find(([key]) => key === id)?.[1] ?? id;
