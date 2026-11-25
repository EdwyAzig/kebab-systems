import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaultSettings, products, configuredProduct, mergeStoredSettings } from '../lib/catalog.ts';
import { initialSelections, isFixedGroup, newOptionGroup } from '../lib/option-config.ts';
import { priceLine, quote, validateSettings, nextStatusAllowed } from '../lib/domain.ts';
const line = () => ({ productId: 'wrap-classic', quantity: 1, note: '', selections: { size: ['medium'], meat: ['chicken'], vegetables: ['lettuce', 'tomato'], sauces: ['yogurt'], extras: ['cheese'] } });
test('calcola il totale sul catalogo e conserva la rimozione della cipolla', () => {
  const result = priceLine(defaultSettings(), line());
  assert.equal(result.totalCents, 650); assert.deepEqual(result.omitted, ['Senza cipolla']);
  assert(result.allergens.includes('gluten')); assert(result.allergens.includes('milk'));
});
test('quantità e supplementi si sommano in centesimi', () => {
  const input = line(); input.quantity = 2; input.selections.extras = ['cheese', 'double-meat'];
  assert.equal(quote(defaultSettings(), [input]).totalCents, 1700);
});
test('il prodotto esaurito nel carrello viene respinto', () => {
  const settings = defaultSettings(); settings.products['wrap-classic'].enabled = false;
  assert.throws(() => priceLine(settings, line()), /disponibile/);
});
test('disattivare una categoria ne impedisce gli ordini', () => {
  const settings = defaultSettings(); settings.enabledCategories = ['pizza'];
  assert.throws(() => priceLine(settings, line()), /disponibile/);
});
test('carne obbligatoria, opzioni duplicate e opzioni estranee respinte', () => {
  const missing = line(); missing.selections.meat = [];
  assert.throws(() => priceLine(defaultSettings(), missing), /selezione/);
  const duplicate = line(); duplicate.selections.extras = ['cheese', 'cheese'];
  assert.throws(() => priceLine(defaultSettings(), duplicate), /selezione/);
  const foreign = line(); foreign.selections.meat = ['mozzarella'];
  assert.throws(() => priceLine(defaultSettings(), foreign), /opzioni/);
});
test('zero, quantità frazionarie e note troppo lunghe respinte', () => {
  for (const quantity of [0, 1.5, 21, -1]) assert.throws(() => priceLine(defaultSettings(), { ...line(), quantity }), /quantità/);
  assert.throws(() => priceLine(defaultSettings(), { ...line(), note: 'x'.repeat(161) }), /160/);
});
test('la salsa aggiunge i suoi allergeni, senza inventare assenze sicure', () => {
  const input = line(); input.selections.sauces = ['mayo']; input.selections.extras = [];
  const result = priceLine(defaultSettings(), input);
  assert(result.allergens.includes('eggs')); assert(!result.allergens.includes('milk'));
  assert.equal(result.allergensConfirmed, false);
});
test('nomi, prezzi e allergeni delle opzioni dipendono dal locale', () => {
  const settings = defaultSettings(); const group = settings.products['wrap-classic'].optionGroups.find((g) => g.id === 'meat')!;
  group.options[0] = { ...group.options[0], name: 'Pollo marinato', priceCents: 100, allergens: ['soy'] };
  const clean = validateSettings(settings); const result = priceLine(clean, line());
  assert.equal(result.totalCents, 750); assert(result.choices.includes('Pollo marinato')); assert(result.allergens.includes('soy'));
});
test('una variante disattivata non si può ordinare', () => {
  const settings = defaultSettings(); settings.products['wrap-classic'].optionGroups.find((g) => g.id === 'meat')!.options[0].enabled = false;
  assert.throws(() => priceLine(settings, line()), /opzioni/);
});
test('gruppo obbligatorio senza varianti disponibili non salvabile', () => {
  const settings = defaultSettings(); settings.products['wrap-classic'].optionGroups[0].options.forEach((o) => { o.enabled = false; });
  assert.throws(() => validateSettings(settings), /almeno una scelta/);
});
test('pausa ordini, prezzo frazionario e allergene sconosciuto non accettati', () => {
  const paused = defaultSettings(); paused.acceptingOrders = false; assert.throws(() => quote(paused, [line()]), /pausa/);
  const badPrice = defaultSettings(); badPrice.products['wrap-classic'].priceCents = 5.5; assert.throws(() => validateSettings(badPrice), /Prezzo/);
  const badAllergen = defaultSettings(); (badAllergen.products['wrap-classic'].allergens as string[]).push('unknown'); assert.throws(() => validateSettings(badAllergen), /Allergeni/);
});
test('la preparazione segue il flusso e non può saltare stati', () => {
  assert(nextStatusAllowed('received', 'preparing')); assert(nextStatusAllowed('received', 'rejected'));
  assert(nextStatusAllowed('preparing', 'ready')); assert(nextStatusAllowed('ready', 'collected'));
  assert(!nextStatusAllowed('received', 'collected')); assert(!nextStatusAllowed('collected', 'preparing'));
});
test('un prodotto libero appartiene alla categoria del locale e ha un prezzo verificato', () => {
  const settings = defaultSettings(); const id = 'custom-12345678-1234-1234-1234-123456789abc';
  settings.customProducts = [{ id, categoryId: 'pizza' }];
  settings.products[id] = { ...structuredClone(settings.products['pizza-margherita']), name: 'Pizza del locale', priceCents: 875, optionGroups: [] };
  const clean = validateSettings(settings);
  assert.equal(priceLine(clean, { productId: id, quantity: 2, selections: {}, note: '' }).totalCents, 1750);
  clean.enabledCategories = ['kebab'];
  assert.throws(() => priceLine(clean, { productId: id, quantity: 1, selections: {}, note: '' }), /disponibile/);
});
test('catalogo con 50 kebab e sezioni distinte, senza ID duplicati', () => {
  assert.equal(products.filter((p) => p.categoryId === 'kebab').length, 50);
  assert.equal(products.filter((p) => p.categoryId === 'pizza').length, 15);
  assert.equal(products.filter((p) => p.categoryId === 'fries').length, 10);
  assert.equal(new Set(products.map((p) => p.id)).size, products.length);
});
test('formato, patatine grandi e bevanda aggiornano il prezzo e gli allergeni', () => {
  const input = { ...line(), selections: { ...line().selections, size: ['large'], side: ['fries-large'], drink: ['ayran'] } };
  const result = priceLine(defaultSettings(), input);
  assert.equal(result.totalCents, 1550); assert(result.choices.includes('Grande')); assert(result.allergens.includes('milk'));
});
test('un menu include le patatine e la bevanda senza addebitarle due volte', () => {
  const p = products.find((p) => p.id === 'kebab-menu')!;
  const selections = Object.fromEntries(p.optionGroups.map((g) => [g.id, g.defaults]));
  assert.equal(priceLine(defaultSettings(), { productId: p.id, quantity: 1, selections, note: '' }).totalCents, 950);
});

