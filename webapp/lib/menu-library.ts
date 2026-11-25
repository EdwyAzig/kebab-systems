import type { AllergenId, OptionGroup, Product } from './catalog';

// Commercial templates, not claims about any restaurant's actual recipes or prices.
const size: OptionGroup = { id: 'size', name: 'Formato', min: 1, max: 1, defaults: ['medium'], options: [
  { id: 'small', name: 'Piccolo', priceCents: -100, allergens: [] },
  { id: 'medium', name: 'Medio', priceCents: 0, allergens: [] },
  { id: 'large', name: 'Grande', priceCents: 200, allergens: [] },
] };
const side: OptionGroup = { id: 'side', name: 'Patatine', min: 0, max: 1, defaults: [], options: [
  { id: 'fries-small', name: 'Piccole in scatola', priceCents: 300, allergens: [] },
  { id: 'fries-small-plastic', name: 'Piccole in plastica', priceCents: 300, allergens: [] },
  { id: 'fries-medium', name: 'Medie in scatola', priceCents: 375, allergens: [] },
  { id: 'fries-medium-plastic', name: 'Medie in plastica', priceCents: 375, allergens: [] },
  { id: 'fries-large', name: 'Grandi in scatola', priceCents: 450, allergens: [] },
  { id: 'fries-large-plastic', name: 'Grandi in plastica', priceCents: 450, allergens: [] },
] };
const softDrinkIds = [
  'cola-33', 'cola-50', 'cola-zero-33', 'cola-zero-50', 'fanta-33', 'fanta-50',
  'sprite-33', 'sprite-50', 'pepsi-33', 'pepsi-50', 'estathe-lemon-33', 'estathe-lemon-50',
  'estathe-peach-33', 'estathe-peach-50', 'orange-juice', 'water', 'sparkling-water', 'ayran',
];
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
  { id: 'water', name: 'Acqua Naturale · 50 cl', priceCents: 150, allergens: [], icon: 'water' },
  { id: 'sparkling-water', name: 'Acqua Frizzante · 50 cl', priceCents: 150, allergens: [], icon: 'water' },
  { id: 'ayran', name: 'Ayran', priceCents: 250, allergens: ['milk'], icon: 'yogurt' },
  { id: 'moretti-33', name: 'Birra Moretti · 33 cl', priceCents: 350, allergens: ['gluten', 'sulphites'], icon: 'beer' },
  { id: 'moretti-66', name: 'Birra Moretti · 66 cl', priceCents: 500, allergens: ['gluten', 'sulphites'], icon: 'beer' },
  { id: 'heineken-33', name: 'Heineken · 33 cl', priceCents: 350, allergens: ['gluten', 'sulphites'], icon: 'beer' },
  { id: 'heineken-66', name: 'Heineken · 66 cl', priceCents: 500, allergens: ['gluten', 'sulphites'], icon: 'beer' },
  { id: 'peroni-33', name: 'Peroni · 33 cl', priceCents: 350, allergens: ['gluten', 'sulphites'], icon: 'beer' },
  { id: 'peroni-66', name: 'Peroni · 66 cl', priceCents: 500, allergens: ['gluten', 'sulphites'], icon: 'beer' },
  { id: 'becks-33', name: 'Beck\'s · 33 cl', priceCents: 350, allergens: ['gluten', 'sulphites'], icon: 'beer' },
  { id: 'corona-33', name: 'Corona · 33 cl', priceCents: 400, allergens: ['gluten', 'sulphites'], icon: 'beer' },
  { id: 'ceres-33', name: 'Ceres · 33 cl', priceCents: 400, allergens: ['gluten', 'sulphites'], icon: 'beer' },
  { id: 'tuborg-33', name: 'Tuborg · 33 cl', priceCents: 350, allergens: ['gluten', 'sulphites'], icon: 'beer' },
  { id: 'ichnusa-33', name: 'Ichnusa · 33 cl', priceCents: 350, allergens: ['gluten', 'sulphites'], icon: 'beer' },
] };
const drinkSize: OptionGroup = { id: 'size', name: 'Formato', min: 1, max: 1, defaults: ['can-33'], options: [
  { id: 'can-33', name: 'Lattina 33 cl', priceCents: 0, allergens: [] },
  { id: 'bottle-50', name: 'Bottiglia 50 cl', priceCents: 50, allergens: [] },
] };
const beerSize: OptionGroup = { id: 'size', name: 'Formato', min: 1, max: 1, defaults: ['bottle-33'], options: [
  { id: 'bottle-33', name: 'Bottiglia 33 cl', priceCents: 0, allergens: [] },
  { id: 'bottle-66', name: 'Bottiglia 66 cl', priceCents: 150, allergens: [] },
] };
const profiles = [
  ['traditional', 'Tradizionale'], ['meat-only', 'Solo Carne'], ['hot', 'Piccante'],
  ['cheese', 'con Formaggio'], ['fries', 'con Patatine'], ['yogurt', 'allo Yogurt'],
  ['bbq', 'BBQ'], ['vegetables', 'Verdure'], ['mixed', 'Misto'], ['white', 'Salsa Bianca'],
  ['chicken', 'Pollo'], ['veal', 'Vitello'], ['double', 'Doppia Carne'], ['feta', 'con Feta'], ['hummus', 'con Hummus'],
] as const;
function simple(id: string, categoryId: string, name: string, ingredients: string, priceCents: number, photoId: string, allergens: AllergenId[]): Product {
  return { id, categoryId, name, ingredients, description: ingredients, priceCents, photoId, allergens, optionGroups: [] };
}
export function buildMenuLibrary(base: Product[]): Product[] {
  const source = base.find((p) => p.id === 'wrap-classic')!;
  const variants: Product[] = [];
  for (const [format, label, photoId] of [['piadina', 'Piadina', 'wrap'], ['panino', 'Panino', 'sandwich'], ['box', 'Box', 'kebab-box']]) {
    for (const [profile, name] of profiles) {
      const p: Product = { ...structuredClone(source), id: `kebab-${format}-${profile}`, name: `${label} ${name}`, photoId, priceCents: format === 'box' ? 700 : 600 };
      p.allergens = format === 'box' ? [] : format === 'panino' ? ['gluten', 'sesame'] : ['gluten'];
      const meat = p.optionGroups.find((g) => g.id === 'meat')!;
      const veg = p.optionGroups.find((g) => g.id === 'vegetables')!;
      const sauces = p.optionGroups.find((g) => g.id === 'sauces')!;
      const extras = p.optionGroups.find((g) => g.id === 'extras')!;
      if (profile === 'meat-only') { veg.defaults = []; sauces.defaults = []; }
      if (profile === 'hot') sauces.defaults = ['hot'];
      if (profile === 'chicken' || profile === 'veal' || profile === 'mixed') meat.defaults = [profile];
      if (profile === 'vegetables') veg.defaults = veg.options.map((o) => o.id);
      if (profile === 'bbq' || profile === 'white') {
        sauces.options.push({ id: profile, name: profile === 'bbq' ? 'Salsa BBQ' : 'Salsa bianca', priceCents: 0, allergens: profile === 'white' ? ['milk'] : [] }); sauces.defaults = [profile];
      }
      const included = profile === 'cheese' ? 'cheese' : profile === 'fries' ? 'fries-inside' : profile === 'double' ? 'double-meat' : null;
      if (included) { const option = extras.options.find((o) => o.id === included)!; p.priceCents += option.priceCents; option.priceCents = 0; extras.defaults = [included]; }
      if (profile === 'feta' || profile === 'hummus') {
        extras.options.push({ id: profile, name: profile === 'feta' ? 'Feta' : 'Hummus', priceCents: 0, allergens: profile === 'feta' ? ['milk'] : ['sesame'] }); extras.defaults = [profile]; p.priceCents += 100;
      }
      p.description = `${format === 'box' ? 'Box' : format === 'panino' ? 'Pane' : 'Piadina'}, carne kebab e ingredienti a scelta.`;
      p.ingredients = p.description; variants.push(p);
    }
  }
  const pizzas = [
    simple('pizza-funghi', 'pizza', 'Pizza Funghi', 'Pomodoro, mozzarella e funghi.', 750, 'pizza', ['gluten', 'milk']),
    simple('pizza-prosciutto', 'pizza', 'Pizza Prosciutto', 'Pomodoro, mozzarella e prosciutto cotto.', 750, 'pizza', ['gluten', 'milk']),
    simple('pizza-capricciosa', 'pizza', 'Pizza Capricciosa', 'Pomodoro, mozzarella, prosciutto, funghi, olive e carciofi.', 850, 'pizza', ['gluten', 'milk']),
    simple('pizza-napoletana', 'pizza', 'Pizza Napoletana', 'Pomodoro, mozzarella, acciughe e capperi.', 750, 'pizza', ['gluten', 'milk', 'fish']),
    simple('pizza-wurstel', 'pizza', 'Pizza Würstel', 'Pomodoro, mozzarella e würstel.', 750, 'pizza', ['gluten', 'milk']),
    simple('pizza-salsiccia', 'pizza', 'Pizza Salsiccia', 'Pomodoro, mozzarella e salsiccia.', 800, 'pizza', ['gluten', 'milk']),
    simple('pizza-parmigiana', 'pizza', 'Pizza Parmigiana', 'Pomodoro, mozzarella, melanzane e parmigiano.', 800, 'pizza', ['gluten', 'milk']),
    simple('pizza-bismarck', 'pizza', 'Pizza Bismarck', 'Pomodoro, mozzarella, prosciutto e uovo.', 850, 'pizza', ['gluten', 'milk', 'eggs']),
  ];
  const additions = [
    simple('mozzarella-sticks', 'fries', 'Mozzarelline', 'Mozzarella impanata e fritta.', 500, 'mozzarella', ['gluten', 'milk', 'eggs']),
    simple('chicken-wings', 'fries', 'Alette di Pollo', 'Ali di pollo speziate.', 550, 'chicken-wings', []),
    simple('croquettes', 'fries', 'Crocchette', 'Patate impanate.', 400, 'croquettes', ['gluten', 'eggs']),
    simple('chili-cheese', 'fries', 'Chili Cheese', 'Bocconcini impanati con formaggio e peperoncino.', 500, 'chili-cheese', ['gluten', 'milk']),
    simple('chicken-strips', 'fries', 'Chicken Strips', 'Filetti di pollo impanati.', 550, 'nuggets', ['gluten', 'eggs']),
    simple('loaded-fries', 'fries', 'Patatine Kebab', 'Patatine fritte e carne kebab.', 650, 'fries', []),
    simple('falafel-sandwich', 'vegetarian', 'Panino Falafel', 'Pane, falafel, verdure e salsa a scelta.', 600, 'falafel', ['gluten']),
    simple('falafel-pieces', 'vegetarian', 'Falafel · 5 pezzi', 'Polpette di ceci speziate.', 450, 'falafel', []),
    simple('falafel-box', 'vegetarian', 'Falafel Box', 'Falafel, patatine e insalata.', 700, 'falafel', []),
    simple('sparkling-water', 'drinks', 'Acqua Frizzante', 'Bottiglia da 50 cl.', 150, 'water', []),
    simple('orange-juice', 'drinks', 'Succo di Arancia', 'Bottiglietta da 20 cl.', 250, 'cola', []),
    { id: 'cola-zero', categoryId: 'drinks', name: 'Coca-Cola Zero', description: 'Lattina o bottiglia a scelta.', ingredients: 'Bibita analcolica.', priceCents: 250, photoId: 'cola', allergens: [], optionGroups: [structuredClone(drinkSize)] },
    { id: 'fanta', categoryId: 'drinks', name: 'Fanta', description: 'Lattina o bottiglia a scelta.', ingredients: 'Bibita all\'arancia.', priceCents: 250, photoId: 'cola', allergens: [], optionGroups: [structuredClone(drinkSize)] },
    { id: 'sprite', categoryId: 'drinks', name: 'Sprite', description: 'Lattina o bottiglia a scelta.', ingredients: 'Bibita al limone.', priceCents: 250, photoId: 'cola', allergens: [], optionGroups: [structuredClone(drinkSize)] },
    { id: 'pepsi', categoryId: 'drinks', name: 'Pepsi', description: 'Lattina o bottiglia a scelta.', ingredients: 'Bibita analcolica.', priceCents: 250, photoId: 'cola', allergens: [], optionGroups: [structuredClone(drinkSize)] },
    { id: 'estathe-lemon', categoryId: 'drinks', name: 'Estathé Limone', description: 'Lattina o bottiglia a scelta.', ingredients: 'Tè freddo al limone.', priceCents: 250, photoId: 'cola', allergens: [], optionGroups: [structuredClone(drinkSize)] },
    { id: 'estathe-peach', categoryId: 'drinks', name: 'Estathé Pesca', description: 'Lattina o bottiglia a scelta.', ingredients: 'Tè freddo alla pesca.', priceCents: 250, photoId: 'cola', allergens: [], optionGroups: [structuredClone(drinkSize)] },
    { id: 'moretti', categoryId: 'drinks', name: 'Birra Moretti', description: 'Bottiglia 33 cl o 66 cl.', ingredients: 'Birra chiara.', priceCents: 350, photoId: 'cola', allergens: ['gluten', 'sulphites'], optionGroups: [structuredClone(beerSize)] },
    { id: 'heineken', categoryId: 'drinks', name: 'Heineken', description: 'Bottiglia 33 cl o 66 cl.', ingredients: 'Birra chiara.', priceCents: 350, photoId: 'cola', allergens: ['gluten', 'sulphites'], optionGroups: [structuredClone(beerSize)] },
    { id: 'peroni', categoryId: 'drinks', name: 'Peroni', description: 'Bottiglia 33 cl o 66 cl.', ingredients: 'Birra chiara.', priceCents: 350, photoId: 'cola', allergens: ['gluten', 'sulphites'], optionGroups: [structuredClone(beerSize)] },
    { id: 'becks', categoryId: 'drinks', name: 'Beck\'s', description: 'Bottiglia da 33 cl.', ingredients: 'Birra chiara.', priceCents: 350, photoId: 'cola', allergens: ['gluten', 'sulphites'], optionGroups: [] },
    { id: 'corona', categoryId: 'drinks', name: 'Corona', description: 'Bottiglia da 33 cl.', ingredients: 'Birra chiara.', priceCents: 400, photoId: 'cola', allergens: ['gluten', 'sulphites'], optionGroups: [] },
    { id: 'ceres', categoryId: 'drinks', name: 'Ceres', description: 'Bottiglia da 33 cl.', ingredients: 'Birra forte.', priceCents: 400, photoId: 'cola', allergens: ['gluten', 'sulphites'], optionGroups: [] },
    { id: 'tuborg', categoryId: 'drinks', name: 'Tuborg', description: 'Bottiglia da 33 cl.', ingredients: 'Birra chiara.', priceCents: 350, photoId: 'cola', allergens: ['gluten', 'sulphites'], optionGroups: [] },
    { id: 'ichnusa', categoryId: 'drinks', name: 'Ichnusa', description: 'Bottiglia da 33 cl.', ingredients: 'Birra chiara.', priceCents: 350, photoId: 'cola', allergens: ['gluten', 'sulphites'], optionGroups: [] },
  ];
  return [...base, ...variants, ...pizzas, ...additions].map((product) => {
    const p = structuredClone(product);
    if (p.id === 'cola') {
      p.description = 'Lattina o bottiglia a scelta.';
      p.ingredients = 'Bibita analcolica.';
      p.optionGroups = [structuredClone(drinkSize)];
    }
    if (p.categoryId === 'kebab') {
      const portion = structuredClone(size);
      if (p.id === 'wrap-maxi') { portion.defaults = ['large']; portion.options.forEach((o) => { o.priceCents -= 200; }); }
      const fries = structuredClone(side), beverage = structuredClone(drink);
      if (p.id === 'kebab-menu') {
        fries.defaults = ['fries-small'];
        fries.options.forEach((o) => {
          if (o.id.startsWith('fries-small')) o.priceCents = 0;
          else if (o.id.startsWith('fries-medium')) o.priceCents = 75;
          else o.priceCents = 150;
        });
        beverage.defaults = ['cola-33'];
        beverage.options.forEach((o) => {
          if (softDrinkIds.includes(o.id)) o.priceCents = 0;
        });
      }
      p.optionGroups = [portion, ...p.optionGroups, fries, beverage];
    }
    if (p.categoryId === 'pizza') {
      const format: OptionGroup = { id: 'size', name: 'Formato', min: 1, max: 1, defaults: ['normal'], options: [
        { id: 'normal', name: 'Normale', priceCents: 0, allergens: [] }, { id: 'maxi', name: 'Maxi', priceCents: 400, allergens: [] },
      ] };
      p.optionGroups = [format, ...p.optionGroups, structuredClone(side), structuredClone(drink)];
    }
    return p;
  });
}
