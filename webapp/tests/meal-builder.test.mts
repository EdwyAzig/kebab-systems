import { test } from 'node:test';
import assert from 'node:assert/strict';
import { catalogProducts, configuredProduct, defaultSettings, mergeStoredSettings } from '../lib/catalog.ts';
import type { Settings } from '../lib/catalog.ts';
import { addMeal, buildMeal, includedChoices, mealChoices, menuPhotoSelections } from '../lib/meal-builder.ts';
import type { MealDraft } from '../lib/meal-builder.ts';
import { priceLine, validateSettings } from '../lib/domain.ts';
import { initialSelections } from '../lib/option-config.ts';
import { restaurantDrinkAvailable } from '../lib/drink-availability.ts';

const id = 'custom-00000000-0000-4000-8000-000000000081';
const recipe = (): MealDraft => ({ sourceId: 'pizza-prosciutto', name: 'Menù pizza con Fanta', priceCents: 900, sides: [], drinks: ['fanta-33', 'fanta-50'], supplements: {}, menuPhoto: { side: null, drink: 'fanta-33' } });
const persist = (settings: Settings) => mergeStoredSettings(validateSettings(JSON.parse(JSON.stringify(settings))));

test('il nuovo menù copia una ricetta senza alterare il prodotto originale e persiste foto e scelte', () => {
  const settings = defaultSettings(); const before = structuredClone(settings);
  settings.products['pizza-prosciutto'].enabled = false;
  const disabledSource = structuredClone(settings.products['pizza-prosciutto']);
  const meal = buildMeal(settings, recipe());
  const next = addMeal(settings, id, meal);
  assert.deepEqual(next.products['pizza-prosciutto'], disabledSource);
  assert.equal(settings.customProducts.length, 0);
  assert(next.enabledCategories.includes('menus'));
  const saved = persist(next); const product = configuredProduct(saved, id)!;
  assert(product.available);
  assert.equal(product.photoId, before.products['pizza-prosciutto'].photoId);
  assert.deepEqual(product.menuPhoto, recipe().menuPhoto);
  assert(!product.optionGroups.some(group => group.id === 'side'));
  assert.equal(product.allergensConfirmed, false);
  assert.deepEqual(product.optionGroups.find(group => group.id === 'extras'), persist(settings).products['pizza-prosciutto'].optionGroups.find(group => group.id === 'extras'));
});

test('prezzo completo e differenza del formato si sommano una sola volta sul server', () => {
  const settings = defaultSettings(); settings.products.fanta.priceCents = 200;
  const meal = buildMeal(settings, recipe());
  const group = meal.optionGroups.find(group => group.id === 'drink')!;
  assert.deepEqual(group.options.map(option => option.priceCents), [0, 50]);
  const next = persist(addMeal(settings, id, meal));
  const product = configuredProduct(next, id)!; const selections = initialSelections(product.optionGroups);
  assert.equal(priceLine(next, { productId: id, quantity: 1, note: '', selections }).totalCents, 900);
  assert.equal(priceLine(next, { productId: id, quantity: 2, note: '', selections: { ...selections, drink: ['fanta-50'] } }).totalCents, 1900);
  assert.throws(() => priceLine(next, { productId: id, quantity: 1, note: '', selections: { ...selections, drink: ['cola-33'] } }), /disponibile/);
  assert.throws(() => priceLine(next, { productId: id, quantity: 1, note: '', selections: { ...selections, drink: [] } }), /selezione/);
});

test('bevande e formati non venduti sono esclusi dalla creazione e dall’editor, senza cancellare i No locali', () => {
  const settings = defaultSettings(); settings.products.ayran.enabled = false; settings.products.cola.enabled = false;
  settings.products.fanta.optionGroups.find(group => group.id === 'size')!.options.find(option => option.id === 'bottle-50')!.enabled = false;
  const options = mealChoices(settings, 'drink');
  assert(!options.some(option => ['ayran', 'cola-33', 'cola-50'].includes(option.id)));
  assert(!options.some(option => option.id === 'fanta-50'));
  const locallyOff = { ...options.find(option => option.id === 'fanta-33')!, enabled: false };
  assert(restaurantDrinkAvailable(locallyOff, settings, catalogProducts(settings)));
  assert.throws(() => buildMeal(settings, recipe()), /non è più venduto/);
  settings.enabledCategories = settings.enabledCategories.filter(id => id !== 'drinks');
  assert.equal(mealChoices(settings, 'drink').length, 0);
  assert(!restaurantDrinkAvailable(locallyOff, settings, catalogProducts(settings)));
});