test('il locale vende solo Normale e Maxi con nomi e supplementi propri', () => {
  const settings = defaultSettings();
  const size = settings.products['wrap-classic'].optionGroups.find((group) => group.id === 'size')!;
  size.options = [{ id: 'standard', name: 'Kebab Normale', priceCents: 0, allergens: [] }, { id: 'staff-maxi', name: 'Maxi della casa', priceCents: 250, allergens: [] }];
  size.defaults = ['standard'];
  const clean = validateSettings(settings);
  const selection = initialSelections(configuredProduct(clean, 'wrap-classic')!.optionGroups);
  assert.equal(priceLine(clean, { ...line(), selections: selection }).totalCents, 600);
  selection.size = ['staff-maxi'];
  const result = priceLine(clean, { ...line(), selections: selection });
  assert.equal(result.totalCents, 850); assert(result.choices.includes('Maxi della casa'));
  selection.size = ['small']; assert.throws(() => priceLine(clean, { ...line(), selections: selection }), /opzioni/);
});

test('formato unico, carne unica e nessun extra evitano selezioni artificiali', () => {
  const settings = defaultSettings(); const product = settings.products['wrap-classic'];
  product.optionGroups.find((group) => group.id === 'size')!.enabled = false;
  product.optionGroups.find((group) => group.id === 'extras')!.enabled = false;
  const meat = product.optionGroups.find((group) => group.id === 'meat')!;
  meat.options = [{ id: 'house-meat', name: 'Carne della casa', priceCents: 0, allergens: ['soy'], icon: 'mixed' }]; meat.defaults = [];
  const clean = validateSettings(settings); const configured = configuredProduct(clean, 'wrap-classic')!;
  assert(!configured.optionGroups.some((group) => ['size', 'extras'].includes(group.id)));
  assert(isFixedGroup(configured.optionGroups.find((group) => group.id === 'meat')!));
  const selections = initialSelections(configured.optionGroups);
  const result = priceLine(clean, { ...line(), selections });
  assert.equal(result.totalCents, 600); assert(result.choices.includes('Carne della casa')); assert(result.allergens.includes('soy'));
  assert.throws(() => priceLine(clean, { ...line(), selections: { ...selections, extras: ['cheese'] } }), /Gruppo/);
});

