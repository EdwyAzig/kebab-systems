import { test } from 'node:test';
import assert from 'node:assert/strict';
import { categories, defaultSettings, products, configuredProduct, mergeStoredSettings } from '../lib/catalog.ts';
import { initialSelections, isFixedGroup, newOptionGroup } from '../lib/option-config.ts';
import { priceLine, quote, validateSettings, nextStatusAllowed } from '../lib/domain.ts';
import { applyMenuEdit, copyOptionGroup, resolveFriesGroup } from '../lib/menu-editing.ts';
const line = () => ({ productId: 'wrap-classic', quantity: 1, note: '', selections: { size: ['wrap'], meat: ['chicken'], vegetables: ['lettuce', 'tomato'], sauces: ['yogurt'], extras: ['cheese'] } });

test('la confezione del locale persiste e il server rifiuta quella esclusa', () => {
  const settings = defaultSettings(); settings.friesPackaging = 'plastic';
  const clean = mergeStoredSettings(validateSettings(settings));
  assert.equal(clean.friesPackaging, 'plastic');
  const product = configuredProduct(clean, 'wrap-classic')!;
  const side = product.optionGroups.find(group => group.id === 'side')!;
  assert.deepEqual(side.options.map(option => option.id), ['fries-small-plastic', 'fries-medium-plastic', 'fries-large-plastic']);
  assert.throws(() => priceLine(clean, { ...line(), selections: { ...line().selections, side: ['fries-small'] } }), /disponibile/);
  assert.equal(priceLine(clean, { ...line(), selections: { ...line().selections, side: ['fries-small-plastic'] } }).unitPriceCents, 850);
  assert.equal(configuredProduct(defaultSettings(), 'wrap-classic')!.optionGroups.find(group => group.id === 'side')!.options.length, 6);
  assert.throws(() => validateSettings({ ...settings, friesPackaging: 'paper' as never }), /Confezione/);
});

test('patatine incluse, foto e taglie seguono la confezione senza cambiare il totale', () => {
  const settings = defaultSettings(); settings.friesPackaging = 'plastic';
  const menu = configuredProduct(settings, 'kebab-menu')!;
  const selected = initialSelections(menu.optionGroups);
  assert.deepEqual(selected.side, ['fries-medium-plastic']);
  assert.equal(priceLine(settings, { productId: menu.id, quantity: 1, selections: selected, note: '' }).unitPriceCents, menu.priceCents);
  const standalone = configuredProduct(settings, 'fries-medium')!;
  assert.equal(standalone.photoId, 'fries-medium-plastic');
  assert.match(standalone.ingredients, /in plastica/);
  settings.products['fries-medium'].photoId = 'upload-00000000-0000-4000-8000-000000000000';
  assert.equal(configuredProduct(settings, 'fries-medium')!.photoId, settings.products['fries-medium'].photoId);
  const box = resolveFriesGroup(menu.optionGroups.find(group => group.id === 'side')!, 'box');
  assert.deepEqual(box.defaults, ['fries-medium']);
  assert.equal(box.options[0].priceCents, 0);
});

test('la copia conserva ricetta, minimi e supplementi degli inclusi e non muta la sorgente', () => {
  const settings = defaultSettings();
  const source = structuredClone(settings.products['wrap-classic']);
  source.optionGroups.find(group => group.id === 'drink')!.options[1].enabled = false;
  const destination = settings.products['kebab-menu'];
  const originalRecipe = structuredClone(destination.optionGroups.filter(group => !['drink', 'side'].includes(group.id)));
  const result = applyMenuEdit(settings, 'wrap-classic', source, { friesPackaging: 'box', copies: { drink: ['kebab-menu'], side: ['kebab-menu'] }, copyPrices: true });
  const menu = result.products['kebab-menu'];
  assert.deepEqual(menu.optionGroups.filter(group => !['drink', 'side'].includes(group.id)), originalRecipe);
  const drink = menu.optionGroups.find(group => group.id === 'drink')!;
  assert.equal(drink.min, 1);
  assert.equal(drink.options.find(option => option.id === 'cola-33')!.priceCents, 0);
  assert.equal(drink.options.find(option => option.id === 'cola-50')!.priceCents, 50);
  assert.equal(drink.options.find(option => option.id === 'cola-50')!.enabled, false);
  assert(menu.optionGroups.find(group => group.id === 'side')!.options.every(option => option.priceCents === 0));
  assert.notEqual(settings.products['wrap-classic'].optionGroups.find(group => group.id === 'drink')!.options[1].enabled, false);
  const clean = mergeStoredSettings(validateSettings(result));
  const configured = configuredProduct(clean, 'kebab-menu')!;
  assert.equal(priceLine(clean, { productId: configured.id, quantity: 1, note: '', selections: initialSelections(configured.optionGroups) }).unitPriceCents, configured.priceCents);
});

