import type { AllergenId, OptionGroup, Product } from './catalog';

// Modello di partenza di una kebabberia, non il menu né i prezzi di un locale preciso.
// Il gestore rinomina, spegne e corregge ogni scheda.

const meat: OptionGroup = { id: 'meat', name: 'Scegli la carne', min: 1, max: 1, defaults: ['mixed'], options: [
  { id: 'chicken', name: 'Pollo', priceCents: 0, allergens: [], icon: 'chicken' },
  { id: 'veal', name: 'Vitello', priceCents: 0, allergens: [], icon: 'veal' },
  { id: 'mixed', name: 'Misto', priceCents: 0, allergens: [], icon: 'mixed' },
] };
const vegetables: OptionGroup = { id: 'vegetables', name: 'Le tue verdure', min: 0, max: 5, defaults: ['lettuce', 'tomato', 'onion'], options: [
  { id: 'lettuce', name: 'Insalata', priceCents: 0, allergens: [], icon: 'lettuce' },
  { id: 'tomato', name: 'Pomodoro', priceCents: 0, allergens: [], icon: 'tomato' },
  { id: 'onion', name: 'Cipolla', priceCents: 0, allergens: [], icon: 'onion' },
  { id: 'cabbage', name: 'Cavolo rosso', priceCents: 0, allergens: [], icon: 'lettuce' },
  { id: 'cucumber', name: 'Cetriolo', priceCents: 0, allergens: [], icon: 'cucumber' },
] };
const grilledVegetables: OptionGroup = { id: 'vegetables', name: 'Verdure grigliate', min: 0, max: 3, defaults: ['zucchini', 'eggplant', 'pepper'], options: [
  { id: 'zucchini', name: 'Zucchine', priceCents: 0, allergens: [], icon: 'lettuce' },
  { id: 'eggplant', name: 'Melanzane', priceCents: 0, allergens: [], icon: 'lettuce' },
  { id: 'pepper', name: 'Peperoni', priceCents: 0, allergens: [], icon: 'pepper' },
] };
const sauces: OptionGroup = { id: 'sauces', name: 'Le salse', min: 0, max: 2, defaults: ['yogurt'], options: [
  { id: 'yogurt', name: 'Salsa yogurt', priceCents: 0, allergens: ['milk'], icon: 'yogurt' },
  { id: 'hot', name: 'Salsa piccante', priceCents: 0, allergens: [], icon: 'hot' },
  { id: 'mayo', name: 'Maionese', priceCents: 0, allergens: ['eggs'], icon: 'eggs' },
] };
const pizzaKebabVegetables: OptionGroup = { ...structuredClone(vegetables), name: 'Verdure fresche', defaults: [], max: 4, options: vegetables.options.filter(option => ['lettuce', 'tomato', 'onion', 'cabbage'].includes(option.id)) };
const plateVegetables: OptionGroup = { ...structuredClone(vegetables), name: 'Verdure del piatto', defaults: [] };
const pizzaKebabSauces: OptionGroup = { ...structuredClone(sauces), defaults: [], options: sauces.options.map(option => option.id === 'yogurt' ? { ...option, name: 'Salsa bianca' } : option) };
const extras: OptionGroup = { id: 'extras', name: 'Qualcosa in più?', min: 0, max: 3, defaults: [], options: [
  { id: 'cheese', name: 'Formaggio', priceCents: 50, allergens: ['milk'], icon: 'cheese' },
  { id: 'double-meat', name: 'Doppia carne', priceCents: 200, allergens: [], icon: 'mixed' },
  { id: 'fries-inside', name: 'Patatine dentro', priceCents: 100, allergens: [], icon: 'fries' },
] };
const pizzaExtras: OptionGroup = { id: 'extras', name: 'Aggiungi un extra', min: 0, max: 3, defaults: [], options: [
  { id: 'mozzarella', name: 'Mozzarella extra', priceCents: 100, allergens: ['milk'], icon: 'cheese' },
  { id: 'olives', name: 'Olive', priceCents: 100, allergens: [], icon: 'olives' },
  { id: 'fries', name: 'Patatine', priceCents: 150, allergens: [], icon: 'fries' },
] };
const side: OptionGroup = { id: 'side', name: 'Patatine', min: 0, max: 1, defaults: [], options: [
  { id: 'fries-small', name: 'Piccole in scatola', priceCents: 300, allergens: [], icon: 'fries' },
  { id: 'fries-small-plastic', name: 'Piccole in plastica', priceCents: 300, allergens: [], icon: 'fries' },
  { id: 'fries-medium', name: 'Medie in scatola', priceCents: 350, allergens: [], icon: 'fries' },
  { id: 'fries-medium-plastic', name: 'Medie in plastica', priceCents: 350, allergens: [], icon: 'fries' },
  { id: 'fries-large', name: 'Grandi in scatola', priceCents: 450, allergens: [], icon: 'fries' },
  { id: 'fries-large-plastic', name: 'Grandi in plastica', priceCents: 450, allergens: [], icon: 'fries' },
] };
const drink: OptionGroup = { id: 'drink', name: 'Da bere', min: 0, max: 1, defaults: [], options: [
  { id: 'cola-33', name: 'Coca-Cola · 33 cl', priceCents: 250, allergens: [], icon: 'cola' },
  { id: 'cola-50', name: 'Coca-Cola · 50 cl', priceCents: 300, allergens: [], icon: 'cola' },
  { id: 'cola-zero-33', name: 'Coca-Cola Zero · 33 cl', priceCents: 250, allergens: [], icon: 'cola' },
  { id: 'cola-zero-50', name: 'Coca-Cola Zero · 50 cl', priceCents: 300, allergens: [], icon: 'cola' },
  { id: 'fanta-33', name: 'Fanta · 33 cl', priceCents: 250, allergens: [], icon: 'cola' },
  { id: 'fanta-50', name: 'Fanta · 50 cl', priceCents: 300, allergens: [], icon: 'cola' },
  { id: 'sprite-33', name: 'Sprite · 33 cl', priceCents: 250, allergens: [], icon: 'cola' },
  { id: 'sprite-50', name: 'Sprite · 50 cl', priceCents: 300, allergens: [], icon: 'cola' },
  { id: 'pepsi-33', name: 'Pepsi · 33 cl', priceCents: 250, allergens: [], icon: 'cola' },
  { id: 'pepsi-50', name: 'Pepsi · 50 cl', priceCents: 300, allergens: [], icon: 'cola' },
  { id: 'estathe-lemon-33', name: 'Estathé Limone · 33 cl', priceCents: 250, allergens: [], icon: 'cola' },
  { id: 'estathe-lemon-50', name: 'Estathé Limone · 50 cl', priceCents: 300, allergens: [], icon: 'cola' },
  { id: 'estathe-peach-33', name: 'Estathé Pesca · 33 cl', priceCents: 250, allergens: [], icon: 'cola' },
  { id: 'estathe-peach-50', name: 'Estathé Pesca · 50 cl', priceCents: 300, allergens: [], icon: 'cola' },
  { id: 'orange-juice', name: 'Succo di Arancia · 20 cl', priceCents: 250, allergens: [], icon: 'cola' },
  { id: 'water', name: 'Acqua Naturale · 50 cl', priceCents: 100, allergens: [], icon: 'water' },
  { id: 'sparkling-water', name: 'Acqua Frizzante · 50 cl', priceCents: 100, allergens: [], icon: 'water' },
  { id: 'ayran', name: 'Ayran', priceCents: 250, allergens: ['milk'], icon: 'yogurt' },
  { id: 'moretti-33', name: 'Birra Moretti · 33 cl', priceCents: 300, allergens: ['gluten', 'sulphites'], icon: 'beer' },
  { id: 'moretti-66', name: 'Birra Moretti · 66 cl', priceCents: 450, allergens: ['gluten', 'sulphites'], icon: 'beer' },
  { id: 'heineken-33', name: 'Heineken · 33 cl', priceCents: 300, allergens: ['gluten', 'sulphites'], icon: 'beer' },
  { id: 'heineken-66', name: 'Heineken · 66 cl', priceCents: 450, allergens: ['gluten', 'sulphites'], icon: 'beer' },
  { id: 'peroni-33', name: 'Peroni · 33 cl', priceCents: 300, allergens: ['gluten', 'sulphites'], icon: 'beer' },
  { id: 'peroni-66', name: 'Peroni · 66 cl', priceCents: 450, allergens: ['gluten', 'sulphites'], icon: 'beer' },
  { id: 'becks-33', name: 'Beck\'s · 33 cl', priceCents: 300, allergens: ['gluten', 'sulphites'], icon: 'beer' },
  { id: 'corona-33', name: 'Corona · 33 cl', priceCents: 300, allergens: ['gluten', 'sulphites'], icon: 'beer' },
  { id: 'ceres-33', name: 'Ceres · 33 cl', priceCents: 300, allergens: ['gluten', 'sulphites'], icon: 'beer' },
  { id: 'tuborg-33', name: 'Tuborg · 33 cl', priceCents: 300, allergens: ['gluten', 'sulphites'], icon: 'beer' },
  { id: 'ichnusa-33', name: 'Ichnusa · 33 cl', priceCents: 300, allergens: ['gluten', 'sulphites'], icon: 'beer' },
] };
const drinkSize: OptionGroup = { id: 'size', name: 'Formato', min: 1, max: 1, defaults: ['can-33'], options: [
  { id: 'can-33', name: 'Lattina 33 cl', priceCents: 0, allergens: [] },
  { id: 'bottle-50', name: 'Bottiglia 50 cl', priceCents: 50, allergens: [] },
] };
const beerSize: OptionGroup = { id: 'size', name: 'Formato', min: 1, max: 1, defaults: ['bottle-33'], options: [
  { id: 'bottle-33', name: 'Bottiglia 33 cl', priceCents: 0, allergens: [] },
  { id: 'bottle-66', name: 'Bottiglia 66 cl', priceCents: 150, allergens: [] },
] };