test('la foto scelta è indipendente dalle preselezioni e non modifica il prezzo o il carrello', () => {
  const settings = defaultSettings(); const draft = { ...recipe(), sides: ['fries-medium'], menuPhoto: { side: null, drink: 'fanta-50' } };
  const saved = persist(addMeal(settings, id, buildMeal(settings, draft)));
  const product = configuredProduct(saved, id)!; const selections = initialSelections(product.optionGroups); const before = structuredClone(selections);
  const photo = menuPhotoSelections(product, selections);
  assert.deepEqual(photo.side, []); assert.deepEqual(photo.drink, ['fanta-50']);
  assert.deepEqual(selections, before); assert.deepEqual(selections.side, ['fries-medium']); assert.deepEqual(selections.drink, ['fanta-33']);
  assert.equal(priceLine(saved, { productId: id, quantity: 1, note: '', selections }).totalCents, 900);
  saved.products.fanta.enabled = false;
  const unavailable = configuredProduct(saved, id)!;
  assert.deepEqual(menuPhotoSelections(unavailable).drink, []);
  assert.equal(unavailable.available, false);
});

test('confezione del locale coerente anche nella foto del nuovo menù', () => {
  const settings = defaultSettings(); settings.friesPackaging = 'plastic';
  const sides = mealChoices(settings, 'side');
  assert(sides.length > 0 && sides.every(option => option.id.endsWith('-plastic')));
  const draft = { ...recipe(), sides: ['fries-medium-plastic'], menuPhoto: { side: 'fries-medium-plastic', drink: 'fanta-33' } };
  const saved = persist(addMeal(settings, id, buildMeal(settings, draft)));
  saved.friesPackaging = 'box';
  const product = configuredProduct(saved, id)!;
  assert.deepEqual(menuPhotoSelections(product).side, ['fries-medium']);
});

test('anche un prodotto libero e una bevanda con foto propria possono comporre il menù', () => {
  const settings = defaultSettings(); const drinkId = 'custom-00000000-0000-4000-8000-000000000082';
  const sourceId = 'custom-00000000-0000-4000-8000-000000000084';
  settings.customProducts.push({ id: sourceId, categoryId: 'bakery' });
  settings.products[sourceId] = { ...structuredClone(settings.products.farinata), name: 'Farinata della casa' };
  settings.customProducts.push({ id: drinkId, categoryId: 'drinks' });
  settings.products[drinkId] = { ...structuredClone(settings.products.fanta), name: 'Limonata della casa', photoId: 'upload-00000000-0000-4000-8000-000000000083' };
  const options = mealChoices(settings, 'drink'); const drink = options.find(option => option.id === `${drinkId}-33`)!;
  // Standard formats keep their identifier; the family links back to the custom beverage.
  assert(drink); assert.equal(drink.photoId, settings.products[drinkId].photoId);
  const next = persist(addMeal(settings, id, buildMeal(settings, { ...recipe(), sourceId, drinks: [drink.id], menuPhoto: { side: null, drink: drink.id } })));
  assert(configuredProduct(next, id)!.available);
  next.products[drinkId].enabled = false;
  assert.equal(configuredProduct(next, id)!.available, false);
  settings.products[drinkId].optionGroups[0].options[0].id = 'house-small';
  const freeFormat = mealChoices(settings, 'drink').find(option => option.id === `${drinkId}-format-0`)!;
  assert(freeFormat);
  settings.products[drinkId].optionGroups[0].options[0].enabled = false;
  assert(!restaurantDrinkAvailable(freeFormat, settings, catalogProducts(settings)));
});

test('configurazioni incomplete, foto estranee e importi non validi vengono respinti', () => {
  const settings = defaultSettings();
  assert.throws(() => buildMeal(settings, { ...recipe(), drinks: [], menuPhoto: { side: null, drink: null } }), /almeno/);
  assert.throws(() => buildMeal(settings, { ...recipe(), menuPhoto: { side: null, drink: 'cola-33' } }), /foto/);
  assert.throws(() => buildMeal(settings, { ...recipe(), supplements: { 'fanta-50': -50 } }), /supplementi/);
  assert.throws(() => buildMeal(settings, { ...recipe(), supplements: { 'fanta-50': NaN } }), /supplementi/);
  assert.throws(() => buildMeal(settings, { ...recipe(), sourceId: 'kebab-menu' }), /esistente/);
  const next = addMeal(settings, id, buildMeal(settings, recipe()));
  next.products[id].menuPhoto!.drink = 'not-a-choice'; assert.throws(() => validateSettings(next), /foto/);
  next.products[id].menuPhoto = recipe().menuPhoto;
  next.products[id].optionGroups.find(group => group.id === 'drink')!.options[0].photoId = '../secret';
  assert.throws(() => validateSettings(next), /Foto opzione/);
  assert.throws(() => addMeal(settings, 'pizza-prosciutto', buildMeal(settings, recipe())), /Identificatore/);
});

test('un supplemento esplicito del gestore prevale sulla proposta ricavata dal listino', () => {
  const group = includedChoices(mealChoices(defaultSettings(), 'drink'), ['fanta-33', 'fanta-50'], { 'fanta-50': 75 })!;
  assert.deepEqual(group.options.map(option => option.priceCents), [0, 75]);
});