test('copia delle scelte o anche dei prezzi e nuova sezione rispettano la destinazione', () => {
  const settings = defaultSettings();
  const source = settings.products['wrap-classic'].optionGroups.find(group => group.id === 'drink')!;
  const target = structuredClone(source); target.options[0].priceCents = 425;
  assert.equal(copyOptionGroup(source, target, false).options[0].priceCents, 425);
  assert.equal(copyOptionGroup(source, target, true).options[0].priceCents, 250);
  const appended = copyOptionGroup(source, undefined, false);
  assert.deepEqual(appended, source);
  appended.options[0].priceCents = 900;
  assert.equal(source.options[0].priceCents, 250);
  const side = settings.products['wrap-classic'].optionGroups.find(group => group.id === 'side')!;
  side.options.filter(option => option.id.startsWith('fries-small')).forEach(option => { option.enabled = false; });
  assert.equal(resolveFriesGroup(side, 'plastic').options[0].enabled, false);
});
test('calcola il totale sul catalogo e conserva la rimozione della cipolla', () => {
  const result = priceLine(defaultSettings(), line());
  assert.equal(result.totalCents, 550); assert.deepEqual(result.omitted, ['Senza cipolla']);
  assert(result.allergens.includes('gluten')); assert(result.allergens.includes('milk'));
});
test('quantità e supplementi si sommano in centesimi', () => {
  const input = line(); input.quantity = 2; input.selections.extras = ['cheese', 'double-meat'];
  assert.equal(quote(defaultSettings(), [input]).totalCents, 1500);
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
  assert.equal(result.totalCents, 650); assert(result.choices.includes('Pollo marinato')); assert(result.allergens.includes('soy'));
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
test('il menu base è quello di una kebabberia, senza varianti generate', () => {
  assert.equal(products.find((p) => p.id === 'wrap-classic')?.name, 'Kebap');
  assert.equal(products.find((p) => p.id === 'wrap-classic')?.priceCents, 500);
  assert.equal(products.find((p) => p.id === 'kebab-menu')?.name, 'Menù Kebap');
  assert.equal(products.find((p) => p.id === 'kebab-menu')?.priceCents, 800);
  assert.equal(products.find((p) => p.id === 'menu-pizza-margherita')?.priceCents, 800);
  assert.equal(products.filter((p) => p.categoryId === 'kebab').length, 15);
  assert.equal(products.filter((p) => p.categoryId === 'menus').length, 10);
  assert.equal(products.filter((p) => p.categoryId === 'pizza').length, 30);
  assert.equal(products.find((p) => p.id === 'pizza-margherita')?.photoId, 'pizza-margherita');
  assert.equal(products.find((p) => p.id === 'pizza-diavola')?.photoId, 'pizza-diavola');
  assert.equal(products.find((p) => p.id === 'pizza-prosciutto-funghi')?.photoId, 'pizza-prosciutto-funghi');
  assert.equal(products.find((p) => p.id === 'pizza-four-cheese')?.photoId, 'pizza-four-cheese');
  assert.equal(products.find((p) => p.id === 'pizza-americana')?.photoId, 'pizza-americana');
  assert.equal(products.find((p) => p.id === 'pizza-tuna')?.name, 'Pizza Tonno e Cipolla');
  assert.equal(products.find((p) => p.id === 'falafel-wrap')?.photoId, 'falafel-wrap');
  assert.equal(products.find((p) => p.id === 'falafel-wrap')?.name, 'Panino Falafel');
  assert.equal(products.find((p) => p.id === 'kebab-mixed')?.name, 'Kebap Misto');
  assert.equal(products.find((p) => p.id === 'farinata')?.photoId, 'farinata');
  assert.equal(products.some((p) => p.name.includes('Tradizionale')), false);
  assert.equal(new Set(products.map((p) => p.id)).size, products.length);
  const settings = defaultSettings();
  assert.equal(settings.catalogVersion, 12);
  assert.equal(products.find((p) => p.id === 'baklava')?.photoId, 'baklava');
  assert.equal(products.find((p) => p.id === 'sobiyet')?.photoId, 'sobiyet');
  assert.equal(products.find((p) => p.id === 'kunefe')?.photoId, 'kunefe');
  assert.equal(products.find((p) => p.id === 'kadayif')?.photoId, 'kadayif');
  assert.deepEqual(settings.enabledCategories, ['kebab', 'menus', 'pizza', 'calzone', 'plates', 'tacos', 'fries', 'desserts', 'drinks']);
  assert.equal(products.filter((p) => settings.products[p.id].enabled && p.categoryId === 'fries').map((p) => p.id).join(','), 'fries-small,fries-medium,fries-large');
  assert.equal(products.find((p) => p.id === 'orange-juice')?.photoId, 'orange-juice');
  assert.equal(products.find((p) => p.id === 'fanta')?.photoId, 'fanta');
  assert.equal(products.find((p) => p.id === 'water')?.photoId, 'natural-water');
  assert.equal(products.find((p) => p.id === 'sparkling-water')?.photoId, 'sparkling-water');
  assert.equal(products.find((p) => p.id === 'fries-medium')?.photoId, 'fries-medium');
});
test('patatine grandi e bevanda aggiornano il prezzo e gli allergeni', () => {
  const input = { ...line(), selections: { ...line().selections, side: ['fries-large'], drink: ['ayran'] } };
  const result = priceLine(defaultSettings(), input);
  assert.equal(result.totalCents, 1250); assert(result.choices.includes('Grandi in scatola')); assert(result.allergens.includes('milk'));
});
test('un menu include le patatine e la bevanda senza addebitarle due volte', () => {
  const p = products.find((p) => p.id === 'kebab-menu')!;
  const selections = Object.fromEntries(p.optionGroups.map((g) => [g.id, g.defaults]));
  assert.equal(priceLine(defaultSettings(), { productId: p.id, quantity: 1, selections, note: '' }).totalCents, 800);
  assert.equal(priceLine(defaultSettings(), { productId: p.id, quantity: 1, selections: { ...selections, drink: ['moretti-33'] }, note: '' }).totalCents, 900);
  const margherita = products.find((item) => item.id === 'menu-pizza-margherita')!;
  const pizzaSelections = Object.fromEntries(margherita.optionGroups.map((g) => [g.id, g.defaults]));
  assert.equal(priceLine(defaultSettings(), { productId: margherita.id, quantity: 1, selections: pizzaSelections, note: '' }).totalCents, 800);
  assert.equal(priceLine(defaultSettings(), { productId: margherita.id, quantity: 1, selections: { ...pizzaSelections, drink: ['moretti-33'] }, note: '' }).totalCents, 1000);
});

test('il locale vende solo Normale e Maxi con nomi e supplementi propri', () => {
  const settings = defaultSettings();
  const size = settings.products['wrap-classic'].optionGroups.find((group) => group.id === 'size')!;
  size.options = [{ id: 'standard', name: 'Kebab Normale', priceCents: 0, allergens: [] }, { id: 'staff-maxi', name: 'Maxi della casa', priceCents: 250, allergens: [] }];
  size.defaults = ['standard'];
  const clean = validateSettings(settings);
  const selection = initialSelections(configuredProduct(clean, 'wrap-classic')!.optionGroups);
  assert.equal(priceLine(clean, { ...line(), selections: selection }).totalCents, 500);
  selection.size = ['staff-maxi'];
  const result = priceLine(clean, { ...line(), selections: selection });
  assert.equal(result.totalCents, 750); assert(result.choices.includes('Maxi della casa'));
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
  assert.equal(result.totalCents, 500); assert(result.choices.includes('Carne della casa')); assert(result.allergens.includes('soy'));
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
  assert.equal(result.totalCents, 500); assert(result.choices.includes('Cipolla rossa')); assert(result.allergens.includes('milk'));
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

test('un catalogo ancora originale diventa il menu classico e una scheda rinominata resta', () => {
  const stored = defaultSettings();
  stored.catalogVersion = 4;
  stored.enabledCategories = ['kebab', 'pizza', 'fries', 'vegetarian', 'drinks'];
  stored.products['wrap-classic'].name = 'Kebab Classico';
  stored.products['wrap-classic'].priceCents = 600;
  stored.products['kebab-piadina-traditional'] = structuredClone(stored.products['wrap-classic']);
  const merged = mergeStoredSettings(stored);
  assert.equal(merged.catalogVersion, 12);
  assert.equal(merged.products['wrap-classic'].name, 'Kebap');
  assert.equal(merged.products['wrap-classic'].priceCents, 500);
  assert.equal(merged.products['kebab-piadina-traditional'], undefined);
  assert.ok(merged.enabledCategories.includes('menus'));
  stored.products['wrap-classic'].name = 'Il nostro kebab';
  const kept = mergeStoredSettings(stored);
  assert.equal(kept.products['wrap-classic'].name, 'Il nostro kebab');
});
test('il catalogo 8 sostituisce le foto generiche senza toccare gli upload', () => {
  const stored = defaultSettings();
  stored.catalogVersion = 7;
  stored.products['pizza-salsiccia'].photoId = 'pizza';
  stored.products['pizza-wurstel'].photoId = 'pizza';
  stored.products['falafel-wrap'].photoId = 'falafel';
  stored.products['pizza-marinara'].photoId = 'upload-11111111-1111-1111-1111-111111111111';
  stored.products['pizza-tuna'].name = 'Pizza Tonno';
  const merged = mergeStoredSettings(stored);
  assert.equal(merged.catalogVersion, 12);
  assert.equal(merged.products['pizza-salsiccia'].photoId, 'pizza-salsiccia');
  assert.equal(merged.products['pizza-wurstel'].photoId, 'pizza-wurstel');
  assert.equal(merged.products['falafel-wrap'].photoId, 'falafel-wrap');
  assert.equal(merged.products['pizza-marinara'].photoId, 'upload-11111111-1111-1111-1111-111111111111');
  assert.equal(merged.products['pizza-tuna'].name, 'Pizza Tonno e Cipolla');
});
test('il catalogo 9 assegna le foto di bibite, succo e patatine già disponibili', () => {
  const stored = defaultSettings();
  stored.catalogVersion = 8;
  stored.products['fanta'].photoId = 'cola';
  stored.products['sprite'].photoId = 'cola';
  stored.products['orange-juice'].photoId = 'cola';
  stored.products['fries-small'].name = 'Patatine Fritte';
  stored.products['fries-small'].photoId = 'fries';
  stored.products['fries-small'].priceCents = 350;
  delete stored.products['fries-medium'];
  delete stored.products['fries-large'];
  const merged = mergeStoredSettings(stored);
  assert.equal(merged.catalogVersion, 12);
  assert.equal(merged.products['fanta'].photoId, 'fanta');
  assert.equal(merged.products['sprite'].photoId, 'sprite');
  assert.equal(merged.products['orange-juice'].photoId, 'orange-juice');
  assert.equal(merged.products['fries-small'].photoId, 'fries-small');
  assert.equal(merged.products['fries-small'].name, 'Patatine Piccole');
  assert.equal(merged.products['fries-medium'].photoId, 'fries-medium');
  assert.equal(merged.products['fries-large'].photoId, 'fries-large');
  assert.equal(merged.products['cola'].photoId, 'cola');
});
test('il catalogo 10 assegna natural-water e sparkling-water', () => {
  const stored = defaultSettings();
  stored.catalogVersion = 9;
  stored.products['water'].photoId = 'water';
  stored.products['sparkling-water'].photoId = 'water';
  const merged = mergeStoredSettings(stored);
  assert.equal(merged.catalogVersion, 12);
  assert.equal(merged.products['water'].photoId, 'natural-water');
  assert.equal(merged.products['sparkling-water'].photoId, 'sparkling-water');
});
test('il catalogo 11 assegna le foto dedicate dei dolci', () => {
  const stored = defaultSettings();
  stored.catalogVersion = 10;
  stored.products['sobiyet'].photoId = 'baklava';
  stored.products['kunefe'].photoId = 'baklava';
  stored.products['kadayif'].photoId = 'baklava';
  const merged = mergeStoredSettings(stored);
  assert.equal(merged.catalogVersion, 12);
  assert.equal(merged.products['baklava'].photoId, 'baklava');
  assert.equal(merged.products['sobiyet'].photoId, 'sobiyet');
  assert.equal(merged.products['kunefe'].photoId, 'kunefe');
  assert.equal(merged.products['kadayif'].photoId, 'kadayif');
});
test('il catalogo 12 chiarisce panino falafel e kebap misto senza toccare i nomi personalizzati', () => {
  assert.equal(categories.find((category) => category.id === 'plates')?.name, 'Piatti alla griglia');
  const stored = defaultSettings();
  stored.catalogVersion = 11;
  stored.products['falafel-wrap'].name = 'Falafel';
  stored.products['kebab-mixed'].name = 'Misto';
  const merged = mergeStoredSettings(stored);
  assert.equal(merged.catalogVersion, 12);
  assert.equal(merged.products['falafel-wrap'].name, 'Panino Falafel');
  assert.equal(merged.products['kebab-mixed'].name, 'Kebap Misto');
  stored.products['falafel-wrap'].name = 'Falafel della casa';
  const kept = mergeStoredSettings(stored);
  assert.equal(kept.products['falafel-wrap'].name, 'Falafel della casa');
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