const bread: OptionGroup = { id: 'size', name: 'Come lo vuoi', min: 1, max: 1, defaults: ['wrap'], options: [
  { id: 'wrap', name: 'Arrotolato', priceCents: 0, allergens: ['gluten'], icon: 'kebab' },
  { id: 'sandwich', name: 'Panino', priceCents: 0, allergens: ['gluten', 'sesame'], icon: 'kebab' },
] };

function fixed(id: string, groupName: string, optionId: string, optionName: string, icon: string, allergens: AllergenId[] = []): OptionGroup {
  return { id, name: groupName, min: 1, max: 1, defaults: [optionId], options: [{ id: optionId, name: optionName, priceCents: 0, allergens, icon }] };
}
function extrasWith(flags?: { mozzarella?: boolean; extraMeat?: boolean }): OptionGroup {
  const group = structuredClone(extras);
  if (flags?.mozzarella) {
    const cheese = group.options.find((option) => option.id === 'cheese')!;
    cheese.priceCents = 0;
    group.defaults = ['cheese'];
  }
  if (flags?.extraMeat) {
    const extra = group.options.find((option) => option.id === 'double-meat')!;
    extra.priceCents = 0;
    extra.name = 'Carne in più';
    group.defaults = [...group.defaults, 'double-meat'];
  }
  return group;
}
function includedFries(): OptionGroup {
  return { id: 'side', name: 'Patatine', min: 1, max: 1, defaults: ['fries-medium'], options: [
    { id: 'fries-medium', name: 'Patatine fritte', priceCents: 0, allergens: [], icon: 'fries' },
  ] };
}
function menuDrink(beerCents: number): OptionGroup {
  const group = structuredClone(drink);
  group.name = 'Bibita inclusa';
  group.min = 1;
  group.defaults = ['cola-33'];
  for (const option of group.options) {
    const beer = /moretti|heineken|peroni|becks|corona|ceres|tuborg|ichnusa/.test(option.id);
    if (beer && option.id.endsWith('-66')) option.priceCents = beerCents + 150;
    else if (beer) option.priceCents = beerCents;
    else if (option.id.endsWith('-50')) option.priceCents = 50;
    else option.priceCents = 0;
  }
  return group;
}