test('verdure aggiuntive, limiti e extra gratuiti sono configurati dal locale', () => {
  const settings = defaultSettings(); const product = settings.products['wrap-classic'];
  const vegetables = product.optionGroups.find((group) => group.id === 'vegetables')!;
  vegetables.options.push({ id: 'red-onion', name: 'Cipolla rossa', priceCents: 0, icon: 'onion', allergens: [] }, { id: 'corn', name: 'Mais', priceCents: 0, icon: 'corn', allergens: [] });
  vegetables.max = 7; vegetables.defaults = ['red-onion', 'corn'];
  product.optionGroups.find((group) => group.id === 'extras')!.options.forEach((option) => { option.priceCents = 0; });
  const clean = validateSettings(settings); const selections = initialSelections(configuredProduct(clean, 'wrap-classic')!.optionGroups);
  selections.vegetables = vegetables.options.map((option) => option.id); selections.extras = ['cheese', 'double-meat'];
  const result = priceLine(clean, { ...line(), selections });
  assert.equal(result.totalCents, 600); assert(result.choices.includes('Cipolla rossa')); assert(result.allergens.includes('milk'));
  const removed = priceLine(clean, { ...line(), selections: { ...selections, vegetables: ['corn'] } });
  assert.deepEqual(removed.omitted, ['Senza cipolla rossa']);
});

test('i gruppi aggiunti e disattivati sopravvivono alla ricarica senza ripristino dei modelli', () => {
  const settings = defaultSettings(); const product = settings.products['wrap-classic'];
  product.optionGroups = [newOptionGroup('meat'), { ...newOptionGroup('extras'), enabled: false }];
  const saved = validateSettings(settings);
  const loaded = mergeStoredSettings(JSON.parse(JSON.stringify(saved)));
  assert.deepEqual(loaded.products['wrap-classic'].optionGroups, saved.products['wrap-classic'].optionGroups);
  assert.equal(loaded.products['wrap-classic'].optionGroups.length, 2);
  assert.equal(configuredProduct(loaded, 'wrap-classic')!.optionGroups.length, 1);
  assert(!loaded.products['wrap-classic'].optionGroups.some((group) => group.id === 'size'));
  assert.equal(defaultSettings().products['wrap-classic'].optionGroups.length, 7);
});

test('un vecchio catalogo riceve le aggiunte storiche una sola volta', () => {
  const settings = defaultSettings(); delete settings.catalogVersion;
  settings.products['wrap-classic'].optionGroups = settings.products['wrap-classic'].optionGroups.filter((group) => !['size', 'side', 'drink'].includes(group.id));
  const legacy = mergeStoredSettings(settings);
  assert(legacy.products['wrap-classic'].optionGroups.some((group) => group.id === 'size'));
  const saved = validateSettings(legacy); saved.products['wrap-classic'].optionGroups = [];
  assert.deepEqual(mergeStoredSettings(saved).products['wrap-classic'].optionGroups, []);
});

test('anche un prodotto creato dal gestore può avere ingredienti e formati propri', () => {
  const settings = defaultSettings(); const id = 'custom-11111111-1234-1234-1234-123456789abc';
  settings.customProducts = [{ id, categoryId: 'kebab' }];
  settings.products[id] = { ...structuredClone(settings.products['wrap-classic']), name: 'Il nostro kebab', priceCents: 700, optionGroups: [newOptionGroup('meat')] };
  const clean = validateSettings(settings); const product = configuredProduct(clean, id)!;
  assert.equal(priceLine(clean, { productId: id, quantity: 2, note: '', selections: initialSelections(product.optionGroups) }).totalCents, 1400);
});

test('limiti, duplicati, preselezioni e icone non valide vengono respinti sul server', () => {
  const patches = [
    (group: ReturnType<typeof newOptionGroup>) => { group.max = 41; },
    (group: ReturnType<typeof newOptionGroup>) => { group.options.push({ ...group.options[0] }); },
    (group: ReturnType<typeof newOptionGroup>) => { group.defaults = ['foreign']; },
    (group: ReturnType<typeof newOptionGroup>) => { group.options[0].icon = 'foreign'; },
    (group: ReturnType<typeof newOptionGroup>) => { group.options[0].priceCents = -1; },
    (group: ReturnType<typeof newOptionGroup>) => { group.options = Array.from({ length: 41 }, (_, i) => ({ ...group.options[0], id: `item-${i}` })); },
  ];
  for (const patch of patches) {
    const settings = defaultSettings(); const group = newOptionGroup('extras'); patch(group);
    settings.products['wrap-classic'].optionGroups = [group];
    assert.throws(() => validateSettings(settings));
  }
  const duplicate = defaultSettings(); duplicate.products['wrap-classic'].optionGroups = [newOptionGroup('meat'), newOptionGroup('meat')];
  assert.throws(() => validateSettings(duplicate), /Gruppo/);
});

test('un formato con sconto non può rendere il prodotto gratuito o negativo', () => {
  const settings = defaultSettings(); const size = settings.products['wrap-classic'].optionGroups.find((group) => group.id === 'size')!;
  size.options[0].priceCents = -600;
  assert.throws(() => validateSettings(settings), /0,50/);
});
