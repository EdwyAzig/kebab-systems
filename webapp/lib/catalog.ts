import { buildMenuLibrary } from './menu-library.ts';
export const allergens = [
  ['gluten', 'Cereali con glutine'], ['crustaceans', 'Crostacei'], ['eggs', 'Uova'],
  ['fish', 'Pesce'], ['peanuts', 'Arachidi'], ['soy', 'Soia'], ['milk', 'Latte'],
  ['nuts', 'Frutta a guscio'], ['celery', 'Sedano'], ['mustard', 'Senape'],
  ['sesame', 'Sesamo'], ['sulphites', 'Anidride solforosa e solfiti'], ['lupin', 'Lupini'], ['molluscs', 'Molluschi'],
] as const;
export type AllergenId = typeof allergens[number][0];
export type Category = { id: string; name: string; question: string; icon: string; description: string };
export const categories: Category[] = [
  { id: 'kebab', name: 'Kebab', question: 'Vendi kebab?', icon: 'wrap', description: 'Piadine, panini, box e menu completi' },
  { id: 'pizza', name: 'Pizze', question: 'Vendi pizze?', icon: 'pizza', description: 'Classiche, speciali e pizza kebab' },
  { id: 'calzone', name: 'Calzoni e pide', question: 'Vendi calzoni o pide?', icon: 'sandwich', description: 'Ripieni al forno e specialità turche' },
  { id: 'burger', name: 'Panini e burger', question: 'Vendi panini o burger?', icon: 'burger', description: 'Hamburger, chicken burger e hot dog' },
  { id: 'fries', name: 'Fritti', question: 'Vendi fritti?', icon: 'fries', description: 'Patatine, nuggets e anelli di cipolla' },
  { id: 'vegetarian', name: 'Falafel e vegetariano', question: 'Vendi falafel?', icon: 'leaf', description: 'Piadine e piatti senza carne' },
  { id: 'plates', name: 'Piatti e griglia', question: 'Vendi piatti e griglia?', icon: 'plate', description: 'Kebab al piatto, riso e spiedini' },
  { id: 'salads', name: 'Insalate', question: 'Vendi insalate?', icon: 'salad', description: 'Fresche, miste e personalizzabili' },
  { id: 'desserts', name: 'Dolci', question: 'Vendi dolci?', icon: 'cake', description: 'Baklava e altre specialità' },
  { id: 'drinks', name: 'Bevande', question: 'Vendi bevande?', icon: 'drink', description: 'Bibite, tè, succhi, birre e ayran' },
  { id: 'bakery', name: 'Farinate e focacce', question: 'Vendi farinate o focacce?', icon: 'pizza', description: 'Farinata, focacce e pane al forno' },
  { id: 'tacos', name: 'Tacos', question: 'Vendi tacos?', icon: 'wrap', description: 'Tacos con carne, patatine e salse' },
  { id: 'specialties', name: 'Specialità del locale', question: 'Hai altre specialità?', icon: 'plate', description: 'Griglia, cous cous e ricette del tuo locale' },
];
export type Option = { id: string; name: string; priceCents: number; allergens: AllergenId[]; enabled?: boolean; icon?: string };
export type OptionGroup = { id: string; name: string; min: number; max: number; defaults: string[]; options: Option[]; enabled?: boolean };
export type Product = {
  id: string; categoryId: string; name: string; description: string; priceCents: number;
  photoId: string; allergens: AllergenId[]; ingredients: string; optionGroups: OptionGroup[];
};
const meat: OptionGroup = { id: 'meat', name: 'Scegli la carne', min: 1, max: 1, defaults: ['chicken'], options: [
  { id: 'chicken', name: 'Pollo', priceCents: 0, allergens: [] },
  { id: 'veal', name: 'Vitello', priceCents: 0, allergens: [] },
  { id: 'mixed', name: 'Misto', priceCents: 0, allergens: [] },
] };
const vegetables: OptionGroup = { id: 'vegetables', name: 'Le tue verdure', min: 0, max: 5, defaults: ['lettuce', 'tomato', 'onion'], options: [
  { id: 'lettuce', name: 'Insalata', priceCents: 0, allergens: [] }, { id: 'tomato', name: 'Pomodoro', priceCents: 0, allergens: [] },
  { id: 'onion', name: 'Cipolla', priceCents: 0, allergens: [] }, { id: 'cabbage', name: 'Cavolo rosso', priceCents: 0, allergens: [] },
  { id: 'cucumber', name: 'Cetriolo', priceCents: 0, allergens: [] },
] };
const sauces: OptionGroup = { id: 'sauces', name: 'Aggiungi le salse', min: 0, max: 2, defaults: ['yogurt'], options: [
  { id: 'yogurt', name: 'Salsa yogurt', priceCents: 0, allergens: ['milk'] },
  { id: 'hot', name: 'Salsa piccante', priceCents: 0, allergens: [] },
  { id: 'mayo', name: 'Maionese', priceCents: 0, allergens: ['eggs'] },
] };
const extras: OptionGroup = { id: 'extras', name: 'Qualcosa in più?', min: 0, max: 3, defaults: [], options: [
  { id: 'cheese', name: 'Formaggio', priceCents: 50, allergens: ['milk'] },
  { id: 'double-meat', name: 'Doppia carne', priceCents: 200, allergens: [] },
  { id: 'fries-inside', name: 'Patatine dentro', priceCents: 100, allergens: [] },
] };
const pizzaExtras: OptionGroup = { id: 'extras', name: 'Aggiungi un extra', min: 0, max: 3, defaults: [], options: [
  { id: 'mozzarella', name: 'Mozzarella extra', priceCents: 100, allergens: ['milk'] },
  { id: 'olives', name: 'Olive', priceCents: 100, allergens: [] },
  { id: 'fries', name: 'Patatine', priceCents: 150, allergens: [] },
] };
function product(id: string, categoryId: string, name: string, description: string, priceCents: number, photoId: string, productAllergens: AllergenId[], optionGroups: OptionGroup[] = []): Product {
  return { id, categoryId, name, description, ingredients: description, priceCents, photoId, allergens: productAllergens, optionGroups };
}
const baseProducts: Product[] = [
  product('wrap-classic', 'kebab', 'Kebab Classico', 'Piadina, carne e verdure fresche. Il resto lo scegli tu.', 600, 'wrap', ['gluten'], [meat, vegetables, sauces, extras]),
  product('wrap-maxi', 'kebab', 'Kebab Maxi', 'La tua piadina preferita, con ancora più carne.', 850, 'wrap', ['gluten'], [meat, vegetables, sauces, extras]),
  product('kebab-sandwich', 'kebab', 'Panino Kebab', 'Pane, carne, verdure croccanti e salse a scelta.', 600, 'sandwich', ['gluten', 'sesame'], [meat, vegetables, sauces, extras]),
  product('kebab-box', 'kebab', 'Kebab Box', 'Carne, patatine e verdure in un pratico box.', 700, 'kebab-box', [], [meat, sauces]),
  product('kebab-menu', 'kebab', 'Menu Kebab', 'Kebab classico, patatine e una bibita in lattina.', 950, 'wrap', ['gluten'], [meat, vegetables, sauces]),
  product('pizza-margherita', 'pizza', 'Pizza Margherita', 'Pomodoro, mozzarella e basilico.', 600, 'pizza', ['gluten', 'milk'], [pizzaExtras]),
  product('pizza-kebab', 'pizza', 'Pizza Kebab', 'Pomodoro, mozzarella, carne kebab e verdure.', 900, 'pizza', ['gluten', 'milk'], [meat, sauces, pizzaExtras]),
  product('pizza-marinara', 'pizza', 'Pizza Marinara', 'Pomodoro, aglio, origano e olio extravergine.', 500, 'pizza', ['gluten'], [pizzaExtras]),
  product('pizza-diavola', 'pizza', 'Pizza Diavola', 'Pomodoro, mozzarella e salame piccante.', 750, 'pizza', ['gluten', 'milk'], [pizzaExtras]),
  product('pizza-four-cheese', 'pizza', 'Pizza Quattro Formaggi', 'Mozzarella, gorgonzola e formaggi misti.', 800, 'pizza', ['gluten', 'milk'], [pizzaExtras]),
  product('pizza-tuna', 'pizza', 'Pizza Tonno e Cipolla', 'Pomodoro, mozzarella, tonno e cipolla.', 800, 'pizza', ['gluten', 'milk', 'fish'], [pizzaExtras]),
  product('pizza-vegetarian', 'pizza', 'Pizza Vegetariana', 'Pomodoro, mozzarella e verdure grigliate.', 750, 'pizza', ['gluten', 'milk'], [pizzaExtras]),
  product('calzone-classic', 'calzone', 'Calzone Classico', 'Pasta ripiena di pomodoro, mozzarella e prosciutto.', 750, 'calzone', ['gluten', 'milk']),
  product('pide-cheese', 'calzone', 'Pide al Formaggio', 'Impasto al forno con formaggio.', 700, 'pide', ['gluten', 'milk']),
  product('burger-classic', 'burger', 'Hamburger Classico', 'Pane, hamburger, insalata, pomodoro e salse.', 650, 'burger', ['gluten', 'sesame'], [vegetables, sauces]),
  product('chicken-burger', 'burger', 'Chicken Burger', 'Pane, pollo croccante, insalata e maionese.', 650, 'burger', ['gluten', 'eggs', 'sesame']),
  product('hot-dog', 'burger', 'Hot Dog', 'Panino caldo con würstel e salse.', 450, 'hot-dog', ['gluten']),
  product('fries-small', 'fries', 'Patatine Fritte', 'Dorate e croccanti, preparate al momento.', 300, 'fries', []),
  product('fries-large', 'fries', 'Patatine Grandi', 'Una porzione da condividere. O anche no.', 450, 'fries', []),
  product('nuggets', 'fries', 'Chicken Nuggets', 'Sei bocconcini di pollo impanato.', 500, 'nuggets', ['gluten', 'eggs']),
  product('onion-rings', 'fries', 'Anelli di Cipolla', 'Anelli di cipolla in pastella croccante.', 400, 'onion-rings', ['gluten']),
  product('falafel-wrap', 'vegetarian', 'Piadina Falafel', 'Falafel di ceci, verdure e salse a scelta.', 600, 'falafel', ['gluten'], [vegetables, sauces]),
  product('falafel-plate', 'vegetarian', 'Piatto Falafel', 'Falafel di ceci con verdure e salsa yogurt.', 750, 'falafel', ['milk']),
  product('kebab-plate', 'plates', 'Kebab al Piatto', 'Carne kebab, insalata e patatine.', 1000, 'kebab-plate', [], [meat, vegetables, sauces]),
  product('rice-kebab', 'plates', 'Riso e Kebab', 'Riso, carne kebab e verdure fresche.', 1000, 'kebab-plate', [], [meat, sauces]),
  product('salad-mixed', 'salads', 'Insalata Mista', 'Insalata, pomodoro, carote e cetrioli.', 500, 'salad', []),
  product('salad-greek', 'salads', 'Insalata Greca', 'Insalata, pomodoro, cetriolo, olive e feta.', 650, 'salad', ['milk']),
  product('baklava', 'desserts', 'Baklava', 'Sfoglia croccante, frutta a guscio e sciroppo.', 400, 'baklava', ['gluten', 'milk', 'nuts']),
  product('water', 'drinks', 'Acqua Naturale', 'Bottiglia da 50 cl.', 150, 'water', []),
  product('cola', 'drinks', 'Coca-Cola', 'Lattina da 33 cl.', 250, 'cola', []),
  product('ayran', 'drinks', 'Ayran', 'Bevanda a base di yogurt.', 250, 'ayran', ['milk']),
  product('farinata', 'bakery', 'Farinata', 'Farina di ceci, acqua, olio e sale.', 350, 'farinata', []),
  product('focaccia', 'bakery', 'Focaccia', 'Impasto al forno con olio, sale e rosmarino.', 450, 'focaccia', ['gluten']),
  product('tacos-chicken', 'tacos', 'Tacos Pollo', 'Tortilla, pollo, patatine e salse.', 800, 'tacos', ['gluten'], [sauces]),
  product('adana', 'specialties', 'Adana Kebab', 'Carne speziata alla griglia con contorno.', 1200, 'adana', []),
  product('couscous', 'specialties', 'Cous Cous', 'Semola di grano e verdure di stagione.', 850, 'couscous', ['gluten']),
];
export const products = buildMenuLibrary(baseProducts);
export type ProductOverride = { enabled: boolean; name: string; description: string; ingredients: string; priceCents: number; photoId: string; allergens: AllergenId[]; mayContain: AllergenId[]; allergensConfirmed: boolean; optionGroups: OptionGroup[] };
export type Settings = { catalogVersion?: number; name: string; tagline: string; acceptingOrders: boolean; preparationMinutes: number; enabledCategories: string[]; products: Record<string, ProductOverride>; customProducts: { id: string; categoryId: string }[] };
const defaults = new Set(['wrap-classic', 'wrap-maxi', 'kebab-sandwich', 'kebab-menu', 'pizza-margherita', 'pizza-kebab', 'pizza-diavola', 'fries-small', 'fries-large', 'falafel-wrap', 'water', 'cola', 'ayran']);
export function defaultSettings(): Settings {
  return { catalogVersion: 3, name: 'Istanbul Kebab', tagline: 'Il tuo kebab di quartiere, a Torino.', acceptingOrders: true, preparationMinutes: 15, customProducts: [],
    enabledCategories: ['kebab', 'pizza', 'fries', 'vegetarian', 'drinks'],
    products: Object.fromEntries(products.map((p) => [p.id, { enabled: ['kebab', 'pizza', 'fries', 'vegetarian', 'drinks'].includes(p.categoryId), name: p.name, description: p.description, ingredients: p.ingredients, priceCents: p.priceCents, photoId: p.photoId, allergens: [...p.allergens], mayContain: [], allergensConfirmed: false, optionGroups: structuredClone(p.optionGroups) }])) };
}
export function configuredProduct(settings: Settings, id: string) {
  const base = catalogProducts(settings).find((p) => p.id === id);
  if (!base) return null;
  const override = settings.products[id];
  return { ...base, ...override, optionGroups: (override?.optionGroups ?? base.optionGroups).filter((group) => group.enabled !== false && group.options.some((option) => option.enabled !== false)), available: Boolean(override?.enabled && settings.enabledCategories.includes(base.categoryId)) };
}
// Legacy catalogues gain the old template additions once. Version 2+ preserves
// the merchant's exact group list; version 3 refreshes only the drink options.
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
    merged[id] = { ...template, ...existing, optionGroups };
  }
  return { ...defaults, ...stored, catalogVersion: Math.max(version, 3), products: merged };
}
export function catalogProducts(settings: Settings): Product[] {
  return [...products, ...(settings.customProducts ?? []).map((item) => ({ id: item.id, categoryId: item.categoryId, name: 'Nuovo prodotto', description: '', ingredients: '', priceCents: 600, photoId: 'own-photo', allergens: [] as AllergenId[], optionGroups: [], ...(settings.products[item.id] as Partial<ProductOverride> | undefined) }))];
}
export const euro = (cents: number) => new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(cents / 100);
export const allergenName = (id: string) => allergens.find(([key]) => key === id)?.[1] ?? id;