type Spec = {
  id: string; categoryId: string; name: string; ingredients: string; priceCents: number; photoId: string; allergens: AllergenId[];
  bread?: boolean; format?: OptionGroup; meat?: 'choice' | OptionGroup; vegetables?: OptionGroup | false; sauces?: boolean | OptionGroup;
  extras?: OptionGroup | false; menuBeer?: number; withMeal?: boolean;
};

function item(spec: Spec): Product {
  const groups: OptionGroup[] = [];
  if (spec.format) groups.push(structuredClone(spec.format));
  if (spec.bread) groups.push(structuredClone(bread));
  if (spec.meat === 'choice') groups.push(structuredClone(meat));
  else if (spec.meat) groups.push(structuredClone(spec.meat));
  if (spec.vegetables) groups.push(structuredClone(spec.vegetables));
  if (spec.sauces) groups.push(structuredClone(spec.sauces === true ? sauces : spec.sauces));
  if (spec.extras) groups.push(structuredClone(spec.extras));
  if (spec.menuBeer !== undefined) {
    groups.push(includedFries());
    groups.push(menuDrink(spec.menuBeer));
  } else if (spec.withMeal) {
    groups.push(structuredClone(side));
    groups.push(structuredClone(drink));
  }
  return { id: spec.id, categoryId: spec.categoryId, name: spec.name, ingredients: spec.ingredients, description: spec.ingredients, priceCents: spec.priceCents, photoId: spec.photoId, allergens: spec.allergens, optionGroups: groups };
}

const salad = 'insalata, pomodoro, cipolla e salse';
const house = (partial: Omit<Spec, 'categoryId' | 'vegetables' | 'sauces' | 'withMeal'> & { vegetables?: OptionGroup | false; sauces?: boolean; extras?: OptionGroup | false }): Spec => ({
  categoryId: 'kebab', vegetables: vegetables, sauces: true, withMeal: true, extras: extras, ...partial,
});

const pizzas: Array<[string, string, string, number, AllergenId[], string?]> = [
  ['pizza-chicken', 'Pizza di Pollo', 'Pomodoro, mozzarella e pollo.', 650, ['gluten', 'milk']],
  ['pizza-kebab', 'Pizza Kebap', 'Pomodoro, mozzarella e carne kebab.', 650, ['gluten', 'milk'], 'pizza-kebab'],
  ['pizza-margherita', 'Pizza Margherita', 'Pomodoro, mozzarella e basilico.', 650, ['gluten', 'milk'], 'pizza-margherita'],
  ['pizza-marinara', 'Pizza Marinara', 'Pomodoro, aglio, origano e olio.', 650, ['gluten'], 'pizza-marinara'],
  ['pizza-biancaneve', 'Pizza Biancaneve', 'Mozzarella, olio e origano.', 650, ['gluten', 'milk'], 'pizza-biancaneve'],
  ['pizza-funghi', 'Pizza Funghi', 'Pomodoro, mozzarella e funghi.', 650, ['gluten', 'milk'], 'pizza-funghi'],
  ['pizza-prosciutto', 'Pizza Prosciutto', 'Pomodoro, mozzarella e prosciutto cotto.', 650, ['gluten', 'milk'], 'pizza-prosciutto'],
  ['pizza-prosciutto-funghi', 'Pizza Prosciutto e Funghi', 'Pomodoro, mozzarella, prosciutto cotto e funghi.', 700, ['gluten', 'milk'], 'pizza-prosciutto-funghi'],
  ['pizza-diavola', 'Pizza Diavola', 'Pomodoro, mozzarella e salame piccante.', 650, ['gluten', 'milk'], 'pizza-diavola'],
  ['pizza-salsiccia', 'Pizza Salsiccia', 'Pomodoro, mozzarella e salsiccia.', 650, ['gluten', 'milk'], 'pizza-salsiccia'],
  ['pizza-salsiccia-friarielli', 'Pizza Salsiccia e Friarielli', 'Pomodoro, mozzarella, salsiccia e friarielli.', 750, ['gluten', 'milk'], 'pizza-salsiccia-friarielli'],
  ['pizza-wurstel', 'Pizza Würstel', 'Pomodoro, mozzarella e würstel.', 650, ['gluten', 'milk'], 'pizza-wurstel'],
  ['pizza-salame', 'Pizza Salame', 'Pomodoro, mozzarella e salame.', 650, ['gluten', 'milk']],
  ['pizza-four-seasons', 'Pizza 4 Stagioni', 'Pomodoro, mozzarella, prosciutto, funghi, carciofi e olive.', 750, ['gluten', 'milk'], 'pizza-four-seasons'],
  ['pizza-four-cheese', 'Pizza 4 Formaggi', 'Mozzarella e formaggi misti.', 750, ['gluten', 'milk'], 'pizza-four-cheese'],
  ['pizza-capricciosa', 'Pizza Capricciosa', 'Pomodoro, mozzarella, prosciutto, funghi e carciofi.', 800, ['gluten', 'milk'], 'pizza-capricciosa'],
  ['pizza-four-meats', 'Pizza 4 Salumi', 'Pomodoro, mozzarella e salumi misti.', 750, ['gluten', 'milk']],
  ['pizza-tedesca', 'Pizza Tedesca', 'Pomodoro, mozzarella, würstel e patatine.', 750, ['gluten', 'milk']],
  ['pizza-americana', 'Pizza Americana', 'Pomodoro, mozzarella, würstel e patatine.', 750, ['gluten', 'milk'], 'pizza-americana'],
  ['pizza-valdostana', 'Pizza Valdostana', 'Pomodoro, mozzarella, prosciutto cotto e fontina.', 750, ['gluten', 'milk'], 'pizza-valdostana'],
  ['pizza-bismarck', 'Pizza Bismarck', 'Pomodoro, mozzarella, prosciutto cotto e uovo.', 750, ['gluten', 'milk', 'eggs'], 'pizza-bismarck'],
  ['pizza-genovese', 'Pizza Genovese', 'Mozzarella, pesto e patate.', 750, ['gluten', 'milk']],
  ['pizza-napoletana', 'Pizza Napoletana', 'Pomodoro, mozzarella, acciughe e origano.', 650, ['gluten', 'milk', 'fish'], 'pizza-napoletana'],
  ['pizza-margherita-special', 'Pizza Margherita Speciale', 'Pomodoro, mozzarella, basilico e olio extravergine.', 750, ['gluten', 'milk']],
  ['pizza-seafood', 'Pizza Frutti di Mare', 'Pomodoro, mozzarella e frutti di mare.', 800, ['gluten', 'milk', 'fish', 'molluscs']],
  ['pizza-greca', 'Pizza Greca', 'Pomodoro, mozzarella, feta e olive.', 650, ['gluten', 'milk']],
  ['pizza-vegetariana', 'Pizza Vegetariana', 'Pomodoro, mozzarella e verdure grigliate.', 700, ['gluten', 'milk'], 'pizza-vegetariana'],
  ['pizza-tonno', 'Pizza Tonno', 'Pomodoro, mozzarella e tonno.', 650, ['gluten', 'milk', 'fish'], 'pizza-tonno'],
  ['pizza-tuna', 'Pizza Tonno e Cipolla', 'Pomodoro, mozzarella, tonno e cipolla.', 650, ['gluten', 'milk', 'fish'], 'pizza-tuna'],
  ['pizza-tonno-olive', 'Pizza Tonno e Olive', 'Pomodoro, mozzarella, tonno e olive.', 650, ['gluten', 'milk', 'fish'], 'pizza-tonno-olive'],
];

const pides: Array<[string, string, string, number, AllergenId[]]> = [
  ['lahmacun', 'Lahmacun', 'Carne macinata, pomodoro e prezzemolo.', 650, ['gluten']],
  ['pide-cheese', 'Pide al Formaggio', 'Impasto al forno con mozzarella.', 700, ['gluten', 'milk']],
  ['pide-kebab', 'Pide Kebap', 'Pomodoro, mozzarella e carne kebab.', 750, ['gluten', 'milk']],
  ['pide-funghi', 'Pide Funghi', 'Pomodoro, mozzarella e funghi.', 700, ['gluten', 'milk']],
  ['pide-sausage', 'Pide Salsiccia', 'Pomodoro, mozzarella e salsiccia.', 750, ['gluten', 'milk']],
  ['pide-wurstel', 'Pide Würstel', 'Pomodoro, mozzarella e würstel.', 700, ['gluten', 'milk']],
  ['pide-tuna', 'Pide Tonno e Cipolla', 'Pomodoro, mozzarella, tonno e cipolla.', 750, ['gluten', 'milk', 'fish']],
  ['pide-vegetarian', 'Pide Vegetariana', 'Pomodoro, mozzarella e verdure.', 750, ['gluten', 'milk']],
  ['pide-capricciosa', 'Pide Capricciosa', 'Pomodoro, mozzarella, prosciutto, funghi e carciofi.', 800, ['gluten', 'milk']],
  ['pide-four-cheese', 'Pide 4 Formaggi', 'Mozzarella e formaggi misti.', 800, ['gluten', 'milk']],
  ['pide-falafel', 'Pide Falafel', 'Falafel, insalata e salse.', 700, ['gluten']],
  ['pide-mixed', 'Pide Mista', 'Pomodoro, mozzarella, carne kebab e verdure.', 750, ['gluten', 'milk']],
  ['pide-salame', 'Pide Salame', 'Pomodoro, mozzarella e salame.', 700, ['gluten', 'milk']],
  ['pide-bismarck', 'Pide Bismarck', 'Pomodoro, mozzarella, prosciutto e uovo.', 800, ['gluten', 'milk', 'eggs']],
  ['pide-eggplant', 'Pide Melanzane', 'Pomodoro, mozzarella e melanzane.', 700, ['gluten', 'milk']],
];

function oven(categoryId: string, rows: Array<[string, string, string, number, AllergenId[], string?]>, photoId: string): Spec[] {
  return rows.map(([id, name, ingredients, priceCents, allergens, dedicatedPhoto]) => ({
    id, categoryId, name, ingredients, priceCents, photoId: dedicatedPhoto ?? photoId, allergens, extras: pizzaExtras, withMeal: true,
    ...(id === 'pizza-kebab' ? { vegetables: pizzaKebabVegetables, sauces: pizzaKebabSauces } : {}),
  }));
}

export function buildMenuLibrary(): { products: Product[]; starterIds: string[] } {
  const sandwiches: Spec[] = [
    house({ id: 'wrap-classic', name: 'Kebap', ingredients: `Carne kebab, ${salad}.`, priceCents: 500, photoId: 'kebab-wrap', allergens: ['gluten'], bread: true, meat: 'choice' }),
    house({ id: 'kebab-mozzarella', name: 'Kebap Mozzarella', ingredients: `Carne kebab, mozzarella, ${salad}.`, priceCents: 600, photoId: 'kebab-wrap', allergens: ['gluten', 'milk'], bread: true, meat: 'choice', extras: extrasWith({ mozzarella: true }) }),
    house({ id: 'kebab-max', name: 'Kebap Max', ingredients: `Carne kebab in più, ${salad}.`, priceCents: 700, photoId: 'kebab-wrap', allergens: ['gluten'], bread: true, meat: 'choice', extras: extrasWith({ extraMeat: true }) }),
    house({ id: 'kebab-mixed', name: 'Kebap Misto', ingredients: `Carne kebab, falafel, ${salad}.`, priceCents: 600, photoId: 'kebab-wrap', allergens: ['gluten'], bread: true, meat: fixed('meat', 'Ripieno', 'kebab-falafel', 'Kebap e falafel', 'kebab') }),
    house({ id: 'sandwich-veal', name: 'Panino Vitello', ingredients: `Spiedini di vitello, ${salad}.`, priceCents: 600, photoId: 'kebab-sandwich', allergens: ['gluten', 'sesame'], meat: fixed('meat', 'Carne', 'veal-skewer', 'Spiedini di vitello', 'veal') }),
    house({ id: 'cheeseburger', name: 'Cheeseburger', ingredients: `Hamburger, formaggio, ${salad}.`, priceCents: 500, photoId: 'burger', allergens: ['gluten', 'sesame', 'milk'], meat: fixed('meat', 'Carne', 'patty', 'Hamburger', 'mixed'), extras: extrasWith({ mozzarella: true }) }),
    house({ id: 'falafel-wrap', name: 'Falafel', ingredients: `Falafel, ${salad}.`, priceCents: 500, photoId: 'falafel-wrap', allergens: ['gluten'], bread: true, meat: fixed('meat', 'Ripieno', 'falafel', 'Falafel', 'kebab') }),
    house({ id: 'sandwich-kofte', name: 'Panino Köfte', ingredients: `Köfte, ${salad}.`, priceCents: 600, photoId: 'kebab-sandwich', allergens: ['gluten', 'sesame'], meat: fixed('meat', 'Carne', 'kofte', 'Köfte', 'mixed') }),
    house({ id: 'sandwich-chicken', name: 'Panino Pollo', ingredients: `Spiedini di pollo, ${salad}.`, priceCents: 600, photoId: 'kebab-sandwich', allergens: ['gluten', 'sesame'], meat: fixed('meat', 'Carne', 'chicken-skewer', 'Spiedini di pollo', 'chicken') }),
    house({ id: 'sandwich-lamb', name: 'Panino Agnello', ingredients: `Spiedini di agnello, ${salad}.`, priceCents: 600, photoId: 'kebab-sandwich', allergens: ['gluten', 'sesame'], meat: fixed('meat', 'Carne', 'lamb-skewer', 'Spiedini di agnello', 'veal') }),
    house({ id: 'wurstel', name: 'Würstel', ingredients: `Würstel, ${salad}.`, priceCents: 500, photoId: 'kebab-wrap', allergens: ['gluten'], bread: true, meat: fixed('meat', 'Ripieno', 'wurstel', 'Würstel', 'mixed') }),
    house({ id: 'sandwich-tuna', name: 'Panino Tonno', ingredients: `Tonno, ${salad}.`, priceCents: 500, photoId: 'kebab-sandwich', allergens: ['gluten', 'sesame', 'fish'], meat: fixed('meat', 'Ripieno', 'tuna', 'Tonno', 'mixed', ['fish']) }),
    house({ id: 'sandwich-cutlet', name: 'Panino Cotoletta', ingredients: `Cotoletta, ${salad}.`, priceCents: 500, photoId: 'kebab-sandwich', allergens: ['gluten', 'sesame', 'eggs'], meat: fixed('meat', 'Ripieno', 'cutlet', 'Cotoletta', 'chicken', ['gluten', 'eggs']) }),
    house({ id: 'hamburger', name: 'Hamburger', ingredients: `Hamburger, ${salad}.`, priceCents: 500, photoId: 'burger', allergens: ['gluten', 'sesame'], meat: fixed('meat', 'Carne', 'patty', 'Hamburger', 'mixed') }),
    house({ id: 'sandwich-vegetarian', name: 'Panino Vegetariano', ingredients: 'Zucchine, melanzane e peperoni grigliati, con salse.', priceCents: 600, photoId: 'kebab-sandwich', allergens: ['gluten', 'sesame'], vegetables: grilledVegetables, extras: false }),
  ];
  const menus: Spec[] = ([
    ['wrap-classic', 'kebab-menu', 'Menù Kebap', 800, 'menu-wrap', 100],
    ['kebab-mozzarella', 'menu-mozzarella', 'Menù Kebap Mozzarella', 900, 'menu-wrap', 100],
    ['cheeseburger', 'menu-cheeseburger', 'Menù Cheeseburger', 800, 'burger', 100],
    ['falafel-wrap', 'menu-falafel', 'Menù Falafel', 800, 'falafel-wrap', 100],
    ['hamburger', 'menu-hamburger', 'Menù Hamburger', 800, 'burger', 100],
    ['wurstel', 'menu-wurstel', 'Menù Würstel', 800, 'menu-wrap', 100],
    ['sandwich-tuna', 'menu-tuna', 'Menù Panino Tonno', 800, 'menu-sandwich', 100],
    ['sandwich-cutlet', 'menu-cutlet', 'Menù Panino Cotoletta', 800, 'menu-sandwich', 100],
  ] as Array<[string, string, string, number, string, number]>).map(([sourceId, id, name, priceCents, photoId, beer]) => {
    const source = sandwiches.find((spec) => spec.id === sourceId)!;
    return { ...source, id, categoryId: 'menus', name, priceCents: priceCents as number, photoId, menuBeer: beer as number, withMeal: false, ingredients: `${source.ingredients} Con patatine fritte e bibita da 33 cl.` };
  });
  const pizzaMenus: Spec[] = [
    { id: 'menu-pizza-margherita', categoryId: 'menus', name: 'Menù Pizza Margherita', ingredients: 'Pizza margherita, patatine fritte e lattina da 33 cl. Con la birra, 10 €.', priceCents: 800, photoId: 'pizza-margherita', allergens: ['gluten', 'milk'], menuBeer: 200 },
    { id: 'menu-pizza-kebab', categoryId: 'menus', name: 'Menù Pizza Kebap', ingredients: 'Pizza kebap, patatine fritte e lattina da 33 cl.', priceCents: 1200, photoId: 'pizza-kebab', allergens: ['gluten', 'milk'], vegetables: pizzaKebabVegetables, sauces: pizzaKebabSauces, menuBeer: 200 },
  ];
  const grill: Spec[] = ([
    ['grill-mixed', 'Grigliata Mista', 'Selezione di carni alla griglia.', 1400],
    ['grill-chicken-breast', 'Petto di Pollo', 'Petto di pollo alla griglia.', 1200],
    ['grill-chicken-legs', 'Cosce di Pollo', 'Cosce di pollo alla griglia.', 1200],
    ['grill-royal', 'Grigliata Royal', 'Grigliata abbondante della casa.', 1800],
    ['adana', 'Adana', 'Carne speziata alla griglia.', 1200],
    ['grill-chicken-skewers', 'Spiedini di Pollo', 'Spiedini di pollo alla griglia.', 1200],
    ['grill-steak', 'Bistecca', 'Bistecca alla griglia.', 1400],
    ['balkan-kebab', 'Balkan Kebap', 'Kebap al piatto con contorno.', 1200],
    ['grill-wings', 'Alette di Pollo', 'Alette di pollo alla griglia.', 1000],
    ['grill-lamb-skewers', 'Spiedini di Agnello', 'Spiedini di agnello alla griglia.', 1200],
    ['grill-lamb-chops', 'Costolette di Agnello', 'Costolette di agnello alla griglia.', 1400],
  ] as Array<[string, string, string, number]>).map(([id, name, ingredients, priceCents]) => ({ id, categoryId: 'plates', name, ingredients, priceCents, photoId: 'kebab-plate-grill', allergens: [] as AllergenId[], vegetables: plateVegetables, sauces: true }));
  const tacos: Spec[] = [
    ['tacos-kebab', 'Tacos Kebap', 'Tacos con carne kebab, patatine e bibita.'],
    ['tacos-falafel', 'Tacos Falafel', 'Tacos con falafel, patatine e bibita.'],
    ['tacos-kofte', 'Tacos Köfte', 'Tacos con köfte, patatine e bibita.'],
    ['tacos-chicken', 'Tacos di Pollo', 'Tacos con pollo, patatine e bibita.'],
  ].map(([id, name, ingredients]) => ({ id, categoryId: 'tacos', name, ingredients, priceCents: 1000, photoId: 'kebab-wrap', allergens: ['gluten'] as AllergenId[], sauces: true, menuBeer: 100 }));
  const desserts: Spec[] = [
    { id: 'baklava', categoryId: 'desserts', name: 'Baklava', ingredients: 'Sfoglia, frutta a guscio e sciroppo.', priceCents: 350, photoId: 'baklava', allergens: ['gluten', 'nuts'] },
    { id: 'sobiyet', categoryId: 'desserts', name: 'Söbiyet', ingredients: 'Sfoglia, crema e pistacchio.', priceCents: 350, photoId: 'sobiyet', allergens: ['gluten', 'milk', 'nuts'] },
    { id: 'kunefe', categoryId: 'desserts', name: 'Künefe', ingredients: 'Pasta kataifi, formaggio e sciroppo.', priceCents: 350, photoId: 'kunefe', allergens: ['gluten', 'milk'] },
    { id: 'kadayif', categoryId: 'desserts', name: 'Kadayıf', ingredients: 'Pasta kataifi, frutta a guscio e sciroppo.', priceCents: 350, photoId: 'kadayif', allergens: ['gluten', 'nuts'] },
  ];
  const fries: Spec[] = [
    { id: 'fries-small', categoryId: 'fries', name: 'Patatine Piccole', ingredients: 'Porzione piccola in scatola.', priceCents: 300, photoId: 'fries-small', allergens: [] },
    { id: 'fries-medium', categoryId: 'fries', name: 'Patatine Medie', ingredients: 'Porzione media in scatola.', priceCents: 350, photoId: 'fries-medium', allergens: [] },
    { id: 'fries-large', categoryId: 'fries', name: 'Patatine Grandi', ingredients: 'Porzione grande in scatola.', priceCents: 450, photoId: 'fries-large', allergens: [] },
  ];
  const drinks: Spec[] = [
    drinkItem('water', 'Acqua Naturale', 'Bottiglia da 50 cl.', 100, []),
    drinkItem('sparkling-water', 'Acqua Frizzante', 'Bottiglia da 50 cl.', 100, []),
    drinkItem('cola', 'Coca-Cola', 'Lattina o bottiglia a scelta.', 250, [], drinkSize),
    drinkItem('cola-zero', 'Coca-Cola Zero', 'Lattina o bottiglia a scelta.', 250, [], drinkSize),
    drinkItem('fanta', 'Fanta', 'Lattina o bottiglia a scelta.', 250, [], drinkSize),
    drinkItem('sprite', 'Sprite', 'Lattina o bottiglia a scelta.', 250, [], drinkSize),
    drinkItem('pepsi', 'Pepsi', 'Lattina o bottiglia a scelta.', 250, [], drinkSize),
    drinkItem('estathe-lemon', 'Estathé Limone', 'Lattina o bottiglia a scelta.', 250, [], drinkSize),
    drinkItem('estathe-peach', 'Estathé Pesca', 'Lattina o bottiglia a scelta.', 250, [], drinkSize),
    drinkItem('orange-juice', 'Succo di Arancia', 'Bottiglietta da 20 cl.', 250, []),
    drinkItem('ayran', 'Ayran', 'Bevanda a base di yogurt.', 250, ['milk']),
    drinkItem('moretti', 'Birra Moretti', 'Bottiglia 33 cl o 66 cl.', 300, ['gluten', 'sulphites'], beerSize),
    drinkItem('heineken', 'Heineken', 'Bottiglia 33 cl o 66 cl.', 300, ['gluten', 'sulphites'], beerSize),
    drinkItem('peroni', 'Peroni', 'Bottiglia 33 cl o 66 cl.', 300, ['gluten', 'sulphites'], beerSize),
    drinkItem('becks', 'Beck\'s', 'Bottiglia da 33 cl.', 300, ['gluten', 'sulphites']),
    drinkItem('corona', 'Corona', 'Bottiglia da 33 cl.', 300, ['gluten', 'sulphites']),
    drinkItem('ceres', 'Ceres', 'Bottiglia da 33 cl.', 300, ['gluten', 'sulphites']),
    drinkItem('tuborg', 'Tuborg', 'Bottiglia da 33 cl.', 300, ['gluten', 'sulphites']),
    drinkItem('ichnusa', 'Ichnusa', 'Bottiglia da 33 cl.', 300, ['gluten', 'sulphites']),
  ];
  const starter = [...sandwiches, ...menus, ...pizzaMenus, ...oven('pizza', pizzas, 'pizza'), ...oven('calzone', pides, 'pide'), ...grill, ...tacos, ...desserts, ...fries, ...drinks].map(item);
  const optional = [
    item({ id: 'chicken-burger', categoryId: 'burger', name: 'Chicken Burger', ingredients: 'Pane, pollo croccante, insalata e maionese.', priceCents: 650, photoId: 'burger', allergens: ['gluten', 'eggs', 'sesame'], sauces: true }),
    item({ id: 'hot-dog', categoryId: 'burger', name: 'Hot Dog', ingredients: 'Panino caldo con würstel e salse.', priceCents: 450, photoId: 'hot-dog', allergens: ['gluten'], sauces: true }),
    item({ id: 'nuggets', categoryId: 'fries', name: 'Chicken Nuggets', ingredients: 'Sei bocconcini di pollo impanato.', priceCents: 500, photoId: 'nuggets', allergens: ['gluten', 'eggs'] }),
    item({ id: 'onion-rings', categoryId: 'fries', name: 'Anelli di Cipolla', ingredients: 'Anelli di cipolla in pastella.', priceCents: 400, photoId: 'fries', allergens: ['gluten'] }),
    item({ id: 'falafel-plate', categoryId: 'vegetarian', name: 'Piatto Falafel', ingredients: 'Falafel di ceci con verdure e salsa yogurt.', priceCents: 750, photoId: 'falafel-plate', allergens: ['milk'], sauces: true }),
    item({ id: 'salad-mixed', categoryId: 'salads', name: 'Insalata Mista', ingredients: 'Insalata, pomodoro, carote e cetrioli.', priceCents: 500, photoId: 'salad', allergens: [] }),
    item({ id: 'salad-greek', categoryId: 'salads', name: 'Insalata Greca', ingredients: 'Insalata, pomodoro, cetriolo, olive e feta.', priceCents: 650, photoId: 'salad', allergens: ['milk'] }),
    item({ id: 'farinata', categoryId: 'bakery', name: 'Farinata', ingredients: 'Farina di ceci, acqua, olio e sale.', priceCents: 350, photoId: 'farinata', allergens: [] }),
    item({ id: 'focaccia', categoryId: 'bakery', name: 'Focaccia', ingredients: 'Impasto al forno con olio, sale e rosmarino.', priceCents: 450, photoId: 'pizza', allergens: ['gluten'] }),
    item({ id: 'couscous', categoryId: 'specialties', name: 'Cous Cous', ingredients: 'Semola di grano e verdure di stagione.', priceCents: 850, photoId: 'kebab-plate-grill', allergens: ['gluten'] }),
    item({ id: 'calzone-classic', categoryId: 'specialties', name: 'Calzone Classico', ingredients: 'Pasta ripiena di pomodoro, mozzarella e prosciutto.', priceCents: 750, photoId: 'calzone', allergens: ['gluten', 'milk'] }),
  ];
  return { products: [...starter, ...optional], starterIds: starter.map((product) => product.id) };
}

function drinkItem(id: string, name: string, ingredients: string, priceCents: number, allergens: AllergenId[], size?: OptionGroup): Spec {
  const photoId = id === 'water' ? 'natural-water' : id;
  return { id, categoryId: 'drinks', name, ingredients, priceCents, photoId, allergens, ...(size ? { format: size } : {}) };
}
